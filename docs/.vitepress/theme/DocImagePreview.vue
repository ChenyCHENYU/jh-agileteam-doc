<script setup lang="ts">
import { onContentUpdated, useRoute } from 'vitepress'
import { onMounted, onUnmounted, ref, watch } from 'vue'

const route = useRoute()
const dialog = ref<HTMLDialogElement | null>(null)
const viewport = ref<HTMLDivElement | null>(null)
const previewImage = ref<HTMLImageElement | null>(null)
const preview = ref<{ src: string; alt: string } | null>(null)
const zoom = ref({ scale: 1, x: 0, y: 0 })
type Point = { x: number; y: number }
const pointers = new Map<number, Point>()
let opener: HTMLElement | null = null

const triggerClass = 'doc-image-preview-trigger'
const imagePath = /\.(?:avif|gif|jpe?g|png|svg|webp)$/i

function prepareImages() {
  for (const image of document.querySelectorAll<HTMLImageElement>('.vp-doc img')) {
    if (!image.src || image.closest('.author-tag, .member-card, [data-no-image-preview]')) continue

    const control = image.closest<HTMLAnchorElement | HTMLButtonElement>('a, button')
    if (control instanceof HTMLButtonElement && !control.hasAttribute('data-image-preview')) continue
    if (control instanceof HTMLAnchorElement) {
      if (control.hasAttribute('download')) continue
      if (control.href !== image.src && control.href !== image.currentSrc && !imagePath.test(control.pathname)) continue
    }

    const trigger = control ?? image
    trigger.classList.add(triggerClass)
    trigger.setAttribute('aria-haspopup', 'dialog')
    if (trigger === image) {
      image.tabIndex = 0
      image.setAttribute('role', 'button')
      image.setAttribute('aria-label', image.alt ? `预览图片 · ${image.alt}` : '预览图片')
    }
  }
}

function openPreview(trigger: HTMLElement) {
  const image = trigger instanceof HTMLImageElement ? trigger : trigger.querySelector('img')
  const src = trigger instanceof HTMLAnchorElement ? trigger.href : image?.currentSrc || image?.src
  if (!image || !src || !dialog.value || dialog.value.open) return

  opener = trigger
  resetZoom()
  preview.value = { src, alt: image.alt }
  dialog.value.showModal()
}

function handleClick(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
  if (!(event.target instanceof Element)) return

  const trigger = event.target.closest<HTMLElement>(`.${triggerClass}`)
  if (!trigger) return

  event.preventDefault()
  openPreview(trigger)
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' && event.key !== ' ') return
  if (!(event.target instanceof HTMLImageElement) || !event.target.classList.contains(triggerClass)) return

  event.preventDefault()
  openPreview(event.target)
}

function closePreview() {
  dialog.value?.close()
}

function resetZoom() {
  zoom.value = { scale: 1, x: 0, y: 0 }
  pointers.clear()
}

function zoomAt(nextScale: number, from?: Point, to = from) {
  const surface = viewport.value
  const image = previewImage.value
  if (!surface || !image?.offsetWidth) return

  const rect = surface.getBoundingClientRect()
  const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  const start = from ?? center
  const end = to ?? center
  const current = zoom.value
  const scale = Math.max(1, Math.min(5, nextScale))
  const ratio = scale / current.scale
  const limitX = Math.max(0, (image.offsetWidth * scale - surface.clientWidth) / 2)
  const limitY = Math.max(0, (image.offsetHeight * scale - surface.clientHeight) / 2)
  const x = end.x - center.x - (start.x - center.x - current.x) * ratio
  const y = end.y - center.y - (start.y - center.y - current.y) * ratio
  zoom.value = { scale, x: Math.max(-limitX, Math.min(limitX, x)), y: Math.max(-limitY, Math.min(limitY, y)) }
}

function handleWheel(event: WheelEvent) {
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? (viewport.value?.clientHeight ?? 100) : 1
  const point = { x: event.clientX, y: event.clientY }
  zoomAt(zoom.value.scale * Math.exp(-event.deltaY * unit * 0.002), point)
}

function handleZoomKey(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (event.key !== '+' && event.key !== '=' && event.key !== '-') return

  event.preventDefault()
  zoomAt(zoom.value.scale * (event.key === '-' ? 1 / 1.2 : 1.2))
}

function startPointer(event: PointerEvent) {
  if (event.button !== 0 || pointers.size >= 2) return
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  viewport.value?.setPointerCapture(event.pointerId)
}

function movePointer(event: PointerEvent) {
  const previous = pointers.get(event.pointerId)
  if (!previous) return

  const next = { x: event.clientX, y: event.clientY }
  const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)?.[1]
  if (other) {
    const distance = Math.hypot(previous.x - other.x, previous.y - other.y)
    if (distance > 0) {
      const ratio = Math.hypot(next.x - other.x, next.y - other.y) / distance
      const midpoint = (point: Point) => ({ x: (point.x + other.x) / 2, y: (point.y + other.y) / 2 })
      zoomAt(zoom.value.scale * ratio, midpoint(previous), midpoint(next))
    }
  } else if (zoom.value.scale > 1) {
    zoomAt(zoom.value.scale, previous, next)
  }
  pointers.set(event.pointerId, next)
}

function endPointer(event: PointerEvent) {
  pointers.delete(event.pointerId)
}

function resetPreview() {
  if (dialog.value?.open) return
  preview.value = null
  resetZoom()
  if (opener?.isConnected) opener.focus({ preventScroll: true })
  opener = null
}

onContentUpdated(prepareImages)

onMounted(() => {
  prepareImages()
  document.addEventListener('click', handleClick)
  document.addEventListener('keydown', handleKeydown)
  window.addEventListener('resize', resetZoom)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClick)
  document.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('resize', resetZoom)
})

watch(() => route.path, closePreview)
</script>

<template>
  <dialog
    ref="dialog"
    class="doc-image-preview"
    aria-labelledby="doc-image-preview-title"
    @click.self="closePreview"
    @close="resetPreview"
    @keydown="handleZoomKey"
  >
    <header class="preview-toolbar">
      <h2 id="doc-image-preview-title">图片预览</h2>
      <span class="preview-hint">滚轮或双指缩放</span>
      <button type="button" autofocus @click="closePreview">关闭</button>
    </header>
    <div
      ref="viewport"
      class="preview-viewport"
      :class="{ 'preview-viewport--zoomed': zoom.scale > 1 }"
      @wheel.prevent="handleWheel"
      @pointerdown="startPointer"
      @pointermove="movePointer"
      @pointerup="endPointer"
      @pointercancel="endPointer"
      @lostpointercapture="endPointer"
    >
      <img
        v-if="preview"
        ref="previewImage"
        :src="preview.src"
        :alt="preview.alt"
        :style="{ transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})` }"
        decoding="async"
        draggable="false"
      />
    </div>
  </dialog>
</template>

<style scoped>
:global(.doc-image-preview-trigger) {
  cursor: zoom-in;
}

:global(.doc-image-preview-trigger:focus-visible) {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 3px;
}

:global(html:has(.doc-image-preview[open])) {
  overflow: hidden;
  scrollbar-gutter: stable;
}

.doc-image-preview {
  position: fixed;
  inset: 0;
  box-sizing: border-box;
  width: max-content;
  max-width: min(72rem, calc(100vw - 24px));
  max-height: calc(100dvh - 24px);
  margin: auto;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text-1);
  box-shadow: 0 24px 80px rgb(0 0 0 / 24%);
}

.doc-image-preview[open] {
  display: flex;
  flex-direction: column;
}

.doc-image-preview::backdrop {
  background: rgb(14 13 24 / 66%);
}

.preview-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  flex-wrap: wrap;
  padding: 8px 12px 8px 16px;
  border-bottom: 1px solid var(--vp-c-divider);
}

.preview-toolbar h2 {
  font-size: 14px;
  font-weight: 650;
}

.preview-hint {
  margin-inline-start: auto;
  color: var(--vp-c-text-2);
  font-size: 12px;
}

.preview-toolbar button {
  min-height: 36px;
  padding: 4px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 7px;
  background: var(--vp-c-bg-soft);
  font-size: 13px;
}

.preview-toolbar button:hover {
  color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
}

.preview-toolbar button:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.preview-viewport {
  display: grid;
  min-height: 0;
  place-items: center;
  padding: 12px;
  overflow: hidden;
  overscroll-behavior: contain;
  background: var(--vp-c-bg);
  touch-action: none;
  user-select: none;
}

.preview-viewport img {
  display: block;
  min-width: 0;
  width: auto;
  height: auto;
  max-width: min(100%, calc(100vw - 50px));
  max-height: calc(100dvh - 120px);
  object-fit: contain;
}

.preview-viewport--zoomed {
  cursor: grab;
}

.preview-viewport--zoomed:active {
  cursor: grabbing;
}
</style>
