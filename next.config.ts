import type { NextConfig } from "next";
import { execSync } from "child_process";
import path from "path";

function resolveBuildMeta() {
  let sha = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || "";
  let commitTime = "";
  try {
    if (!sha) {
      sha = execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] })
        .toString()
        .trim();
    }
    commitTime = execSync("git log -1 --format=%cI", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    if (!sha) sha = "local";
  }
  const deployEnv = process.env.VERCEL_DEPLOYMENT_ID ? "vercel" : "local";
  return {
    NEXT_PUBLIC_BUILD_SHA: sha || "local",
    NEXT_PUBLIC_BUILD_TIME: new Date().toISOString(),
    NEXT_PUBLIC_COMMIT_TIME: commitTime || new Date().toISOString(),
    NEXT_PUBLIC_DEPLOY_ENV: deployEnv,
  };
}

const buildMeta = resolveBuildMeta();

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  {
    key: "Content-Security-Policy-Report-Only",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data: https://fonts.gstatic.com",
      "connect-src 'self' https:",
      "worker-src 'self' blob:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  env: buildMeta,
  reactStrictMode: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
  experimental: {
    viewTransition: true,
    optimizePackageImports: [
      "lucide-react",
      "three",
      "@react-three/fiber",
      "@react-three/drei",
      "@react-three/postprocessing",
      "framer-motion",
      "gsap",
    ],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  serverExternalPackages: ["better-sqlite3"],
  turbopack: {
    resolveAlias: {
      'three/src/': './node_modules/three/src/',
      'three/examples/': './node_modules/three/examples/',
      'three/build/': './node_modules/three/build/',
      'three': './lib/three-wrapper.ts',
    },
    ignoreIssue: [
      {
        path: '**/next.config.ts',
        title: 'Encountered unexpected file in NFT list',
      },
    ],
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      'three$': path.join(__dirname, 'lib', 'three-wrapper.ts'),
    };
    return config;
  },
};

export default nextConfig;
