import { v2 as cloudinary } from "cloudinary";

// CLOUDINARY_URL env var is auto-parsed by the SDK, but configure explicitly
// so CLOUDINARY_FOLDER and secure delivery are consistent.
if (process.env.CLOUDINARY_URL) {
  cloudinary.config({ secure: true });
}

export const FOLDER = process.env.CLOUDINARY_FOLDER || "freshcart";

/** Upload a Buffer to Cloudinary; resolves to the secure URL. */
export function uploadBuffer(buffer, filename = "upload") {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: FOLDER, public_id: `${Date.now()}-${filename}`, resource_type: "image" },
      (err, result) => (err ? reject(err) : resolve(result.secure_url))
    );
    stream.end(buffer);
  });
}

export { cloudinary };
