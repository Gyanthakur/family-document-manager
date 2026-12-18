import mongoose from 'mongoose';

const familySchema = new mongoose.Schema({
  familyName: { type: String, required: true, trim: true },
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  inviteCode: { type: String, required: true, unique: true, index: true }
}, { timestamps: true });

export default mongoose.model('Family', familySchema);
