<script setup lang="ts">
import DefaultTheme from 'vitepress/theme'
import DocImagePreview from './DocImagePreview.vue'
import SiteLoading from './SiteLoading.vue'
import { useRouter } from 'vitepress'
import { ref, onMounted, watch, nextTick } from 'vue'

const { Layout } = DefaultTheme

// ─── 路由切换过渡 ───
const router = useRouter()
const isNavigating = ref(false)

const compactTableHeaders = new Set([
  '层级',
  '状态',
  '序号',
  '编号',
  '名称',
  '属性名',
  '方法名',
  '事件名',
  '参数',
  '类型',
  '默认值',
  '返回值',
  '必填',
  '版本',
  '数量',
  '操作'
])

const optimizeDocumentTables = () => {
  document.querySelectorAll<HTMLTableElement>('.vp-doc table').forEach((table) => {
    table.querySelectorAll('.is-compact-column').forEach((cell) => {
      cell.classList.remove('is-compact-column')
    })

    const headers = Array.from(table.querySelectorAll<HTMLTableCellElement>('thead th'))
    const rows = Array.from(table.querySelectorAll<HTMLTableRowElement>('tbody tr'))

    headers.forEach((header, columnIndex) => {
      const cells = rows
        .map((row) => row.children.item(columnIndex))
        .filter((cell): cell is Element => cell !== null)

      const headerText = header.textContent?.replace(/\s+/g, '') ?? ''
      const allCellsAreShort = cells.length > 0 && cells.every((cell) => {
        const text = cell.textContent?.replace(/\s+/g, ' ').trim() ?? ''
        const hasComplexContent = cell.querySelector('ul, ol, pre, br') !== null
        return !hasComplexContent && text.length <= 12
      })

      if (compactTableHeaders.has(headerText) || allCellsAreShort) {
        const compactCells = [header, ...cells]
        compactCells.forEach((cell) => {
          cell.classList.add('is-compact-column')
        })
      }
    })
  })
}

const scheduleTableOptimization = () => {
  nextTick(() => {
    requestAnimationFrame(optimizeDocumentTables)
  })
}

onMounted(scheduleTableOptimization)

watch(
  () => router.route.path,
  () => {
    // 通知 Waline 评论系统路由变化
    window.dispatchEvent(new Event('vitepress:route-change'))
    // 显示进度条
    isNavigating.value = true
    nextTick(() => {
      setTimeout(() => {
        isNavigating.value = false
      }, 480)
    })
    scheduleTableOptimization()
    // 内容区品牌过渡：只动画正文列（.VPDoc .main），不碰整个 VPContent——
    // transform 会破坏侧边栏/TOC 的 position:sticky（表现为栏目"掉下来"）
    nextTick(() => {
      const content = document.querySelector('.VPDoc .main')
      if (!content) return
      content.classList.remove('page-transition')
      // 强制 reflow，确保连续切换时动画能重新触发
      void (content as HTMLElement).offsetWidth
      content.classList.add('page-transition')
      setTimeout(() => content.classList.remove('page-transition'), 400)
    })
  }
)
</script>

<template>
  <SiteLoading />

  <!-- 路由切换进度条 -->
  <Transition name="nav-progress">
    <div v-if="isNavigating" class="nav-progress-bar" />
  </Transition>

  <!-- 主内容 -->
  <Layout />
  <DocImagePreview />
</template>

<style>
.nav-progress-bar {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 9998;
  width: 100%;
  height: 2px;
  background: linear-gradient(90deg, #667eea, #764ba2, #667eea);
  background-size: 200% 100%;
  animation: progress-slide 0.8s ease-in-out infinite;
  border-radius: 0 1px 1px 0;
}

/* ═══════════════════════════════════════════
   过渡动画
   ═══════════════════════════════════════════ */
.nav-progress-enter-active {
  transition: opacity 0.25s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.nav-progress-leave-active {
  transition: opacity 0.45s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.nav-progress-enter-from,
.nav-progress-leave-to {
  opacity: 0;
}

/* ═══════════════════════════════════════════
   关键帧
   ═══════════════════════════════════════════ */
@keyframes progress-slide {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
@media (prefers-reduced-motion: reduce) {
  .nav-progress-bar {
    animation: none;
  }
}
</style>
