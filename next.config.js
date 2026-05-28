/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Required for geist fonts on Next.js < 15 (see geist package README)
  transpilePackages: ["geist"],
};

module.exports = nextConfig;
