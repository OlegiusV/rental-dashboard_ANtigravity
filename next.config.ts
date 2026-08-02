import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ['node-ical'],
  async redirects() {
    return [
      {
        source: '/calendar',
        destination: '/',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
