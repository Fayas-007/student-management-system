import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The badge of the development server would cover the account button in the sidebar.
  devIndicators: { position: "bottom-right" },
  // The photos are small WebP files already. Vercel's image service does not find them when the
  // website is one of two services, so the browser loads the files themselves.
  images: { unoptimized: true },
  // Old addresses, from the time when a subject was called a course.
  async redirects() {
    return [
      { source: "/dashboard/courses", destination: "/dashboard/subjects", permanent: false },
      { source: "/dashboard/my-courses/:path*", destination: "/dashboard/my-subjects/:path*", permanent: false },
      { source: "/dashboard/course-catalog", destination: "/dashboard/subject-catalog", permanent: false },
    ];
  },
};

export default nextConfig;
