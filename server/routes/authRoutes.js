import express from 'express';
import rateLimit from 'express-rate-limit';
import { register, login, requestPasswordReset, verifyPasswordResetOtp, resetPassword, logout, me, updateProfile, updateProfileImage, removeProfileImage, getProfileImage } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { profileImageUpload } from '../middleware/upload.js';

const router = express.Router();
const passwordResetRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many password reset attempts. Try again later.' }
});
const passwordResetVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many verification attempts. Try again later.' }
});
const passwordResetCompleteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many password reset attempts. Try again later.' }
});
router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', passwordResetRequestLimiter, requestPasswordReset);
router.post('/verify-reset-otp', passwordResetVerifyLimiter, verifyPasswordResetOtp);
router.post('/reset-password', passwordResetCompleteLimiter, resetPassword);
router.post('/logout', protect, logout);
router.get('/me', protect, me);
router.put('/profile', protect, updateProfile);
router.get('/profile-image', protect, getProfileImage);
router.get('/profile-image/:id', protect, getProfileImage);
router.post('/profile-image', protect, profileImageUpload.single('image'), updateProfileImage);
router.delete('/profile-image', protect, removeProfileImage);
export default router;
