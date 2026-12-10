import multer from 'multer';

// Only accept PDFs and common scan image formats
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

/**
 * Multer file-upload middleware for invoice PDFs and scans.
 * Stores files in memory (buffer) instead of disk to avoid temp file cleanup issues,
 * enforces a 5 MB limit, and rejects unsupported file types with 400 Bad Request.
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      const err = new Error('Unsupported file type. Upload a PDF, PNG, JPG, or WebP invoice.');
      err.statusCode = 400;
      cb(err);
    }
  },
});

export default upload;
