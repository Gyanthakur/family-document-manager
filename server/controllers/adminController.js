import asyncHandler from '../utils/asyncHandler.js';
import Document from '../models/Document.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';
import { logActivity } from '../utils/activity.js';

export const dashboard = asyncHandler(async (req, res) => {
  const now = new Date();
  const soon = new Date(now.getTime() + 90 * 86400000);
  const [documents, members, images, pdfs, expired, expiringSoon, recent] = await Promise.all([
    Document.countDocuments({ familyId: req.user.familyId }),
    User.countDocuments({ familyId: req.user.familyId, isActive: true }),
    Document.countDocuments({ familyId: req.user.familyId, fileType: 'image' }),
    Document.countDocuments({ familyId: req.user.familyId, fileType: 'pdf' }),
    Document.countDocuments({ familyId: req.user.familyId, expiryDate: { $lt: now } }),
    Document.countDocuments({ familyId: req.user.familyId, expiryDate: { $gte: now, $lte: soon } }),
    Document.find({ familyId: req.user.familyId }).populate('memberId', 'name').sort('-createdAt').limit(8)
  ]);
  res.json({ stats: { documents, members, totalImages: images, totalPdfs: pdfs, expired, expiringSoon }, recentDocuments: recent });
});

export const allDocuments = asyncHandler(async (req, res) => {
  const { search, category, memberId, fileType, expiry, page = 1, limit = 20, sort = '-createdAt' } = req.query;
  const query = { familyId: req.user.familyId };
  const searchText = String(search || '').trim().slice(0, 100);
  if (searchText) {
    const escapedSearch = searchText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const searchRegex = new RegExp(escapedSearch, 'i');
    const matchingMembers = await User.find({
      familyId: req.user.familyId,
      $or: [{ name: searchRegex }, { email: searchRegex }]
    }).select('_id').lean();
    const matchingMemberIds = matchingMembers.map(member => member._id);
    query.$or = [
      { title: searchRegex },
      { originalFileName: searchRegex },
      { category: searchRegex },
      { description: searchRegex },
      { tags: searchRegex },
      { memberId: { $in: matchingMemberIds } },
      { uploadedBy: { $in: matchingMemberIds } }
    ];
  }
  if (category) query.category = category;
  if (memberId) query.memberId = memberId;
  if (fileType) query.fileType = fileType;
  if (expiry === 'expired') query.expiryDate = { $lt: new Date() };
  if (expiry === 'soon') query.expiryDate = { $gte: new Date(), $lte: new Date(Date.now() + 90 * 86400000) };
  const skip = (Number(page) - 1) * Number(limit);
  const [documents, total] = await Promise.all([
    Document.find(query).populate('memberId', 'name email').populate('uploadedBy', 'name').sort(sort).skip(skip).limit(Number(limit)),
    Document.countDocuments(query)
  ]);
  res.json({ documents, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
});

export const expiringDocuments = asyncHandler(async (req, res) => {
  const now = new Date();
  const end = new Date(now.getTime() + Number(req.query.days || 90) * 86400000);
  const documents = await Document.find({ familyId: req.user.familyId, expiryDate: { $gte: now, $lte: end } }).populate('memberId', 'name').sort('expiryDate');
  res.json({ documents });
});

export const activityLogs = asyncHandler(async (req, res) => {
  const requestedPage = Number.parseInt(req.query.page, 10);
  const requestedLimit = Number.parseInt(req.query.limit, 10);
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const limit = Number.isInteger(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, 100) : 20;
  const query = { familyId: req.user.familyId };
  const [logs, total] = await Promise.all([
    ActivityLog.find(query).populate('userId', 'name').populate('documentId', 'title')
      .sort({ timestamp: -1, _id: -1 }).skip((page - 1) * limit).limit(limit),
    ActivityLog.countDocuments(query)
  ]);
  res.json({ logs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const bulkDelete = asyncHandler(async (req, res) => {
  const ids = req.body.ids || [];
  if (!ids.length) return res.status(400).json({ message: 'Document IDs are required' });
  const documents = await Document.find({ _id: { $in: ids }, familyId: req.user.familyId });
  const cloudinaryModule = await import('../config/cloudinary.js');
  for (const document of documents) {
    await cloudinaryModule.default.uploader.destroy(document.cloudinaryPublicId, { type: 'authenticated', resource_type: document.cloudinaryResourceType, invalidate: true }).catch(() => {});
  }
  await Document.deleteMany({ _id: { $in: documents.map(d => d._id) }, familyId: req.user.familyId });
  await logActivity({ userId: req.user._id, familyId: req.user.familyId, action: 'bulk_delete', description: `Deleted ${documents.length} documents` });
  res.json({ deleted: documents.length });
});
