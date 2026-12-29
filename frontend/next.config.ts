import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The badge of the development server would cover the account button in the sidebar.
  devIndicators: { position: "bottom-right" },
  // The photos are small WebP files already. Vercel's image service does not find them when the
  // website is one of two services, so the browser loads the files themselves.
  images: { unoptimized: true },
};

export default nextConfig;
