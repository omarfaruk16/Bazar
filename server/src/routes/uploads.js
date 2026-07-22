import { Router } from "express";
import multer from "multer";
import { requireAdmin } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../lib/util.js";
import { uploadBuffer } from "../lib/cloudinary.js";

const r = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });

// Single image → { url }
r.post(
  "/image",
  requireAdmin,
  upload.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new HttpError(400, "No file uploaded (field name: file)");
    const url = await uploadBuffer(req.file.buffer, req.file.originalname);
    res.json({ url });
  })
);

// Multiple images (gallery) → { urls: [] }
r.post(
  "/images",
  requireAdmin,
  upload.array("files", 10),
  asyncHandler(async (req, res) => {
    if (!req.files?.length) throw new HttpError(400, "No files uploaded (field name: files)");
    const urls = await Promise.all(req.files.map((f) => uploadBuffer(f.buffer, f.originalname)));
    res.json({ urls });
  })
);

export default r;
