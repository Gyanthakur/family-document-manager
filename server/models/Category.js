import mongoose from 'mongoose';
const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  familyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Family', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });
categorySchema.index({ familyId: 1, name: 1 }, { unique: true });
export default mongoose.model('Category', categorySchema);
