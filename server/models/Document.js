import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  category: { type: String, default: 'Other Documents' },
  memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  familyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Family', required: true, index: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  fileType: { type: String, enum: ['image', 'pdf'], required: true },
  mimeType: { type: String, required: true },
  originalFileName: { type: String, required: true },
  fileUrl: { type: String, required: true },
  cloudinaryPublicId: { type: String, required: true },
  cloudinaryResourceType: { type: String, default: 'image' },
  fileSize: { type: Number, required: true },
  fileHash: { type: String, default: '' },
  issueDate: Date,
  expiryDate: Date,
  tags: [{ type: String }],
  extractedData: { type: mongoose.Schema.Types.Mixed, default: {} },
  isFavorite: { type: Boolean, default: false }
}, { timestamps: true });

documentSchema.index({ familyId: 1, title: 'text', originalFileName: 'text', tags: 'text', description: 'text' });
export default mongoose.model('Document', documentSchema);
