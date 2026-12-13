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
      {
        source: '/login',
        destination: '/',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
