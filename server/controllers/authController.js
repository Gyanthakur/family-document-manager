import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import asyncHandler from '../utils/asyncHandler.js';
import User from '../models/User.js';
import Family from '../models/Family.js';
import Category from '../models/Category.js';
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
  res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, familyId: user.familyId }, family: { id: family._id, name: family.familyName, inviteCode: family.inviteCode } });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email?.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) return res.status(401).json({ message: 'Invalid email or password' });
  if (!user.isActive) return res.status(403).json({ message: 'Account is inactive' });
  const token = signToken(user._id);
  setTokenCookie(res, token);
  res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, familyId: user.familyId } });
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
