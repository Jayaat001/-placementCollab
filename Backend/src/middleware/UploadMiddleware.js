const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const { ensureUploadDir } = require("../config/paths");
const { ApiError } = require("../utils/response");

const IMAGE_TYPES = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, ensureUploadDir()),
  filename: (req, file, cb) => {
    const ext = IMAGE_TYPES[file.mimetype] || path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`);
  },
});

const imageFilter = (req, file, cb) => {
  if (IMAGE_TYPES[file.mimetype]) return cb(null, true);
  cb(new ApiError(400, "Only JPG, PNG or WEBP images are allowed", { [file.fieldname]: "Unsupported file type" }));
};

const avatarUpload = multer({ storage, fileFilter: imageFilter, limits: { fileSize: 5 * 1024 * 1024 } });

module.exports = { avatarUpload };
