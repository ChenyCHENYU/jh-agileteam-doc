<script setup lang="ts">
import { useRoute, withBase } from "vitepress";
import { onMounted, onUnmounted, ref } from "vue";
import { useNpmVersions } from "../../composables/useNpmDistTags";
import VersionChip from "../VersionChip/index.vue";
import { catalogs, isPublicPackage, packageAnchor, type CatalogScope, type EcosystemPackage } from "./data";
import { data as npmDownloads } from "./npm-downloads.data";
import { dayMs, forEachPackage, getCumulativeDownloads, getLatestDownloadDay, sumDownloadWindow } from "./npm-downloads";

const props = withDefaults(defineProps<{ catalog?: CatalogScope }>(), {
  catalog: "engineering",
});

const groups = catalogs[props.catalog];
const route = useRoute();
const entries = groups.flatMap((group) => group.packages);
const publicPackageNames = entries.filter(isPublicPackage).map((pkg) => pkg.name);
const liveVersions = useNpmVersions(() => publicPackageNames);
const repositoryVersions = ref<Record<string, string>>({});
const downloadTotals = ref({ ...npmDownloads.totals });
const numberFormat = new Intl.NumberFormat("zh-CN");

function formatDownloads(name: string) {
  const count = downloadTotals.value[name];
  return count == null ? "暂无数据" : numberFormat.format(count);
}

function versionSource(pkg: EcosystemPackage) {
  if (pkg.kind === "internal") return "来自项目锁文件";
  if (pkg.kind !== "project") return undefined;
  if (!pkg.versionManifest) return "来自内部项目的 package.json";
  return repositoryVersions.value[pkg.name]
    ? "来自模板仓库 main 分支的 package.json"
    : "模板仓库的参考版本";
}

async function refreshTemplateVersions() {
  await Promise.all(entries.map(async (pkg) => {
    if (pkg.kind !== "project" || !pkg.versionManifest) return;
    try {
      const response = await fetch(pkg.versionManifest, { signal: AbortSignal.timeout(8_000) });
      if (!response.ok) return;
      const manifest = (await response.json()) as { version?: string };
      if (typeof manifest.version === "string" && manifest.version) {
        repositoryVersions.value[pkg.name] = manifest.version;
      }
    } catch {
      // 保留已核对的模板版本。
    }
  }));
}

const cachePrefix = "agileteam:npm-downloads:";
let active = true;
onUnmounted(() => { active = false; });

function restoreDownloads(name: string, yesterday: number): number {
  const through = Date.parse(npmDownloads.through ?? "");
  const snapshotDay = npmDownloads.totals[name] != null && Number.isFinite(through) ? through : 0;
  try {
    const raw = sessionStorage.getItem(cachePrefix + name);
    if (!raw) return snapshotDay;
    const { day, total } = JSON.parse(raw);
    if (Number.isSafeInteger(day) && day % dayMs === 0 && day > snapshotDay && day <= yesterday &&
        Number.isSafeInteger(total) && total >= 0) {
      downloadTotals.value[name] = total;
      return day;
    }
  } catch {
    // 存储不可用时沿用构建快照。
  }
  return snapshotDay;
}

async function refreshDownloads() {
  // npm 只发布已结束的 UTC 自然日。逐包从已知的最新一天续算，避免重复累加。
  const yesterday = Math.floor(Date.now() / dayMs) * dayMs - dayMs;
  const through = new Map(publicPackageNames.map(name => [name, restoreDownloads(name, yesterday)]));
  const pending = publicPackageNames.filter(name => through.get(name)! < yesterday);
  if (!pending.length) return;
  const latest = await getLatestDownloadDay();
  if (latest === null || !active) return;
  await forEachPackage(pending, async (name) => {
    const day = through.get(name)!;
    if (!active || day >= latest) return;
    const added = day
      ? await sumDownloadWindow(name, day + dayMs, latest)
      : await getCumulativeDownloads(name, latest);
    if (added === null || !active) return;
    const total = day ? downloadTotals.value[name]! + added : added;
    downloadTotals.value[name] = total;
    try {
      sessionStorage.setItem(cachePrefix + name, JSON.stringify({ day: latest, total }));
    } catch {
      // 本次查询结果仍可在当前页面使用。
    }
  });
}

onMounted(async () => {
  await Promise.all([refreshTemplateVersions(), refreshDownloads()]);
});
</script>

<template>
  <div class="package-directory">
    <header class="directory-hero">
      <div class="directory-intro"><slot /></div>
      <a
        class="directory-switch"
        :href="withBase(catalog === 'engineering' ? '/views/open-source/' : '/views/ecosystem/')"
      >
        {{ catalog === 'engineering' ? '开源工具目录' : '金恒工程生态' }}
        <span class="vpi-arrow-right" aria-hidden="true" />
      </a>
    </header>

    <div id="npm-数据看板" class="directory-content">
      <section v-for="group in groups" :key="group.id" class="package-group" :aria-labelledby="group.id">
        <div class="group-heading">
          <div>
            <h2 :id="group.id">{{ group.title }}</h2>
            <p>{{ group.description }}</p>
          </div>
          <a v-if="group.resource" class="group-link" :href="withBase(group.resource.href)">
            {{ group.resource.title }} <span class="vpi-arrow-right" aria-hidden="true" />
          </a>
        </div>

        <div class="package-grid">
          <article
            v-for="pkg in group.packages"
            :id="packageAnchor(pkg.name)"
            :key="pkg.name"
            class="package-card"
            :class="{ 'is-target': route.hash === '#' + packageAnchor(pkg.name) }"
          >
            <h3>{{ pkg.title }}</h3>
            <code class="package-name">{{ pkg.name }}</code>
            <p class="package-description">{{ pkg.description }}</p>
            <p v-if="pkg.kind === 'internal' && pkg.versionNote" class="package-version-note">{{ pkg.versionNote }}</p>
            <dl class="package-metrics">
              <div>
                <dt>{{ pkg.kind === 'internal' ? '项目锁定版本' : '版本' }}</dt>
                <dd>
                  <VersionChip
                    :version="liveVersions[pkg.name] ?? repositoryVersions[pkg.name] ?? pkg.version"
                    :live="!!(liveVersions[pkg.name] || repositoryVersions[pkg.name])"
                    :source-title="versionSource(pkg)"
                  />
                </dd>
              </div>
              <div v-if="pkg.kind === 'project'">
                <dt>类型</dt>
                <dd class="metric-text">{{ pkg.projectType }}</dd>
              </div>
              <div v-else-if="pkg.kind === 'internal'">
                <dt>来源</dt>
                <dd class="metric-text">内部制品库</dd>
              </div>
              <div v-else>
                <dt>累计下载量</dt>
                <dd :class="{ 'metric-placeholder': downloadTotals[pkg.name] == null }">
                  {{ formatDownloads(pkg.name) }}
                </dd>
              </div>
            </dl>
            <div class="package-actions">
              <div class="package-links">
                <a v-if="isPublicPackage(pkg)" :href="`https://www.npmjs.com/package/${pkg.name}`" :aria-label="`npm · ${pkg.name}`">
                  npm <span aria-hidden="true">↗</span>
                </a>
                <a v-if="pkg.doc" :href="withBase(pkg.doc)" :aria-label="`接入文档 · ${pkg.title}`">
                  接入文档 <span class="vpi-arrow-right" aria-hidden="true" />
                </a>
                <a v-if="pkg.repository" :href="pkg.repository" :aria-label="`源码 · ${pkg.title}`">
                  源码 <span aria-hidden="true">↗</span>
                </a>
              </div>
              <a v-if="pkg.licenseUrl" class="package-license" :href="pkg.licenseUrl">{{ pkg.license }}</a>
              <span v-else-if="pkg.license" class="package-license">{{ pkg.license }}</span>
            </div>
          </article>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped src="./style.css"></style>
