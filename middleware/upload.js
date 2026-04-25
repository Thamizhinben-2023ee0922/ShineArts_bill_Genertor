const multer  = require("multer");
const path    = require("path");
const fs      = require("fs");

const useCloudinary = !!(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET &&
  process.env.CLOUDINARY_CLOUD_NAME !== "your_cloud_name"
);

let storage;

if (useCloudinary) {
  const cloudinary = require("cloudinary").v2;
  const { CloudinaryStorage } = require("multer-storage-cloudinary");
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key:    process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  storage = new CloudinaryStorage({
    cloudinary,
    params: async (_req, file) => {
      return {
        folder:         "shine-arts/walls",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        transformation: [{ width: 1200, crop: "limit", quality: "auto" }],
        public_id:      `wall_${Date.now()}`,
      };
    },
  });
  console.log("📷  Image storage: Cloudinary");
} else {
  const uploadDir = path.join(__dirname, "../public/uploads");
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
  storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename:    (_req, file, cb) => cb(null, `wall_${Date.now()}${path.extname(file.originalname)}`),
  });
  console.log("📷  Image storage: Local disk (set CLOUDINARY_* env vars for production)");
}

const fileFilter = (_req, file, cb) => {
  const ok = /jpeg|jpg|png|webp/.test(file.mimetype);
  ok ? cb(null, true) : cb(new Error("Only JPEG/PNG/WEBP images allowed"));
};

module.exports = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
