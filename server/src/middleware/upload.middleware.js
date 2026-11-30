const fs = require("fs");
const path = require("path");
const multer = require("multer");

const uploadsRoot = path.join(__dirname, "../../uploads");
const onVercel = Boolean(process.env.VERCEL);

if (!onVercel && !fs.existsSync(uploadsRoot)) {
  fs.mkdirSync(uploadsRoot, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Set([
  // images
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  // documents
  "application/pdf",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  // videos
  "video/mp4",
  "video/webm",
  "video/quicktime",
  
  // voice
  "audio/webm",
  "audio/ogg",
  "audio/mpeg",
  "audio/mp4",
  "audio/wav",
  
]);

function getAttachmentType(mimeType) {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "voice";
  return "document";
}

const diskStorage = multer.diskStorage({
  destination(req, file, cb) {
    const type = getAttachmentType(file.mimetype);
    const folder = path.join(uploadsRoot, type);

    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
    }

    cb(null, folder);
  },
  filename(req, file, cb) {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const storage = onVercel ? multer.memoryStorage() : diskStorage;

function fileFilter(req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    const error = new Error(
      "Unsupported file type. Allowed: images, pdf/docs, mp4/webm videos"
    );
    error.statusCode = 400;
    return cb(error);
  }
  cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: onVercel ? 4 * 1024 * 1024 : 25 * 1024 * 1024,
  },
});

const uploadMiddleware = upload.single("file");

module.exports = {
  uploadMiddleware,
  getAttachmentType,
  uploadsRoot,
};
