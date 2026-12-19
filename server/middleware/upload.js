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

export const profileImageUpload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
      return;
    }
    const error = new Error('Profile photo must be a JPG, PNG, or WEBP image');
    error.status = 400;
    cb(error);
  },
  limits: { fileSize: 5 * 1024 * 1024, files: 1 }
});
