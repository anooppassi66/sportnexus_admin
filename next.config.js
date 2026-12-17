/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [{ protocol: 'http', hostname: 'localhost', port: '5001' },{ protocol: 'http', hostname: '52.64.40.205', port: '4003' },{ protocol: 'http', hostname: '32.199.52.84', port: '4003' },{ protocol: 'http', hostname: '32.199.52.84', port: '5001' },{ protocol: 'https', hostname: 'sports.astrainternal.com/superadmin'},{ protocol: 'https', hostname: 'sports.astrainternal.com/admin'},{ protocol: 'https', hostname: '*.sports.astrainternal.com/admin'}],
  },
  basePath: '/admin',
};

module.exports = nextConfig;
