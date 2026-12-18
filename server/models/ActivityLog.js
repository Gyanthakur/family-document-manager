import mongoose from 'mongoose';
const activitySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  familyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Family', required: true },
  documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document' },
  action: { type: String, required: true },
  description: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
});
export default mongoose.model('ActivityLog', activitySchema);
