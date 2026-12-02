<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { Refresh, Download, Setting } from '@element-plus/icons-vue'
import { useRoute, useRouter } from 'vue-router'
import { boards } from '../catalog'
import { useReport } from '../stores'
import { csvCell, type DailySelection, type AndonSelection } from '../api'
import { dashboardRange, dashboardFilterSchema, dailyMetrics, dailyMetricTitles, type DailyMetric, type DashboardPeriod } from '@contracts/dashboard'
import DailyDetailDrawer from '../components/DailyDetailDrawer.vue'
import AndonDetailDrawer from '../components/AndonDetailDrawer.vue'
import DefectPie from '../components/DefectPie.vue'
import { defectTagStyle, defectCode, defectName, defectDistribution } from '../defectColors'
const report=useReport();const route=useRoute();const router=useRouter()
const board=computed(()=>boards.find(x=>String(x.id)===String(route.params.boardId)))
const selectedBoard = computed({
 get: () => board.value?.id,
 set: (id: number | undefined) => { if (boards.some(item => item.id === id)) void router.push(`/reports/${id}`) }
})
const auto=ref(false);const page=ref(1)
const detailTab = ref('production')
const qualityPage = ref(1)
watch(detailTab, () => { page.value = 1 })
const period = ref<DashboardPeriod | 'custom'>('last7')
const range = ref(dashboardRange('last7'))
const customStart = ref<string | null>(range.value.startDate)
const customEnd = ref<string | null>(range.value.endDate)
const dailySelection = ref<DailySelection>()
const andonSelection = ref<AndonSelection>()
function openAndonDetails(state: number | undefined, stateName: string, summaryCount: number) {
 if (!board.value) return
 andonSelection.value = { ...range.value, boardId: board.value.id, boardName: board.value.name, state, stateName, summaryCount }
}
const dailyColumns = dailyMetrics.map(key => ({ key, label: dailyMetricTitles[key] }))
function openDailyDetails(date: string, metric: DailyMetric, summaryQty: number) {
 if (!board.value) return
 dailySelection.value = { ...range.value, boardId: board.value.id, boardName: board.value.name, date: date.slice(0, 10), metric, summaryQty }
}
watch([() => board.value?.id, period, customStart, customEnd], () => { dailySelection.value = undefined; andonSelection.value = undefined })
const customFilter = computed(() => dashboardFilterSchema.safeParse({ startDate: customStart.value, endDate: customEnd.value }))
const customError = computed(() => period.value !== 'custom' || customFilter.value.success ? '' : !customStart.value || !customEnd.value ? '请选择开始和结束日期' : customFilter.value.error.issues[0]?.message)
const periodOptions = [{ label: '今日', value: 'today' }, { label: '本周', value: 'week' }, { label: '近7日', value: 'last7' }, { label: '本月', value: 'month' }, { label: '近一月', value: 'last30' }, { label: '自定义', value: 'custom' }]
async function refreshReport() {
 if (!board.value) return
 if (period.value === 'custom') {
  if (!customFilter.value.success) { report.reset(); return }
  range.value = customFilter.value.data
 } else range.value = dashboardRange(period.value)
 await report.refresh(board.value.id, range.value)
}
watch([() => board.value?.id, period, () => period.value === 'custom' ? customStart.value : '', () => period.value === 'custom' ? customEnd.value : ''], () => { page.value=1; qualityPage.value=1; if(board.value) void refreshReport(); else report.reset() }, {immediate:true})
const timer=setInterval(()=>{if(auto.value && document.visibilityState==='visible')void refreshReport()},60000)
onBeforeUnmount(()=>clearInterval(timer))
const days = computed(() => report.data.PlanAchievedData ?? [])
const periodOutput = computed(() => report.data.PlanAchievedData?.reduce((sum, row) => sum + row.ActualQty, 0))
const format = (value?: number) => value === undefined ? '—' : new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(value)
const pct = (value?: number) => value === undefined ? '—' : `${value.toFixed(2)}%`
const andonColors: Record<number, string> = { 10: '#d59212', 20: '#367bf5', 30: '#8e68b2', 40: '#278360', 50: '#8793a5' }
const andonCategories = computed(() => {
 const rows = report.data.AndonManagementData?.StatusCounts ?? []
 const total = report.data.AndonManagementData?.TotalCount ?? 0
 return rows.map(row => ({ state: row.State, name: row.StateName, count: row.Count,
  ratio: total > 0 ? row.Count / total * 100 : 0, color: andonColors[row.State] }))
})
const andonRing = computed(() => {
 let offset = 0
 const segments = andonCategories.value.filter(row => row.ratio > 0).map(row => {
  const start = offset; offset += row.ratio
  return `${row.color} ${start}% ${offset}%`
 })
 return segments.length ? `conic-gradient(${segments.join(',')})` : '#e5e7eb'
})
const defects = computed(() => (report.data.SuspectProdData ?? []).map(row => ({ ...row, Code: defectCode(row.Code), Description: defectName(row) })))
const qualityTotal = computed(() => defects.value.reduce((sum, row) => sum + Math.max(0, row.DefectQTY), 0))
const qualityCategories = computed(() => defectDistribution(defects.value))
const exportData = computed(() => detailTab.value === 'quality' ? {
 title: '质量缺陷分布明细', header: ['缺陷编码','缺陷名称','缺陷数量','占比(%)','累计占比(%)'],
 rows: defects.value.map(x => [x.Code, x.Description, x.DefectQTY, qualityTotal.value > 0 ? x.DefectQTY / qualityTotal.value * 100 : 0, x.DefectRate]),
} : detailTab.value === 'andon' ? {
 title: '安灯管理明细', header: ['安灯状态','数量','占比(%)'],
 rows: andonCategories.value.map(x => [x.name,x.count,x.ratio]),
} : {
 title: '每日产量明细', header: ['日期','计划产量','实际产量','合格数量','不合格数量','返工数量','达成率(%)'],
 rows: days.value.map(x => [x.ThisDay.slice(0,10),x.PlanQty,x.ActualQty,x.OkQty,x.NgQty,x.ReworkQty,x.DayAchievedRate]),
})
function exportCsv() { const {header,rows,title} = exportData.value; const url = URL.createObjectURL(new Blob(['\ufeff'+[header,...rows].map(row => row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})); const link=document.createElement('a');link.href=url;link.download=`${board.value?.name || '制造报表'}-${title}.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000) }
</script>
<template>
<el-alert v-if="!board" title="看板不存在，请从菜单重新进入部门综合看板" type="warning" :closable="false" />
<template v-if="board">
<section class="filter-bar card"><div class="filter-scope"><span class="scope-icon"><el-icon><Setting /></el-icon></span><div class="department-select"><label for="department-board">部门综合看板</label><el-select id="department-board" v-model="selectedBoard" aria-label="选择部门" filterable><el-option v-for="item in boards" :key="item.id" :label="item.name" :value="item.id" /></el-select><small>工厂 {{ board.factories.join(' / ') || '按部门匹配组织代码' }} · 现有接口口径</small></div></div><div class="filter-actions"><span class="period-label">统计周期：</span><el-radio-group v-model="period" aria-label="日期范围"><el-radio-button v-for="item in periodOptions" :key="item.value" :value="item.value">{{ item.label }}</el-radio-button></el-radio-group><div v-if="period==='custom'" class="custom-date-range"><el-date-picker v-model="customStart" type="date" value-format="YYYY-MM-DD" format="YYYY/MM/DD" placeholder="开始日期" aria-label="自定义开始日期" /><span>至</span><el-date-picker v-model="customEnd" type="date" value-format="YYYY-MM-DD" format="YYYY/MM/DD" placeholder="结束日期" aria-label="自定义结束日期" /></div><span v-else class="muted report-date-range">{{ range.startDate }} 至 {{ range.endDate }}</span><span v-if="customError" class="date-filter-error" role="alert">{{ customError }}</span><el-checkbox v-model="auto">每分钟刷新</el-checkbox><el-button :icon="Refresh" :loading="report.busy" @click="refreshReport">刷新数据</el-button><el-button type="primary" :icon="Download" :disabled="!exportData.rows.length" @click="exportCsv">导出明细</el-button></div></section>
<el-alert v-for="(message,key) in report.errors" :key="key" :title="`${key}：${message}`" type="error" :closable="false" class="mb-3" />
<div class="kpi-grid"><section class="card kpi monthly-summary"><div class="summary-copy"><p>期间总产量</p><strong>{{ format(periodOutput) }}</strong><small>所选日期范围 · 实际产量合计</small></div><div class="monthly-progress"><el-progress type="circle" :width="120" :stroke-width="8" color="#2f6bff" :percentage="Math.max(0, Math.min(100, report.data.MonthAchievedRate?.MouthAchievedRate ?? 0))" :aria-label="'期间计划达成率 ' + pct(report.data.MonthAchievedRate?.MouthAchievedRate)"><template #default><div class="achievement-center"><b>{{ pct(report.data.MonthAchievedRate?.MouthAchievedRate) }}</b><span>达成率</span></div></template></el-progress></div></section><section class="card kpi quality-summary"><div class="summary-copy"><p>期间缺陷总数量</p><strong>{{ format(report.data.SuspectProdData ? qualityTotal : undefined) }}</strong><small>所选日期范围 · 缺陷数量合计</small></div><DefectPie :segments="qualityCategories" /></section><section class="card kpi andon-summary"><div class="summary-copy"><div class="andon-summary-heading"><p>安灯管理</p><span>单位：条</span></div><div class="andon-summary-legend"><div v-for="item in andonCategories" :key="item.name" class="andon-summary-row"><i :style="{background:item.color}"></i><span class="andon-category-name" :title="item.name">{{ item.name }}</span><button class="quantity-link" :aria-label="'安灯'+item.name+'详情'" @click="openAndonDetails(item.state,item.name,item.count)">{{ format(item.count) }}</button></div><span v-if="!andonCategories.length" class="muted">等待安灯数据</span></div><small>按创建时间统计 · 五种状态合计</small></div><div class="andon-ring" :style="{ background: andonRing }" role="img" :aria-label="'安灯总数：' + format(report.data.AndonManagementData?.TotalCount)"><div class="andon-ring-center"><b><button class="quantity-link" aria-label="安灯总数详情" :disabled="!report.data.AndonManagementData" @click="openAndonDetails(undefined,'全部状态',report.data.AndonManagementData?.TotalCount ?? 0)">{{ format(report.data.AndonManagementData?.TotalCount) }}</button></b><span>安灯总数</span></div></div></section></div>
<section class="card report-detail"><el-tabs v-model="detailTab" class="report-detail-tabs" aria-label="部门看板明细">
<el-tab-pane label="每日产量明细" name="production"><div class="card-heading"><p>所选日期范围内的每日计划与实际产量。</p></div><el-table :data="days.slice((page-1)*10,page*10)" stripe style="width:100%"><el-table-column label="日期" min-width="120"><template #default="{row}">{{ row.ThisDay.slice(0,10) }}</template></el-table-column><el-table-column v-for="c in dailyColumns" :key="c.key" :prop="c.key" :label="c.label" min-width="130" align="right"><template #default="{row}"><button class="quantity-link" :aria-label="row.ThisDay.slice(0,10)+' '+c.label+'明细'" @click="openDailyDetails(row.ThisDay,c.key,row[c.key])">{{ format(row[c.key]) }}</button></template></el-table-column><el-table-column label="达成率" min-width="120" align="right"><template #default="{row}">{{ pct(row.DayAchievedRate) }}</template></el-table-column></el-table><el-pagination v-model:current-page="page" :total="days.length" :page-size="10" layout="total, prev, pager, next" class="pagination" /></el-tab-pane>
<el-tab-pane label="质量缺陷分布明细" name="quality"><div class="card-heading"><p>所选日期范围内的全部缺陷分类、数量及占比。</p></div><el-table :data="defects.slice((qualityPage-1)*10,qualityPage*10)" stripe style="width:100%"><el-table-column prop="Code" label="缺陷编码" min-width="120" /><el-table-column label="缺陷名称" min-width="180"><template #default="{row}"><span class="defect-tag" :style="defectTagStyle(defectName(row))">{{ defectName(row) }}</span></template></el-table-column><el-table-column label="缺陷数量" min-width="120" align="right"><template #default="{row}">{{ format(row.DefectQTY) }}</template></el-table-column><el-table-column label="占比" min-width="110" align="right"><template #default="{row}">{{ pct(qualityTotal > 0 ? row.DefectQTY / qualityTotal * 100 : 0) }}</template></el-table-column><el-table-column label="累计占比" min-width="110" align="right"><template #default="{row}">{{ pct(row.DefectRate) }}</template></el-table-column></el-table><el-pagination v-model:current-page="qualityPage" :total="defects.length" :page-size="10" layout="total, prev, pager, next" class="pagination" /></el-tab-pane>
<el-tab-pane label="安灯管理明细" name="andon"><div class="card-heading"><p>统计所选日期范围内创建的安灯，按当前状态分类。单位：条。</p><span class="andon-total">五种状态合计：<b>{{ format(report.data.AndonManagementData?.TotalCount) }}</b></span></div><el-table :data="andonCategories" stripe style="width:100%"><el-table-column label="安灯状态" min-width="160"><template #default="{row}"><span class="andon-state-tag" :style="{color:row.color,backgroundColor:row.color+'18'}">{{ row.name }}</span></template></el-table-column><el-table-column label="数量" min-width="130" align="right"><template #default="{row}"><button class="quantity-link" :aria-label="'安灯'+row.name+'详情'" @click="openAndonDetails(row.state,row.name,row.count)">{{ format(row.count) }}</button></template></el-table-column><el-table-column label="占比" min-width="130" align="right"><template #default="{row}">{{ pct(row.ratio) }}</template></el-table-column></el-table></el-tab-pane>
</el-tabs></section>
<DailyDetailDrawer :selection="dailySelection" @close="dailySelection=undefined" />
<AndonDetailDrawer :selection="andonSelection" @close="andonSelection=undefined" />
<footer class="report-footer"><span>KZ PANEL · 制造运营</span></footer>
</template>
</template>
