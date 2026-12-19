import express from 'express';
import { register, login, logout, me, updateProfile, updateProfileImage, removeProfileImage, getProfileImage } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { profileImageUpload } from '../middleware/upload.js';

const router = express.Router();
router.post('/register', register);
router.post('/login', login);
router.post('/logout', protect, logout);
router.get('/me', protect, me);
router.put('/profile', protect, updateProfile);
router.get('/profile-image', protect, getProfileImage);
router.get('/profile-image/:id', protect, getProfileImage);
router.post('/profile-image', protect, profileImageUpload.single('image'), updateProfileImage);
router.delete('/profile-image', protect, removeProfileImage);
export default router;
