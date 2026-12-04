<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { defectDistribution } from '../defectColors'

const props = defineProps<{ segments: ReturnType<typeof defectDistribution>; kind?: 'defect'|'andon'; centerValue?: string|number; centerLabel?: string; valueLabel?: string; centerAction?: boolean; categoryCount?: number }>()
const emit=defineEmits<{'center-click':[]}>()
const active = ref<number>()
const tooltip = ref<HTMLDivElement>()
const position = ref({ left: 0, top: 0 })
const current = computed(() => active.value === undefined ? undefined : props.segments[active.value])
const format = (value: number) => new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(value)
function point(percent: number, radius: number) {
 const angle = percent / 100 * Math.PI * 2 - Math.PI / 2
 return `${50 + radius * Math.cos(angle)},${50 + radius * Math.sin(angle)}`
}
const slices = computed(() => props.segments.map(item => ({
 ...item,
 path: item.ratio >= 100 ? 'M50,0 A50,50 0 1,1 50,100 A50,50 0 1,1 50,0 Z M50,12 A38,38 0 1,1 50,88 A38,38 0 1,1 50,12 Z'
  : `M${point(item.offset,50)} A50,50 0 ${item.ratio > 50 ? 1 : 0},1 ${point(item.offset + item.ratio,50)} L${point(item.offset + item.ratio,38)} A38,38 0 ${item.ratio > 50 ? 1 : 0},0 ${point(item.offset,38)} Z`,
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
<div class="distribution-ring" :class="kind==='andon'?'andon-chart':'quality-pie'" role="img" :aria-label="kind==='andon'?'安灯状态分布圆环图':`质量缺陷分布圆环图，共${categoryCount ?? segments.length}类缺陷`" @pointerleave="active=undefined">
 <svg viewBox="0 0 100 100">
  <circle v-if="!slices.length" cx="50" cy="50" r="44" fill="none" stroke="#e5e7eb" stroke-width="12" />
  <path v-for="(item,index) in slices" :key="item.name" :data-defect-name="kind==='andon'?undefined:item.name" :data-state-name="kind==='andon'?item.name:undefined" :d="item.path" fill-rule="evenodd" :fill="item.color" stroke="white" stroke-width="0.35" tabindex="0" :aria-label="`${item.name}：${format(item.count)}，占比${item.ratio.toFixed(2)}%`" :class="{ emphasized: active===index }" @pointerenter="show(index,$event)" @pointermove="show(index,$event)" @pointerdown="show(index,$event)" @focus="show(index,$event)" @blur="active=undefined" />
 </svg>
 <div class="quality-center" :aria-hidden="centerAction?undefined:true"><b><button v-if="centerAction" class="ring-center-action" :aria-label="(centerLabel || '缺陷类别')+'详情'" @pointerenter="active=undefined" @click="emit('center-click')">{{ centerValue ?? segments.length }}</button><template v-else>{{ centerValue ?? segments.length }}</template></b><span>{{ centerLabel || '缺陷类别' }}</span></div>
</div>
<Teleport to="body">
 <div v-if="current" ref="tooltip" class="defect-pie-tooltip" role="tooltip" :style="{left:position.left+'px',top:position.top+'px'}">
  <div class="defect-pie-tooltip-name"><i :style="{backgroundColor:current.color}"></i>{{ current.name }}</div>
  <div>{{ valueLabel || '缺陷数量' }}：<b>{{ format(current.count) }}</b></div>
  <div>占比：<b>{{ current.ratio.toFixed(2) }}%</b></div>
 </div>
</Teleport>
</template>

<style scoped>
.distribution-ring{position:relative;width:var(--summary-ring-size,clamp(96px,8.25vw,120px));aspect-ratio:1;flex-shrink:0}
.quality-center{position:absolute;inset:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;pointer-events:none}.quality-center b{font-size:18px;color:#24334a}.quality-center span{font-size:11px;color:#7d8da3}
.ring-center-action{pointer-events:auto;border:0;padding:0;background:none;color:var(--el-color-primary);font:inherit;cursor:pointer;text-decoration:underline dotted;text-underline-offset:3px}
svg{display:block;width:100%;height:100%;overflow:visible}
path{cursor:pointer;transition:filter .12s}
path.emphasized{filter:brightness(1.2);stroke-width:1}
path:focus-visible{outline:none;stroke:#24334a;stroke-width:1.5}
.defect-pie-tooltip{position:fixed;z-index:3000;max-width:min(300px,calc(100vw - 16px));padding:10px 12px;border:1px solid #e0e6ee;border-radius:5px;background:white;box-shadow:0 4px 16px #172b4d26;font-size:12px;color:#526175;line-height:1.8;pointer-events:none;overflow-wrap:anywhere}
.defect-pie-tooltip-name{display:flex;align-items:baseline;gap:6px;color:#24334a;font-weight:600;margin-bottom:3px}
.defect-pie-tooltip-name i{display:inline-block;width:8px;height:8px;border-radius:50%;flex-shrink:0}
.defect-pie-tooltip b{color:#24334a}
</style>
