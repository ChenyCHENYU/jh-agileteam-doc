<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

const props = defineProps<{ path: `/preview/${string}`; title: string }>()
const href = computed(() => `https://robotadmin.cn/#${props.path}`)
const embedded = ref(false)
const localPreviewHref = ref('')

onMounted(() => {
  const url = new URL(window.location.href)
  const { hostname, protocol } = url

  // Keep this list aligned with RobotAdmin's published frame-ancestors policy.
  embedded.value = (protocol === 'http:' && hostname === 'localhost') ||
    (protocol === 'https:' && (
      hostname === 'tzagileteam.com' || hostname === 'www.tzagileteam.com' ||
      hostname === 'robotadmin.cn' || hostname.endsWith('.vercel.app')
    ))

  if (protocol === 'http:' && hostname === '127.0.0.1') {
    url.hostname = 'localhost'
    localPreviewHref.value = url.href
  }
})
</script>

<template>
  <figure class="robotadmin-preview">
    <figcaption class="preview-header">
      <div class="preview-name">
        <span>RobotAdmin</span>
        <strong>{{ title }}</strong>
      </div>
      <a :href="href" target="_blank" rel="noopener noreferrer">在 RobotAdmin 打开 ↗</a>
    </figcaption>
    <iframe
      v-if="embedded"
      class="preview-frame"
      :src="href"
      :title="`RobotAdmin · ${title}`"
      loading="lazy"
      referrerpolicy="no-referrer"
    />
    <p v-else-if="localPreviewHref" class="preview-fallback">
      <a :href="localPreviewHref">用 localhost 打开本页，体验页内预览</a>
    </p>
  </figure>
</template>

<style scoped>
.robotadmin-preview {
  overflow: hidden;
  margin: 18px 0 24px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  background: var(--vp-c-bg);
  box-shadow: 0 8px 26px color-mix(in srgb, var(--vp-c-text-1) 5%, transparent);
}

.preview-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  background: var(--vp-c-bg-soft);
}

.preview-header a,
.preview-fallback a {
  font-size: 14px;
}

.preview-name {
  display: grid;
  gap: 3px;
  line-height: 1.4;
}

.preview-name span {
  color: var(--vp-c-text-2);
  font-size: 12px;
}

.preview-frame {
  display: block;
  width: 100%;
  height: clamp(560px, 76vh, 820px);
  border: 0;
  border-top: 1px solid var(--vp-c-divider);
}

.preview-fallback {
  margin: 0;
  padding: 10px 18px;
  border-top: 1px solid var(--vp-c-divider);
}

@media (max-width: 640px) {
  .preview-frame { height: 520px; }
}
</style>
