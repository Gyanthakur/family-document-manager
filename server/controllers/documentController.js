import crypto from 'crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import cloudinary from '../config/cloudinary.js';
import asyncHandler from '../utils/asyncHandler.js';
import Document from '../models/Document.js';
import Family from '../models/Family.js';
import { logActivity } from '../utils/activity.js';

function uploadBuffer(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({
      folder,
      resource_type: 'image',
      type: 'authenticated',
      unique_filename: true
    }, (error, result) => {
      if (error) {
        reject(error);
        return;
      }
      if (!result?.secure_url || !result?.public_id) {
        const fields = Object.keys(result || {}).join(', ') || 'none';
        reject(new Error(`Cloudinary returned an incomplete upload response (fields: ${fields})`));
        return;
      }
      resolve(result);
    });
    stream.on('error', reject);
    stream.end(buffer);
  });
}

export const uploadDocuments = asyncHandler(async (req, res) => {
  if (!req.files?.length) return res.status(400).json({ message: 'At least one file is required' });
  const family = await Family.findById(req.user.familyId);
  if (!family) return res.status(404).json({ message: 'Family not found' });

  let metadata = [];
  try { metadata = typeof req.body.metadata === 'string' ? JSON.parse(req.body.metadata) : (req.body.metadata || []); } catch {}
  const results = [];
  for (let i = 0; i < req.files.length; i++) {
    const file = req.files[i];
    const meta = metadata[i] || {};
    let cloudinaryResult;
    try {
      const isPdf = file.mimetype === 'application/pdf';
      const ownerId = req.user.role === 'admin' && meta.memberId ? meta.memberId : req.user._id;
      if (!family.members.some(id => id.toString() === ownerId.toString())) throw new Error('Document owner is not in this family');
      const hash = crypto.createHash('sha256').update(file.buffer).digest('hex');
      const duplicate = await Document.findOne({ familyId: family._id, fileHash: hash });
      if (duplicate && meta.allowDuplicate !== true && meta.allowDuplicate !== 'true') {
        throw new Error(`Duplicate file: "${file.originalname}" already exists in this family`);
      }
      cloudinaryResult = await uploadBuffer(file.buffer, `families/${family._id}/${ownerId}`);
      const document = await Document.create({
        title: meta.title || file.originalname.replace(/\.[^.]+$/, ''),
        description: meta.description || '',
        category: meta.category || 'Other Documents',
        memberId: ownerId,
        familyId: family._id,
        uploadedBy: req.user._id,
        fileType: isPdf ? 'pdf' : 'image',
        mimeType: file.mimetype,
        originalFileName: file.originalname,
        fileUrl: cloudinaryResult.secure_url,
        cloudinaryPublicId: cloudinaryResult.public_id,
        cloudinaryResourceType: cloudinaryResult.resource_type,
        fileSize: file.size,
        fileHash: hash,
        issueDate: meta.issueDate || undefined,
        expiryDate: meta.expiryDate || undefined,
        tags: Array.isArray(meta.tags) ? meta.tags : (meta.tags || '').split(',').map(t => t.trim()).filter(Boolean)
      });
      results.push({ success: true, document });
      await logActivity({ userId: req.user._id, familyId: family._id, documentId: document._id, action: 'document_uploaded', description: `Uploaded ${document.title}` })
        .catch(error => console.error(`Activity log failed for uploaded document ${document._id}: ${error.message}`));
    } catch (error) {
      if (cloudinaryResult?.public_id) {
        await cloudinary.uploader.destroy(cloudinaryResult.public_id, {
          resource_type: cloudinaryResult.resource_type,
          type: 'authenticated',
          invalidate: true
        }).catch(cleanupError => console.error(`Cloudinary cleanup failed: ${cleanupError.message}`));
      }
      const uploadError = error?.error || error;
      const httpCode = uploadError?.http_code;
      results.push({
        success: false,
        fileName: file.originalname,
        message: httpCode === 403
          ? 'Cloudinary denied this upload (HTTP 403). Check the configured Cloudinary credentials and whether uploads are enabled for this account.'
          : uploadError?.message || 'Cloudinary upload failed',
        ...(httpCode ? { httpCode } : {})
      });
    }
  }
  res.status(207).json({ results });
});

export const listDocuments = asyncHandler(async (req, res) => {
  const { search, category, fileType, memberId, expiry, favorite, scope, page = 1, limit = 20, sort = '-createdAt' } = req.query;
  const query = { familyId: req.user.familyId };
  const familyScope = scope === 'family' || req.path === '/family';
  if (req.user.role !== 'admin' && !familyScope) query.memberId = req.user._id;
  const searchText = String(search || '').trim().slice(0, 100);
  if (searchText) {
    const escapedSearch = searchText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const searchRegex = new RegExp(escapedSearch, 'i');
    query.$or = [
      { title: searchRegex },
      { originalFileName: searchRegex },
      { category: searchRegex },
      { description: searchRegex },
      { tags: searchRegex }
    ];
  }
  if (category) query.category = category;
  if (fileType) query.fileType = fileType;
  if (memberId) query.memberId = memberId;
  if (favorite === 'true') query.isFavorite = true;
  if (expiry === 'expired') query.expiryDate = { $lt: new Date() };
  if (expiry === 'soon') query.expiryDate = { $gte: new Date(), $lte: new Date(Date.now() + 90 * 86400000) };

  const skip = (Number(page) - 1) * Number(limit);
  const [documents, total] = await Promise.all([
    Document.find(query).populate('memberId', 'name email').populate('uploadedBy', 'name').sort(sort).skip(skip).limit(Number(limit)),
    Document.countDocuments(query)
  ]);
  res.json({ documents, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
});

export const getDocument = asyncHandler(async (req, res) => {
  const document = await Document.findOne({ _id: req.params.id, familyId: req.user.familyId })
    .populate('memberId', 'name email')
    .populate('uploadedBy', 'name');
  if (!document) return res.status(404).json({ message: 'Document not found' });
  if (req.user.role !== 'admin' && req.query.scope !== 'family' && document.memberId._id.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Access denied' });
  await logActivity({ userId: req.user._id, familyId: req.user.familyId, documentId: document._id, action: 'document_viewed', description: `Viewed ${document.title}` });
  res.json({ document });
});

export const updateDocument = asyncHandler(async (req, res) => {
  const document = await Document.findOne({ _id: req.params.id, familyId: req.user.familyId });
  if (!document) return res.status(404).json({ message: 'Document not found' });
  if (req.user.role !== 'admin' && document.memberId.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Access denied' });
  const allowed = ['title', 'description', 'category', 'issueDate', 'expiryDate', 'tags', 'memberId', 'isFavorite'];
  for (const key of allowed) if (req.body[key] !== undefined) document[key] = req.body[key];
  await document.save();
  await logActivity({ userId: req.user._id, familyId: req.user.familyId, documentId: document._id, action: 'document_updated', description: `Updated ${document.title}` });
  res.json({ document });
});

export const deleteDocument = asyncHandler(async (req, res) => {
  const document = await Document.findOne({ _id: req.params.id, familyId: req.user.familyId });
  if (!document) return res.status(404).json({ message: 'Document not found' });
  if (req.user.role !== 'admin' && document.memberId.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Access denied' });
  await cloudinary.uploader.destroy(document.cloudinaryPublicId, { resource_type: document.cloudinaryResourceType, type: 'authenticated', invalidate: true }).catch(() => {});
  await document.deleteOne();
  await logActivity({ userId: req.user._id, familyId: req.user.familyId, documentId: document._id, action: 'document_deleted', description: `Deleted ${document.title}` });
  res.json({ message: 'Document deleted' });
});

function getDocumentFormat(document) {
  if (document.fileType === 'pdf') return 'pdf';
  return { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[document.mimeType] || 'jpg';
}

function getDownloadFileName(document, format) {
  const title = document.title
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
    .replace(/(?:\.(?:jpe?g|png|webp|pdf))+$/i, '')
    .trim();
  return `${title || 'document'}.${format}`;
}

function getContentDisposition(fileName) {
  const asciiName = fileName.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_');
  const encodedName = encodeURIComponent(fileName).replace(/[!'()*]/g, character =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`
  );
  return `attachment; filename="${asciiName}"; filename*=UTF-8''${encodedName}`;
}

export const accessUrl = asyncHandler(async (req, res) => {
  const document = await Document.findOne({ _id: req.params.id, familyId: req.user.familyId });
  if (!document) return res.status(404).json({ message: 'Document not found' });
  if (req.user.role !== 'admin' && req.query.scope !== 'family' && document.memberId.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Access denied' });
  const expiresAt = Math.floor(Date.now() / 1000) + 900;
  const format = getDocumentFormat(document);
  const url = cloudinary.utils.private_download_url(document.cloudinaryPublicId, format, {
    resource_type: document.cloudinaryResourceType,
    type: 'authenticated',
    expires_at: expiresAt
  });
  res.json({ url, expiresAt });
});

export const previewDocument = asyncHandler(async (req, res) => {
  const document = await Document.findOne({ _id: req.params.id, familyId: req.user.familyId });
  if (!document) return res.status(404).json({ message: 'Document not found' });
  if (req.user.role !== 'admin' && req.query.scope !== 'family' && document.memberId.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Access denied' });
  if (!['image', 'pdf'].includes(document.fileType)) return res.status(415).json({ message: 'This file type cannot be previewed' });

  const expiresAt = Math.floor(Date.now() / 1000) + 900;
  const signedUrl = cloudinary.utils.private_download_url(document.cloudinaryPublicId, getDocumentFormat(document), {
    resource_type: document.cloudinaryResourceType,
    type: 'authenticated',
    expires_at: expiresAt
  });
  const fileResponse = await fetch(signedUrl);
  if (!fileResponse.ok || !fileResponse.body) {
    throw new Error(`Private image retrieval failed with HTTP ${fileResponse.status}`);
  }

  res.setHeader('Content-Type', document.mimeType);
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  await pipeline(Readable.fromWeb(fileResponse.body), res);
});

export const downloadUrl = asyncHandler(async (req, res) => {
  const document = await Document.findOne({ _id: req.params.id, familyId: req.user.familyId });
  if (!document) return res.status(404).json({ message: 'Document not found' });
  if (req.user.role !== 'admin' && req.query.scope !== 'family' && document.memberId.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Access denied' });
  const expiresAt = Math.floor(Date.now() / 1000) + 900;
  const format = getDocumentFormat(document);
  const fileName = getDownloadFileName(document, format);
  const signedUrl = cloudinary.utils.private_download_url(document.cloudinaryPublicId, format, {
    resource_type: document.cloudinaryResourceType,
    type: 'authenticated',
    expires_at: expiresAt
  });
  const fileResponse = await fetch(signedUrl);
  if (!fileResponse.ok || !fileResponse.body) {
    throw new Error(`Private file retrieval failed with HTTP ${fileResponse.status}`);
  }

  await logActivity({ userId: req.user._id, familyId: req.user.familyId, documentId: document._id, action: 'document_downloaded', description: `Downloaded ${document.title}` });
  res.setHeader('Content-Type', document.mimeType);
  res.setHeader('Content-Disposition', getContentDisposition(fileName));
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  await pipeline(Readable.fromWeb(fileResponse.body), res);
});

export const stats = asyncHandler(async (req, res) => {
  const base = { familyId: req.user.familyId };
  const now = new Date();
  const soon = new Date(now.getTime() + 90 * 86400000);
  const [total, images, pdfs, expired, expiringSoon] = await Promise.all([
    Document.countDocuments(base),
    Document.countDocuments({ ...base, fileType: 'image' }),
    Document.countDocuments({ ...base, fileType: 'pdf' }),
    Document.countDocuments({ ...base, expiryDate: { $lt: now } }),
    Document.countDocuments({ ...base, expiryDate: { $gte: now, $lte: soon } })
  ]);
  const familyMembers = await import('../models/User.js').then(m => m.default.countDocuments({ familyId: req.user.familyId }));
  res.json({ totalDocuments: total, totalFamilyMembers: familyMembers, totalImages: images, totalPdfs: pdfs, expiredDocuments: expired, expiringSoon });
});
