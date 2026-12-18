import express from 'express';
import { protect, adminOnly } from '../middleware/auth.js';
import { documentUpload } from '../middleware/upload.js';
import { uploadDocuments, listDocuments, getDocument, updateDocument, deleteDocument, accessUrl, downloadUrl, stats } from '../controllers/documentController.js';
import { bulkDelete } from '../controllers/adminController.js';

const router = express.Router();
router.use(protect);
router.post('/upload', documentUpload.array('files', 20), uploadDocuments);
router.get('/stats', stats);
router.get('/search', listDocuments);
router.post('/bulk-delete', adminOnly, bulkDelete);
router.get('/:id/download', downloadUrl);
router.get('/:id/access-url', accessUrl);
router.get('/:id', getDocument);
router.put('/:id', updateDocument);
router.delete('/:id', deleteDocument);
router.get('/', listDocuments);
export default router;
