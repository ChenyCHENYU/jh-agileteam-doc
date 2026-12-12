<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import RobotAdminPreview from './RobotAdminPreview.vue'
import { scenarios } from './mach-table-scenarios'

const apiLinks = {
  'useMachTableQuery()': '#remote-paging',
  bindings: '#remote-paging',
  'row-clicked': './api#events',
  'column-defs': './api#props',
  'row-key': './api#props',
  editable: './api#columns',
  'cell-value-changed': './api#events',
  'dragColumn()': './api#columns',
  rowDragPolicy: './api#props',
  'row-drag-end': './api#events',
  'api.rows.forEach()': './api#methods',
  'selectionColumn()': './api#columns',
  selectedRows: './api#methods',
  'row-selection': './api#props',
  'api.selection.clear()': './api#methods',
  'preset="detail"': './api#props',
  valueGetter: './api#columns',
  valueFormatter: './api#columns',
  'row-style-rules': './api#props',
  'enable-range-selection': './api#props',
  'api.io.copyRange()': './api#methods',
  'api.editing.undo()': './api#methods',
  summaryMethod: './api#props',
}

type Scenario = (typeof scenarios)[number]
const selected = ref<Scenario['id']>('remote-workbench')
const current = computed(() => scenarios.find(scenario => scenario.id === selected.value) ?? scenarios[0])
const source = computed(() => `https://github.com/ChenyCHENYU/Robot_Admin/blob/main/src/views/production-sales/${current.value.id}/${current.value.source}`)

function readHash() {
  const match = scenarios.find(scenario => window.location.hash === `#scene-${scenario.id}`)
  if (match) selected.value = match.id
}

function select(scenario: Scenario) {
  selected.value = scenario.id
  window.history.replaceState(window.history.state, '', `#scene-${scenario.id}`)
}

onMounted(() => {
  readHash()
  window.addEventListener('hashchange', readHash)
})
onUnmounted(() => window.removeEventListener('hashchange', readHash))
</script>

<template>
  <div class="mach-scenarios">
    <div class="scenario-picker" role="group" aria-label="选择 MachTable 实战场景">
      <button
        v-for="scenario in scenarios"
        :id="`scene-${scenario.id}`"
        :key="scenario.id"
        :aria-pressed="selected === scenario.id"
        type="button"
        @click="select(scenario)"
      >
        <strong>{{ scenario.label }}</strong>
        <span>{{ scenario.title }}</span>
      </button>
    </div>

    <section class="scenario-checks" :aria-label="`${current.title}的操作和 API`">
      <ul>
        <li v-for="check in current.checks" :key="check.effect">
          <span>{{ check.effect }}</span>
          <div class="scenario-api">
            <a v-for="api in check.api" :key="api" :href="apiLinks[api]"><code>{{ api }}</code></a>
          </div>
        </li>
      </ul>
      <a :href="source" target="_blank" rel="noopener noreferrer">查看此场景源码 ↗</a>
    </section>

    <RobotAdminPreview
      :key="current.id"
      :path="`/preview/production-sales/${current.id}`"
      :title="current.title"
    />
  </div>
</template>

<style scoped>
.scenario-picker {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-block: 16px;
}

.scenario-picker button {
  display: grid;
  gap: 4px;
  padding: 11px 13px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 9px;
  background: var(--vp-c-bg-soft);
  text-align: start;
  line-height: 1.45;
  scroll-margin-top: calc(var(--vp-nav-height) + 16px);
}

.scenario-picker button:hover,
.scenario-picker button[aria-pressed="true"] {
  border-color: var(--vp-c-brand-1);
}

.scenario-picker button[aria-pressed="true"] {
  background: var(--vp-c-brand-soft);
}

.scenario-picker span {
  color: var(--vp-c-text-2);
  font-size: 13px;
}

.scenario-checks {
  margin: 16px 0;
  padding: 0 14px 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 9px;
}

.scenario-checks ul {
  padding: 0;
  margin: 0 0 8px;
  list-style: none;
}

.scenario-checks li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 36%);
  align-items: start;
  gap: 8px 16px;
  padding-block: 10px;
  margin: 0;
  border-bottom: 1px solid var(--vp-c-divider);
  font-size: 14px;
}

.scenario-api {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.scenario-api a {
  max-width: 100%;
  text-decoration: none;
}

.scenario-checks li code {
  overflow-wrap: anywhere;
}

.scenario-checks > a {
  font-size: 13px;
}

@media (max-width: 700px) {
  .scenario-picker { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .scenario-checks li { grid-template-columns: minmax(0, 1fr); }
}
</style>
