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
