import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Ảnh thật nằm trên Cloudinary: next/image chỉ sinh URL có f_auto,q_auto,w_<cỡ> (xem lib/media.ts).
  images: {
    loader: 'custom',
    loaderFile: './lib/cloudinary-loader.ts',
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
