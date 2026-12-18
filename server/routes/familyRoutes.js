import express from 'express';
import { protect, adminOnly } from '../middleware/auth.js';
import { getFamily, updateFamily, getMembers, addMember, updateMember, deactivateMember, memberDocuments } from '../controllers/familyController.js';

const router = express.Router();
router.use(protect);
router.get('/', getFamily);
router.put('/', adminOnly, updateFamily);
router.get('/members', getMembers);
router.post('/members', adminOnly, addMember);
router.put('/members/:id', adminOnly, updateMember);
router.delete('/members/:id', adminOnly, deactivateMember);
router.get('/members/:id/documents', memberDocuments);
export default router;
