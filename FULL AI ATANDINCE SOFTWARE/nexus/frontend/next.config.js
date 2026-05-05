/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { domains: ['api.dicebear.com', 'ui-avatars.com'] },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000',
    NEXT_PUBLIC_APP_NAME: 'Nexus Office OS'
  }
}
module.exports = nextConfig
