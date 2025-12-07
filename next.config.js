/** @type {import('next').NextConfig} */
const nextConfig = {
    // Configurazioni build
    eslint: {
        // Ignora errori ESLint durante build (permette CI/CD anche con warning)
        ignoreDuringBuilds: true,
    },
    typescript: {
        // Ignora errori TS durante build (per deploy rapidi)
        ignoreBuildErrors: true,
    },
    // Configurazione immagini per domini esterni se necessario
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: '**.googleusercontent.com',
            },
        ],
    },
};

module.exports = nextConfig;
