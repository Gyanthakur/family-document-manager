import express from 'express';
import { protect, adminOnly } from '../middleware/auth.js';
import { dashboard, allDocuments, expiringDocuments, activityLogs } from '../controllers/adminController.js';
import { getMembers } from '../controllers/familyController.js';

const router = express.Router();
router.use(protect, adminOnly);
router.get('/dashboard', dashboard);
router.get('/all-documents', allDocuments);
router.get('/family-members', getMembers);
router.get('/expiring-documents', expiringDocuments);
router.get('/activity-logs', activityLogs);
router.get('/document-stats', dashboard);
export default router;
