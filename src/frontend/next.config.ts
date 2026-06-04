import type { NextConfig } from "next";

// The browser calls same-origin "/api/*"; Next proxies it server-side to the
// backend (avoids CORS and keeps the backend URL off the client). Inside the
// compose network the backend is reachable at http://backend:8080; for local
// `next dev` it defaults to the published port.
const backend = process.env.BACKEND_INTERNAL_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backend}/:path*` }];
  },
};

export default nextConfig;
