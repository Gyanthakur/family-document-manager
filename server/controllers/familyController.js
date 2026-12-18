import asyncHandler from '../utils/asyncHandler.js';
import User from '../models/User.js';
import Family from '../models/Family.js';
import Document from '../models/Document.js';
import { logActivity } from '../utils/activity.js';

export const getFamily = asyncHandler(async (req, res) => {
  const family = await Family.findById(req.user.familyId).populate('members', 'name email phone relationship role isActive profileImage createdAt');
  res.json({ family });
});

export const updateFamily = asyncHandler(async (req, res) => {
  const family = await Family.findById(req.user.familyId);
  if (!family) return res.status(404).json({ message: 'Family not found' });
  if (typeof req.body.familyName !== 'string' || !req.body.familyName.trim()) {
    return res.status(400).json({ message: 'Family name is required' });
  }
  family.familyName = req.body.familyName.trim();
  await family.save();
  await logActivity({ userId: req.user._id, familyId: family._id, action: 'family_updated', description: 'Updated family details' });
  res.json({ family });
});

export const getMembers = asyncHandler(async (req, res) => {
  const members = await User.find({ familyId: req.user.familyId }).select('-password');
  res.json({ members });
});

export const addMember = asyncHandler(async (req, res) => {
  const { name, email, password = 'Temporary123!', phone, relationship } = req.body;
  if (!name || !email) return res.status(400).json({ message: 'Name and email are required' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already registered' });
  const family = await Family.findById(req.user.familyId);
  const user = await User.create({ name, email, password, phone, relationship, familyId: family._id, role: 'member' });
  family.members.push(user._id);
  await family.save();
  await logActivity({ userId: req.user._id, familyId: family._id, action: 'family_member_added', description: `Added ${name}` });
  res.status(201).json({ member: user });
});

export const updateMember = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, familyId: req.user.familyId });
  if (!user) return res.status(404).json({ message: 'Family member not found' });
  ['name', 'phone', 'relationship', 'isActive', 'profileImage'].forEach(key => {
    if (req.body[key] !== undefined) user[key] = req.body[key];
  });
  await user.save();
  res.json({ member: user });
});

export const deactivateMember = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, familyId: req.user.familyId });
  if (!user) return res.status(404).json({ message: 'Family member not found' });
  if (user._id.toString() === req.user._id.toString()) return res.status(400).json({ message: 'Cannot deactivate your own account' });
  user.isActive = false;
  await user.save();
  res.json({ message: 'Family member deactivated' });
});

export const memberDocuments = asyncHandler(async (req, res) => {
  const member = await User.findOne({ _id: req.params.id, familyId: req.user.familyId });
  if (!member) return res.status(404).json({ message: 'Family member not found' });
  const documents = await Document.find({ familyId: req.user.familyId, memberId: member._id }).sort('-createdAt');
  res.json({ member, documents });
});
