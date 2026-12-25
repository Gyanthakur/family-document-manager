import crypto from 'crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import jwt from 'jsonwebtoken';
import asyncHandler from '../utils/asyncHandler.js';
import User from '../models/User.js';
import Family from '../models/Family.js';
import Category from '../models/Category.js';
import cloudinary from '../config/cloudinary.js';
import { logActivity } from '../utils/activity.js';
import { createSmtpTransport, sendPasswordResetOtpEmail } from '../utils/mailer.js';

const PASSWORD_RESET_OTP_TTL_MS = 5 * 60 * 1000;
const PASSWORD_RESET_RESEND_COOLDOWN_MS = 45 * 1000;
const PASSWORD_RESET_GRANT_TTL_MS = 10 * 60 * 1000;
const PASSWORD_RESET_MAX_ATTEMPTS = 5;
const PASSWORD_RESET_OTP_MESSAGE = 'If an account with that email exists, a verification code will be sent. It expires in 5 minutes.';
const INVALID_RESET_OTP_MESSAGE = 'Invalid or expired verification code.';

function ensurePasswordResetSecret() {
  if (!process.env.JWT_SECRET) {
    const error = new Error('Password reset verification is unavailable because JWT_SECRET is not configured.');
    error.status = 503;
    throw error;
  }
}

function hashPasswordResetOtp(otp) {
  ensurePasswordResetSecret();
  return crypto.createHmac('sha256', process.env.JWT_SECRET).update(otp).digest('hex');
}

function signToken(id) {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function setTokenCookie(res, token) {
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, familyName, inviteCode, relationship, phone } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already registered' });

  let family;
  let role = 'member';
  if (inviteCode) {
    family = await Family.findOne({ inviteCode: inviteCode.trim().toUpperCase() });
    if (!family) return res.status(404).json({ message: 'Invalid family invite code' });
  } else {
    if (!familyName) return res.status(400).json({ message: 'Family name or invite code is required' });
    family = await Family.create({ familyName: familyName.trim(), inviteCode: crypto.randomBytes(5).toString('hex').toUpperCase(), members: [] });
    role = 'admin';
  }

  const user = await User.create({ name, email, password, familyId: family._id, role, relationship: relationship || 'Other', phone });
  family.adminId = role === 'admin' ? user._id : family.adminId;
  family.members.push(user._id);
  await family.save();
  if (role === 'admin') {
    const predefined = ['Aadhaar Card','PAN Card','Voter ID Card','Passport','Driving Licence','Birth Certificate','Marriage Certificate','Education Certificates','Marksheet','Bank Documents','Insurance Documents','Property Documents','Medical Documents','Electricity Bills','Utility Bills','Other Documents'];
    await Category.insertMany(predefined.map(name => ({ name, familyId: family._id, createdBy: user._id }))).catch(() => {});
  }

  const token = signToken(user._id);
  setTokenCookie(res, token);
  await logActivity({ userId: user._id, familyId: family._id, action: 'member_added', description: `${user.name} joined ${family.familyName}` });
  res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, familyId: user.familyId, profileImage: user.profileImage }, family: { id: family._id, name: family.familyName, inviteCode: family.inviteCode } });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email?.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) return res.status(401).json({ message: 'Invalid email or password' });
  if (!user.isActive) return res.status(403).json({ message: 'Account is inactive' });
  const token = signToken(user._id);
  setTokenCookie(res, token);
  res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, familyId: user.familyId, profileImage: user.profileImage } });
});

export const requestPasswordReset = asyncHandler(async (req, res) => {
  const { email } = req.body || {};
  if (typeof email !== 'string' || email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ message: 'Enter a valid email address' });
  }

  const transporter = createSmtpTransport();
  ensurePasswordResetSecret();
  const normalizedEmail = email.trim().toLowerCase();
  const now = new Date();
  const lastAllowedSendAt = new Date(now.getTime() - PASSWORD_RESET_RESEND_COOLDOWN_MS);
  const eligibleUserQuery = {
    email: normalizedEmail,
    isActive: true,
    $or: [
      { passwordResetOtpSentAt: { $exists: false } },
      { passwordResetOtpSentAt: { $lte: lastAllowedSendAt } }
    ]
  };
  const user = await User.findOne(eligibleUserQuery);
  if (!user) return res.json({ message: PASSWORD_RESET_OTP_MESSAGE });

  const otp = crypto.randomInt(100000, 1000000).toString();
  const otpHash = hashPasswordResetOtp(otp);
  const otpExpiresAt = new Date(now.getTime() + PASSWORD_RESET_OTP_TTL_MS);
  const updateResult = await User.updateOne(eligibleUserQuery, {
    $set: {
      passwordResetOtpHash: otpHash,
      passwordResetOtpExpiresAt: otpExpiresAt,
      passwordResetOtpSentAt: now,
      passwordResetOtpAttempts: 0
    },
    $unset: { passwordResetGrantHash: 1, passwordResetGrantExpiresAt: 1 }
  });
  if (updateResult.matchedCount !== 1) return res.json({ message: PASSWORD_RESET_OTP_MESSAGE });

  try {
    await sendPasswordResetOtpEmail(transporter, { recipient: normalizedEmail, otp });
  } catch (error) {
    if (error.responseCode === 535) {
      console.error('Password reset OTP email delivery failed: Gmail rejected SMTP credentials. Check SMTP_USER and use a 16-character Google App Password.');
    } else {
      console.error(`Password reset OTP email delivery failed: ${error.message}`);
    }
  }

  res.json({ message: PASSWORD_RESET_OTP_MESSAGE });
});

export const verifyPasswordResetOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body || {};
  if (typeof email !== 'string' || email.trim().length > 254 ||
    typeof otp !== 'string' || !/^\d{6}$/.test(otp)) {
    return res.status(400).json({ message: INVALID_RESET_OTP_MESSAGE });
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ message: INVALID_RESET_OTP_MESSAGE });
  }

  const now = new Date();
  const grant = crypto.randomBytes(32).toString('hex');
  const grantHash = crypto.createHash('sha256').update(grant).digest('hex');
  const user = await User.findOneAndUpdate({
    email: normalizedEmail,
    isActive: true,
    passwordResetOtpHash: hashPasswordResetOtp(otp),
    passwordResetOtpExpiresAt: { $gt: now },
    passwordResetOtpAttempts: { $lt: PASSWORD_RESET_MAX_ATTEMPTS }
  }, {
    $set: { passwordResetGrantHash: grantHash, passwordResetGrantExpiresAt: new Date(now.getTime() + PASSWORD_RESET_GRANT_TTL_MS) },
    $unset: {
      passwordResetOtpHash: 1,
      passwordResetOtpExpiresAt: 1,
      passwordResetOtpAttempts: 1
    }
  }, { new: true });

  if (!user) {
    const attemptedUser = await User.findOneAndUpdate({
      email: normalizedEmail,
      isActive: true,
      passwordResetOtpHash: { $exists: true },
      passwordResetOtpExpiresAt: { $gt: now },
      passwordResetOtpAttempts: { $lt: PASSWORD_RESET_MAX_ATTEMPTS }
    }, { $inc: { passwordResetOtpAttempts: 1 } }, { new: true })
      .select('+passwordResetOtpAttempts +passwordResetOtpHash');
    if (attemptedUser?.passwordResetOtpAttempts >= PASSWORD_RESET_MAX_ATTEMPTS) {
      await User.updateOne({
        _id: attemptedUser._id,
        passwordResetOtpHash: attemptedUser.passwordResetOtpHash,
        passwordResetOtpAttempts: { $gte: PASSWORD_RESET_MAX_ATTEMPTS }
      }, {
        $unset: {
          passwordResetOtpHash: 1,
          passwordResetOtpExpiresAt: 1,
          passwordResetOtpAttempts: 1
        }
      });
    }
    return res.status(400).json({ message: INVALID_RESET_OTP_MESSAGE });
  }

  res.json({ resetToken: grant });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { resetToken, password } = req.body || {};
  if (typeof resetToken !== 'string' || !/^[a-f\d]{64}$/i.test(resetToken)) {
    return res.status(400).json({ message: 'Password reset verification is invalid or expired. Verify your email again.' });
  }
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ message: 'Password must be at least 8 characters and no more than 72 bytes.' });
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.findOneAndUpdate(
    { passwordResetGrantHash: crypto.createHash('sha256').update(resetToken).digest('hex'), passwordResetGrantExpiresAt: { $gt: new Date() }, isActive: true },
    {
      $set: { password: passwordHash },
      $unset: {
        passwordResetGrantHash: 1,
        passwordResetGrantExpiresAt: 1,
        passwordResetOtpHash: 1,
        passwordResetOtpExpiresAt: 1,
        passwordResetOtpSentAt: 1,
        passwordResetOtpAttempts: 1
      }
    },
    { new: true, runValidators: true }
  );
  if (!user) return res.status(400).json({ message: 'Password reset verification is invalid or expired. Verify your email again.' });

  res.json({ message: 'Password updated. Sign in with your new password.' });
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out' });
});

export const me = asyncHandler(async (req, res) => {
  const family = await Family.findById(req.user.familyId);
  res.json({ user: req.user, family });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'phone', 'relationship'];
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) req.user[field] = req.body[field];
  }
  if (!req.user.name?.trim()) return res.status(400).json({ message: 'Name cannot be empty' });
  req.user.name = req.user.name.trim();
  await req.user.save();
  res.json({ user: req.user });
});

function uploadProfileImage(buffer, familyId, userId) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({
      folder: `families/${familyId}/profiles/${userId}`,
      resource_type: 'image',
      type: 'authenticated',
      unique_filename: true
    }, (error, result) => {
      if (error) {
        reject(error);
        return;
      }
      if (!result?.public_id) {
        reject(new Error('Cloudinary returned an incomplete profile image upload response'));
        return;
      }
      resolve(result);
    });
    stream.on('error', reject);
    stream.end(buffer);
  });
}

function getProfileImageFormat(mimeType) {
  return { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[mimeType];
}

export const updateProfileImage = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Select a profile photo to upload' });

  const previousImage = req.user.profileImage;
  const previousMimeType = req.user.profileImageMimeType;
  let uploadedImage;
  try {
    uploadedImage = await uploadProfileImage(req.file.buffer, req.user.familyId, req.user._id);
    req.user.profileImage = uploadedImage.public_id;
    req.user.profileImageMimeType = req.file.mimetype;
    await req.user.save();
  } catch (error) {
    if (uploadedImage?.public_id) {
      await cloudinary.uploader.destroy(uploadedImage.public_id, {
        resource_type: 'image',
        type: 'authenticated',
        invalidate: true
      }).catch(cleanupError => console.error(`Profile image cleanup failed: ${cleanupError.message}`));
    }
    req.user.profileImage = previousImage;
    req.user.profileImageMimeType = previousMimeType;
    throw error;
  }

  if (previousImage && previousImage !== uploadedImage.public_id) {
    await cloudinary.uploader.destroy(previousImage, {
      resource_type: 'image',
      type: 'authenticated',
      invalidate: true
    }).catch(error => console.error(`Previous profile image cleanup failed: ${error.message}`));
  }
  res.json({ user: req.user });
});

export const removeProfileImage = asyncHandler(async (req, res) => {
  const previousImage = req.user.profileImage;
  req.user.profileImage = '';
  req.user.profileImageMimeType = '';
  await req.user.save();
  if (previousImage) {
    await cloudinary.uploader.destroy(previousImage, {
      resource_type: 'image',
      type: 'authenticated',
      invalidate: true
    }).catch(error => console.error(`Profile image cleanup failed: ${error.message}`));
  }
  res.json({ user: req.user });
});

export const getProfileImage = asyncHandler(async (req, res) => {
  const user = req.params.id
    ? await User.findOne({ _id: req.params.id, familyId: req.user.familyId }).select('profileImage profileImageMimeType')
    : req.user;
  if (!user) return res.status(404).json({ message: 'Family member not found' });
  if (!user.profileImage || !getProfileImageFormat(user.profileImageMimeType)) {
    return res.status(404).json({ message: 'Profile photo not found' });
  }

  const signedUrl = cloudinary.utils.private_download_url(
    user.profileImage,
    getProfileImageFormat(user.profileImageMimeType),
    {
      resource_type: 'image',
      type: 'authenticated',
      expires_at: Math.floor(Date.now() / 1000) + 900
    }
  );
  const imageResponse = await fetch(signedUrl);
  if (!imageResponse.ok || !imageResponse.body) {
    throw new Error(`Private profile image retrieval failed with HTTP ${imageResponse.status}`);
  }
  res.setHeader('Content-Type', user.profileImageMimeType);
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  await pipeline(Readable.fromWeb(imageResponse.body), res);
});
