import { onMounted, ref, type Ref } from "vue";

/**
 * npm registry 最新版本共享客户端
 *
 * 三个消费方（NpmVersion / PackagesTable / EcosystemTable）统一走这里：
 *  - `/{pkg}/latest` 只返回一个版本的元数据，并支持浏览器跨域访问
 *  - 模块级 Promise 缓存：同页多个组件查同一包只发一次请求
 *  - 每个包在 sessionStorage 独立缓存 30 分钟
 *  - 失败静默降级：返回 null，组件展示构建时兜底版本
 */

const SESSION_PREFIX = "agileteam:npm-version:";
const TTL_MS = 30 * 60 * 1000;

/** 同一包的并发请求共享一个 Promise，完成后释放。 */
const inflight = new Map<string, Promise<string | null>>();

function writeSession(pkg: string, version: string) {
  try {
    sessionStorage.setItem(SESSION_PREFIX + pkg, JSON.stringify({ updated: Date.now(), version }));
  } catch {
    /* sessionStorage 不可用时忽略 */
  }
}

function readSessionFor(pkg: string): string | null {
  try {
    const raw = sessionStorage.getItem(SESSION_PREFIX + pkg);
    if (!raw) return null;
    const { updated, version } = JSON.parse(raw);
    const age = Date.now() - updated;
    if (!Number.isFinite(updated) || age < 0 || age >= TTL_MS) return null;
    return typeof version === "string" && version ? version : null;
  } catch {
    return null;
  }
}

/**
 * 查询包的最新版本（dist-tags.latest），带双层缓存。
 * @returns 最新版本号；获取失败返回 null（调用方展示兜底值）
 */
export function fetchNpmLatest(pkg: string): Promise<string | null> {
  const cached = readSessionFor(pkg);
  if (cached) return Promise.resolve(cached);
  if (inflight.has(pkg)) return inflight.get(pkg)!;

  const p = (async () => {
    try {
      const url = `https://registry.npmjs.org/${encodeURIComponent(pkg)}/latest`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
      if (!res.ok) return null;
      const data = (await res.json()) as { version?: string };
      if (typeof data.version !== "string" || !data.version) return null;
      writeSession(pkg, data.version);
      return data.version;
    } catch {
      return null;
    }
  })().finally(() => inflight.delete(pkg));
  inflight.set(pkg, p);
  return p;
}

/**
 * 组合式入口：挂载后并发查询一组包，返回响应式版本表。
 * @returns live map：包名 → 最新版本（查询成功才出现）
 */
export function useNpmVersions(pkgs: () => string[]): Ref<Record<string, string>> {
  const live = ref<Record<string, string>>({});
  onMounted(async () => {
    await Promise.all(pkgs().map(async (name) => {
      const version = await fetchNpmLatest(name);
      if (version) live.value[name] = version;
    }));
  });
  return live;
}
