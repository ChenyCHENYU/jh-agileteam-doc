/*
 * @Author: ChenYu ycyplus@gmail.com
 * @Date: 2026-01-25 17:34:41
 * @LastEditors: ChenYu ycyplus@gmail.com
 * @LastEditTime: 2026-02-05 08:55:27
 * @FilePath: \jh-agileteam-doc\docs\.vitepress\config\vite.ts
 * @Description:
 * Copyright (c) 2026 by CHENY, All Rights Reserved 😎.
 */
import type { UserConfig } from "vite";
import UnoCSS from "unocss/vite";
import { resolve } from "path";
import AutoImport from "unplugin-auto-import/vite";
import Components from "unplugin-vue-components/vite";

/**
 * Vite 配置
 * @description Vite 相关配置,包括插件、别名、构建选项等
 */
export const vite: UserConfig = {
  // 插件配置
  plugins: [
    UnoCSS(),

    // 自动导入 Vue API
    AutoImport({
      imports: [
        "vue",
        "vitepress",
      ],
      dts: resolve(import.meta.dirname, "../../types/auto-imports.d.ts"),
      eslintrc: {
        enabled: false,
      },
    }),

    // 自动导入组件
    Components({
      dirs: [resolve(import.meta.dirname, "../components")],
      extensions: ["vue"],
      include: [/\.vue$/, /\.md$/],
      dts: resolve(import.meta.dirname, "../../types/components.d.ts"),
    }),
  ],

  // 路径别名
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "../../"),
      "@components": resolve(import.meta.dirname, "../components"),
    },
  },

  // 开发服务器配置
  server: {
    port: 8866,
    host: process.env.VITEPRESS_HOST || true,
  },

  // 构建配置
  build: {
    chunkSizeWarningLimit: 1000,
  },

  // 预优化依赖
  optimizeDeps: {
    include: ["vue"],
  },

  // CSS 配置
  // 注：vite 8 已移除 legacy Sass API，modern-compiler 成为默认，无需再显式声明 api
  css: {
    preprocessorOptions: {
      scss: {},
    },
  },
};

