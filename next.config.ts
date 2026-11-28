import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // microCMS に登録したこのサービスの画像だけを next/image で最適化できるようにする
    remotePatterns: [new URL("https://images.microcms-assets.io/assets/5ff3daba55644182894fb7d6d45a404c/**")],
  },
  experimental: {
    // 電波が届かないときにページを移動しても、ブラウザのエラー画面に切り替えず、つながったら自動で読み込む。
    // 表示中のページや、戻る・進むで戻れるページは、手元に残っている内容でそのまま見られる
    useOffline: true,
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
