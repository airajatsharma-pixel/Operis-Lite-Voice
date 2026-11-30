import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV !== "production";

const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  transpilePackages: [
    "@picovoice/porcupine-web",
    "@picovoice/web-voice-processor",
    "openwakeword-web",
  ],
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
      },
    ],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
  },
  webpack: (config, { isServer }) => {
    const browserOrt = path.join(rootDir, "node_modules/onnxruntime-web/dist/ort.wasm.min.mjs");
    config.resolve.alias = {
      ...config.resolve.alias,
      // Browser WASM build. The package "node" export breaks `next build`.
      "onnxruntime-web": browserOrt,
      "onnxruntime-web/dist/ort.node.min.mjs": browserOrt,
    };
    config.module.rules.push({
      test: /onnxruntime-web[\\/]dist[\\/].*\.mjs$/,
      type: "javascript/esm",
      // Keep `new URL("./ort.wasm.min.mjs", import.meta.url)` as a real URL.
      // Webpack otherwise passes the module object into RelativeURL, which calls url.replace.
      parser: {
        url: false,
      },
    });
    config.plugins.push({
      apply(compiler) {
        compiler.hooks.normalModuleFactory.tap("ReplaceOrtNodeBuild", (factory) => {
          factory.hooks.beforeResolve.tap("ReplaceOrtNodeBuild", (resolveData) => {
            if (!resolveData?.request) return;
            if (
              resolveData.request === "onnxruntime-web" ||
              resolveData.request.includes("ort.node.min.mjs")
            ) {
              resolveData.request = browserOrt;
            }
          });
        });
      },
    });
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
      };
    }
    return config;
  },
  async headers() {
    const devNoStore = isDev
      ? [
          {
            source: "/((?!_next/static|_next/image|favicon.ico).*)",
            headers: [
              {
                key: "Cache-Control",
                value: "no-store, must-revalidate",
              },
            ],
          },
        ]
      : [];

    return [
      ...devNoStore,
      {
        source: "/(.*)",
        headers: [
          { key: "X-DNS-Prefetch-Control", value: "on" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(self), geolocation=()",
          },
        ],
      },
      {
        source: "/openwakeword/ort/:file*.mjs",
        headers: [
          {
            key: "Content-Type",
            value: "text/javascript; charset=utf-8",
          },
        ],
      },
      {
        source: "/(.*)\\.(ico|svg|jpg|jpeg|png|webp|avif|woff2)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
