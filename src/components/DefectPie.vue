<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { defectDistribution } from '../defectColors'

const props = defineProps<{ segments: ReturnType<typeof defectDistribution> }>()
const active = ref<number>()
const tooltip = ref<HTMLDivElement>()
const position = ref({ left: 0, top: 0 })
const current = computed(() => active.value === undefined ? undefined : props.segments[active.value])
const format = (value: number) => new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(value)
function point(percent: number) {
 const angle = percent / 100 * Math.PI * 2 - Math.PI / 2
 return `${50 + 48 * Math.cos(angle)},${50 + 48 * Math.sin(angle)}`
}
const slices = computed(() => props.segments.map(item => ({
 ...item,
 path: item.ratio >= 100 ? 'M50,2 A48,48 0 1,1 50,98 A48,48 0 1,1 50,2 Z'
  : `M50,50 L${point(item.offset)} A48,48 0 ${item.ratio > 50 ? 1 : 0},1 ${point(item.offset + item.ratio)} Z`,
})))
async function show(index: number, event: PointerEvent | FocusEvent) {
 active.value = index
 const bounds = (event.currentTarget as SVGElement).getBoundingClientRect()
 const x = 'clientX' in event ? event.clientX : bounds.x + bounds.width / 2
 const y = 'clientY' in event ? event.clientY : bounds.y + bounds.height / 2
 position.value = { left: x + 12, top: y + 12 }
 await nextTick()
 if (tooltip.value) position.value = {
  left: Math.max(8, Math.min(x + 12, window.innerWidth - tooltip.value.offsetWidth - 8)),
  top: Math.max(8, Math.min(y + 12, window.innerHeight - tooltip.value.offsetHeight - 8)),
 }
}
watch(() => props.segments, () => { active.value = undefined })
</script>

<template>
<div class="quality-pie" role="img" :aria-label="`质量缺陷分布饼图，共${segments.length}类缺陷`" @pointerleave="active=undefined">
 <svg viewBox="0 0 100 100">
  <circle v-if="!slices.length" cx="50" cy="50" r="48" fill="#e5e7eb" />
  <path v-for="(item,index) in slices" :key="item.name" :data-defect-name="item.name" :d="item.path" :fill="item.color" stroke="white" stroke-width="0.35" tabindex="0" :aria-label="`${item.name}：${format(item.count)}，占比${item.ratio.toFixed(2)}%`" :class="{ emphasized: active===index }" @pointerenter="show(index,$event)" @pointermove="show(index,$event)" @pointerdown="show(index,$event)" @focus="show(index,$event)" @blur="active=undefined" />
 </svg>
</div>
<Teleport to="body">
 <div v-if="current" ref="tooltip" class="defect-pie-tooltip" role="tooltip" :style="{left:position.left+'px',top:position.top+'px'}">
  <div class="defect-pie-tooltip-name"><i :style="{backgroundColor:current.color}"></i>{{ current.name }}</div>
  <div>缺陷数量：<b>{{ format(current.count) }}</b></div>
  <div>占比：<b>{{ current.ratio.toFixed(2) }}%</b></div>
 </div>
</Teleport>
</template>

<style scoped>
.quality-pie{width:var(--summary-chart-size,clamp(120px,11vw,160px));aspect-ratio:1;flex-shrink:0}
svg{display:block;width:100%;height:100%;overflow:visible}
path{cursor:pointer;transition:filter .12s}
path.emphasized{filter:brightness(1.2);stroke-width:1}
path:focus-visible{outline:none;stroke:#24334a;stroke-width:1.5}
.defect-pie-tooltip{position:fixed;z-index:3000;max-width:min(300px,calc(100vw - 16px));padding:10px 12px;border:1px solid #e0e6ee;border-radius:5px;background:white;box-shadow:0 4px 16px #172b4d26;font-size:12px;color:#526175;line-height:1.8;pointer-events:none;overflow-wrap:anywhere}
.defect-pie-tooltip-name{display:flex;align-items:baseline;gap:6px;color:#24334a;font-weight:600;margin-bottom:3px}
.defect-pie-tooltip-name i{display:inline-block;width:8px;height:8px;border-radius:50%;flex-shrink:0}
.defect-pie-tooltip b{color:#24334a}
</style>
