import type { WalineEmojiInfo, WalineInitOptions, WalineInstance } from "@waline/client";

export interface WalineCommentsOptions extends Omit<WalineInitOptions, "el"> {
  el?: string | HTMLElement;
  mountDelay?: number;
}

/**
 * Waline 评论系统 — 懒加载版本
 * 使用 IntersectionObserver 检测评论区域进入视口后再加载 Waline 资源，
 * 避免阻塞首屏渲染和不必要的网络请求。
 */
export function useWalineComments(options: WalineCommentsOptions) {
  return {
    name: "vitepress-plugin-waline-comments",
    enhanceApp() {
      if (typeof window === "undefined") return;

      let walineInstance: WalineInstance | null = null;
      let target: HTMLElement | null = null;
      let observer: IntersectionObserver | null = null;
      let mountTimer: number | undefined;
      let emojiRequest: Promise<WalineEmojiInfo | null> | undefined;

      // Waline 的默认表情包会直接请求 CDN。独立加载，离线时仍可使用评论编辑器。
      async function loadEmoji() {
        const folder = "https://unpkg.com/@waline/emojis@1.1.0/weibo";
        try {
          const res = await fetch(`${folder}/info.json`, { signal: AbortSignal.timeout(5000) });
          if (!res.ok) return null;
          const info: WalineEmojiInfo = await res.json();
          if (!Array.isArray(info?.items) || typeof info.icon !== "string") return null;
          return { ...info, folder };
        } catch {
          return null;
        }
      }

      const loadAndMount = async (element: HTMLElement) => {
        if (target !== element || walineInstance) return;
        try {
          // ESM 复用模块缓存，每个文档页需要自己的评论实例。
          const [{ init }] = await Promise.all([
            import("@waline/client"),
            import("@waline/client/style"),
          ]);
          if (target !== element || !element.isConnected || walineInstance) return;
          walineInstance = init({
            ...options,
            emoji: options.emoji ?? false,
            el: element,
            dark: document.documentElement.classList.contains("dark"),
          });
          if (options.emoji === undefined) {
            const emoji = await (emojiRequest ??= loadEmoji());
            if (emoji && element === target && element.isConnected) {
              walineInstance?.update({ emoji: [emoji] });
            }
          }
        } catch (error) {
          console.warn("[Waline] 评论资源加载失败：", error);
        }
      };

      const createTarget = (): HTMLElement | null => {
        const path = window.location.pathname;
        if (path === "/" || path === "/index.html") return null;

        if (!target) {
          target = document.createElement("div");
          target.id = "waline";
          target.className = "waline-wrapper";

          const container =
            document.querySelector(".VPDoc .content-container") ||
            document.querySelector(".VPDoc .content") ||
            document.querySelector("main");

          if (!container) {
            target = null;
            return null;
          }

          const footer = Array.from(container.children).find(
            (el) =>
              el.classList.contains("prev-next") ||
              el.classList.contains("page-footer")
          );

          if (footer) {
            container.insertBefore(target, footer);
          } else {
            container.appendChild(target);
          }
        }

        return target;
      };

      const setupObserver = () => {
        window.clearTimeout(mountTimer);
        if (walineInstance) {
          walineInstance.destroy?.();
          walineInstance = null;
        }
        if (target) {
          target.remove();
          target = null;
        }
        if (observer) {
          observer.disconnect();
          observer = null;
        }

        mountTimer = window.setTimeout(() => {
          const el = createTarget();
          if (!el) return;

          // IntersectionObserver: 评论区进入视口 200px 范围内时触发加载
          observer = new IntersectionObserver(
            (entries) => {
              if (entries[0]?.isIntersecting && target === el) {
                observer?.disconnect();
                void loadAndMount(el);
              }
            },
            { rootMargin: "200px" }
          );
          observer.observe(el);
        }, options.mountDelay ?? 300);
      };

      // 路由变化时重新挂载
      window.addEventListener("vitepress:route-change", setupObserver);
      // 前进、后退由 Layout 的路由监听统一处理，页内锚点变化不重建实例。

      if (document.readyState === "complete") {
        setupObserver();
      } else {
        window.addEventListener("load", setupObserver);
      }

      // 暗色模式切换同步
      const darkModeObserver = new MutationObserver(() => {
        if (walineInstance) {
          const isDark = document.documentElement.classList.contains("dark");
          walineInstance.update({ dark: isDark });
        }
      });

      darkModeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });
    },
  };
}
