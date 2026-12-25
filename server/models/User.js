import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  passwordResetOtpHash: { type: String, select: false },
  passwordResetOtpExpiresAt: { type: Date, select: false },
  passwordResetOtpSentAt: { type: Date, select: false },
  passwordResetOtpAttempts: { type: Number, select: false },
  passwordResetGrantHash: { type: String, select: false },
  passwordResetGrantExpiresAt: { type: Date, select: false },
  profileImage: { type: String, default: '' },
  profileImageMimeType: { type: String, default: '' },
  phone: { type: String, default: '' },
  role: { type: String, enum: ['admin', 'member'], default: 'member' },
  familyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Family', required: true },
  relationship: { type: String, default: 'Other' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

userSchema.statics.hashPassword = password => bcrypt.hash(password, 12);

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await this.constructor.hashPassword(this.password);
  next();
});

userSchema.methods.comparePassword = function(password) {
  return bcrypt.compare(password, this.password);
};

export default mongoose.model('User', userSchema);
