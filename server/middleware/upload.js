const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cloudinary = require('cloudinary').v2;

// Ensure local uploads directory exists
const localUploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(localUploadsDir)) {
  fs.mkdirSync(localUploadsDir, { recursive: true });
}

const isCloudinaryConfigured = 
  process.env.CLOUDINARY_CLOUD_NAME && 
  process.env.CLOUDINARY_CLOUD_NAME !== 'your_cloudinary_cloud_name' &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET;

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  console.log('Cloudinary upload service initialized.');
} else {
  console.log('Cloudinary credentials missing or incomplete. Using local disk storage in server/uploads/.');
}

// Multer configurations
const localStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, localUploadsDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`);
  },
});

const fileFilter = (req, file, cb) => {
  const filetypes = /jpeg|jpg|png|webp|gif/;
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = filetypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Images only (jpeg, jpg, png, webp, gif)!'), false);
  }
};

const upload = multer({
  storage: localStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: fileFilter,
});

// Middleware to handle upload and optionally send to Cloudinary
const uploadImage = async (req, res, next) => {
  const singleUpload = upload.single('image');

  singleUpload(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    if (!req.file) {
      // No file uploaded
      return next();
    }

    // If Cloudinary is configured, upload to Cloudinary and delete the local file
    if (isCloudinaryConfigured) {
      try {
        const result = await cloudinary.uploader.upload(req.file.path, {
          folder: 'farmdirect',
        });
        
        // Delete local temp file
        fs.unlinkSync(req.file.path);
        
        req.uploadedImageUrl = result.secure_url;
      } catch (cloudinaryError) {
        console.error('Cloudinary upload failed, falling back to local file path:', cloudinaryError);
        req.uploadedImageUrl = `/uploads/${req.file.filename}`;
      }
    } else {
      // Local URL fallback
      req.uploadedImageUrl = `/uploads/${req.file.filename}`;
    }

    next();
  });
};

module.exports = { uploadImage };
