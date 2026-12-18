import multer from 'multer';

const storage = multer.memoryStorage();
const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  cb(allowed.includes(file.mimetype) ? null : new Error('Only JPG, PNG, WEBP and PDF files are allowed'), allowed.includes(file.mimetype));
};

export const documentUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 25 * 1024 * 1024, files: 20 }
});
