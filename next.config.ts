import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/html/tasks/**": ["./public/html-tasks/*.html"],
    "/web-design/*/tasks/**": ["./public/style-course/*.html"],
  },
};

export default nextConfig;
