import path from "path";
import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Pin workspace root to web/ so the root package-lock.json is ignored.
  outputFileTracingRoot: path.join(__dirname, "../"),
  // Limit build-time parallelism to keep peak memory low on small machines.
  experimental: { cpus: 1 },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "**.supabase.co" },
    ],
  },
  async rewrites() {
    // Proxy /api/backend/* to the Express server (business logic, uploads, CSV)
    const api = process.env.BACKEND_URL || "http://localhost:4000";
    return [{ source: "/api/backend/:path*", destination: `${api}/api/:path*` }];
  },
  webpack(config, { dev }) {
    // Disable filesystem cache in dev — failed cache writes leak memory on low-RAM machines
    if (dev) config.cache = false;
    return config;
  },
};

export default nextConfig;
