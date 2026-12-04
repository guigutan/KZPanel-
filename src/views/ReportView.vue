<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { Refresh, Download, Setting } from '@element-plus/icons-vue'
import { useRoute, useRouter } from 'vue-router'
import { boards } from '../catalog'
import { useReport } from '../stores'
import { csvCell, completion, type DailySelection, type AndonSelection, type DefectSelection } from '../api'
import { dashboardRange, dashboardFilterSchema, dailyMetrics, dailyMetricTitles, type DailyMetric, type DashboardPeriod } from '@contracts/dashboard'
import DailyDetailDrawer from '../components/DailyDetailDrawer.vue'
import AndonEventTable from '../components/AndonEventTable.vue'
import type {AndonDetail} from '@contracts/dashboard'
import AndonDetailDrawer from '../components/AndonDetailDrawer.vue'
import DefectDetailDrawer from '../components/DefectDetailDrawer.vue'
import DefectPie from '../components/DefectPie.vue'
import { defectTagStyle, defectCode, defectName, defectDistribution, defectPreview } from '../defectColors'
const appVersion=__APP_VERSION__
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
const andonExportRows = ref<AndonDetail['Rows']>([])
const inlineAndonSelection=computed<AndonSelection|undefined>(()=>board.value?({...range.value,boardId:board.value.id,boardName:board.value.name,stateName:'全部类型',summaryCount:report.data.AndonManagementData?.TotalCount??0}):undefined)
const defectSelection = ref<DefectSelection>()
function openAndonDetails(typeName: string | undefined, stateName: string, summaryCount: number) {
 if (!board.value) return
 andonSelection.value = { ...range.value, boardId: board.value.id, boardName: board.value.name, typeName, stateName, summaryCount }
}
const dailyColumns = dailyMetrics.map(key => ({ key, label: dailyMetricTitles[key] }))
function openDailyDetails(date: string, metric: DailyMetric, summaryQty: number) {
 if (!board.value) return
 dailySelection.value = { ...range.value, boardId: board.value.id, boardName: board.value.name, date: date.slice(0, 10), metric, summaryQty }
}
watch([() => board.value?.id, period, customStart, customEnd], () => { dailySelection.value = undefined; andonSelection.value = undefined; defectSelection.value = undefined })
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
const andonColors: Record<number, string> = { 10: '#d59212', 20: '#367bf5', 30: '#8e68b2', 40: '#278360' }
const andonCategories = computed(() => {
 const rows = report.data.AndonManagementData?.TypeCounts ?? []
 const total = report.data.AndonManagementData?.TotalCount ?? 0
 return rows.map(row => ({ typeName: row.TypeName, name: row.TypeName, count: row.Count,
  ratio: total > 0 ? row.Count / total * 100 : 0, color: row.TypeName==='设备异常' ? '#7653b5' : ['#278360','#d59212','#cf4436','#367bf5'][rows.indexOf(row)%4] }))
})
const andonSegments = computed(() => {
 let offset=0
 return andonCategories.value.filter(row=>row.ratio>0).map(row=>{const segment={...row,offset};offset+=row.ratio;return segment})
})
const defects = computed(() => (report.data.SuspectProdData ?? []).map(row => ({ ...row, sourceCode:row.Code || '000', sourceDescription:row.Description || '待处理未判定', Code: defectCode(row.Code), Description: defectName(row) })))
function openDefectDetails(row: typeof defects.value[number]) {
 if(!board.value)return
 defectSelection.value={...range.value,boardId:board.value.id,boardName:board.value.name,code:row.sourceCode,description:row.sourceDescription,displayCode:row.Code,displayName:defectName(row),summaryQty:row.DefectQTY}
}
const qualityTotal = computed(() => defects.value.reduce((sum, row) => sum + Math.max(0, row.DefectQTY), 0))
const periodNgQty = computed(() => report.data.PlanAchievedData?.reduce((sum,row) => sum + row.NgQty,0))
const scrapRate = computed(() => periodNgQty.value !== undefined && periodOutput.value !== undefined ? completion(periodOutput.value,periodNgQty.value) ?? undefined : undefined)
const qualityCategories = computed(() => defectDistribution(defects.value))
const qualityPreview = computed(() => defectPreview(qualityCategories.value))
const qualityCenter = computed(() => {
 if (!report.data.SuspectProdData) return '—'
 return qualityTotal.value >= 10000 ? `${(qualityTotal.value / 10000).toFixed(1)}万` : format(qualityTotal.value)
})
const exportData = computed(() => detailTab.value === 'quality' ? {
 title: '质量缺陷分布明细', header: ['缺陷编码','缺陷名称','缺陷数量','占比(%)','累计占比(%)'],
 rows: defects.value.map(x => [x.Code, x.Description, x.DefectQTY, qualityTotal.value > 0 ? x.DefectQTY / qualityTotal.value * 100 : 0, x.DefectRate]),
} : detailTab.value === 'andon' ? {
 title: '安灯管理明细-当前页', header: ['状态','触发时间','安灯事件编码','安灯类型','产线编码','产线名称','持续时间(小时)'],
 rows: andonExportRows.value.map(x => [x.StateName,x.TriggerTime,x.Code,x.TypeName,x.ResourceCode,x.ResourceName,x.DurationHours]),
} : {
 title: '每日产量明细', header: ['排程开始日期','任务单数量','已报工数量','合格数量','不合格数量','返工数量','达成率(%)'],
 rows: days.value.map(x => [x.ThisDay.slice(0,10),x.PlanQty,x.ActualQty,x.OkQty,x.NgQty,x.ReworkQty,x.DayAchievedRate]),
})
function exportCsv() { const {header,rows,title} = exportData.value; const url = URL.createObjectURL(new Blob(['\ufeff'+[header,...rows].map(row => row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})); const link=document.createElement('a');link.href=url;link.download=`${board.value?.name || '制造报表'}-${title}.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000) }
</script>
<template>
<el-alert v-if="!board" title="看板不存在，请从菜单重新进入部门综合看板" type="warning" :closable="false" />
<template v-if="board">
<section class="filter-bar card"><div class="filter-scope"><span class="scope-icon"><el-icon><Setting /></el-icon></span><div class="department-select"><label for="department-board">部门综合看板</label><el-select id="department-board" v-model="selectedBoard" aria-label="选择部门" filterable><el-option v-for="item in boards" :key="item.id" :label="item.name" :value="item.id" /></el-select></div></div><div class="filter-actions"><span class="period-label">统计周期：</span><el-radio-group v-model="period" aria-label="日期范围"><el-radio-button v-for="item in periodOptions" :key="item.value" :value="item.value">{{ item.label }}</el-radio-button></el-radio-group><div v-if="period==='custom'" class="custom-date-range"><el-date-picker v-model="customStart" type="date" value-format="YYYY-MM-DD" format="YYYY/MM/DD" placeholder="开始日期" aria-label="自定义开始日期" /><span>至</span><el-date-picker v-model="customEnd" type="date" value-format="YYYY-MM-DD" format="YYYY/MM/DD" placeholder="结束日期" aria-label="自定义结束日期" /></div><span v-else class="muted report-date-range">{{ range.startDate }} 至 {{ range.endDate }}</span><span v-if="customError" class="date-filter-error" role="alert">{{ customError }}</span><el-checkbox v-model="auto">每分钟刷新</el-checkbox><el-button :icon="Refresh" :loading="report.busy" @click="refreshReport">刷新数据</el-button><el-button type="primary" :icon="Download" :disabled="!exportData.rows.length" @click="exportCsv">导出明细</el-button></div></section>
<el-alert v-for="(message,key) in report.errors" :key="key" :title="`${key}：${message}`" type="error" :closable="false" class="mb-3" />
<div class="kpi-grid"><section class="card kpi monthly-summary"><div class="summary-copy"><div class="output-stat-group"><div class="work-order-count planned-output"><span>计划总产量</span><b>{{ format(days.reduce((sum,row)=>sum+row.PlanQty,0)) }}</b></div><div class="work-order-count actual-output"><span>实际总产量</span><b>{{ format(periodOutput) }}</b></div></div><div class="order-stat-group"><div class="work-order-count"><span>工单总个数</span><b>{{ format(report.data.WorkOrderCountData?.WorkOrderCount) }}</b></div><div class="work-order-count"><span>已完成个数</span><b>{{ format(report.data.WorkOrderCountData?.CompletedWorkOrderCount) }}</b></div><div class="work-order-count"><span>未完成个数</span><b>{{ format(report.data.WorkOrderCountData?.UncompletedWorkOrderCount) }}</b></div></div></div><div class="monthly-progress"><el-progress type="circle" :width="120" :stroke-width="14" color="#2f6bff" :percentage="Math.max(0, Math.min(100, report.data.MonthAchievedRate?.MouthAchievedRate ?? 0))" :aria-label="'期间计划达成率 ' + pct(report.data.MonthAchievedRate?.MouthAchievedRate)"><template #default><div class="achievement-center"><b>{{ pct(report.data.MonthAchievedRate?.MouthAchievedRate) }}</b><span>达成率</span></div></template></el-progress></div></section><section class="card kpi scrap-summary"><div class="summary-copy"><div class="scrap-quantities"><div>实际总产量：<b>{{ format(periodOutput) }}</b></div><div>不合格总数：<b>{{ format(periodNgQty) }}</b></div></div><small class="kpi-rule-note scrap-rule-note">{{ periodOutput===0 ? '期间实际总产量为0，暂不计算' : '报废率=不合格总数 / 实际总产量' }}</small></div><div class="monthly-progress"><el-progress type="circle" :width="120" :stroke-width="14" color="#e87932" :percentage="Math.max(0,Math.min(100,scrapRate ?? 0))" :aria-label="'报废率 '+pct(scrapRate)"><template #default><div class="achievement-center"><b>{{ pct(scrapRate) }}</b><span>报废率</span></div></template></el-progress></div></section><section class="card kpi quality-summary quality-distribution"><div class="summary-copy"><div class="quality-distribution-heading"><p>质量缺陷分布</p><span>{{ qualityCategories.length }} 类缺陷</span></div><div class="quality-summary-legend"><div v-for="item in qualityPreview" :key="item.name" class="quality-summary-row"><i :style="{background:item.color}"></i><span class="quality-category-name" :title="item.name">{{ item.name }}</span><b>{{ format(item.count) }}</b><span class="quality-category-ratio">{{ item.ratio.toFixed(1) }}%</span></div><span v-if="!qualityPreview.length" class="muted">{{ report.data.SuspectProdData ? '暂无缺陷数据' : '等待缺陷数据' }}</span></div><small class="kpi-rule-note quality-rule-note">按缺陷判定时间，与左侧的产量数据无关</small></div><DefectPie :segments="qualityPreview" :center-value="qualityCenter" center-label="缺陷总量" :category-count="qualityCategories.length" :title="'缺陷总量：'+format(qualityTotal)" /></section><section class="card kpi andon-summary"><div class="summary-copy"><div class="andon-summary-heading"><p>安灯异常分类</p><span>单位：条</span></div><div class="andon-summary-legend"><div v-for="item in andonCategories" :key="item.name" class="andon-summary-row"><i :style="{background:item.color}"></i><span class="andon-category-name" :title="item.name">{{ item.name }}</span><button class="quantity-link" :aria-label="'安灯'+item.name+'详情'" @click="openAndonDetails(item.typeName,item.name,item.count)">{{ format(item.count) }}</button><span class="andon-category-ratio">{{ item.ratio.toFixed(1) }}%</span></div><span v-if="!andonCategories.length" class="muted">等待安灯数据</span></div><small class="kpi-rule-note andon-rule-note">按触发时间统计 · 包含所有状态</small></div><DefectPie kind="andon" :segments="andonSegments" :center-value="report.data.AndonManagementData?.TotalCount ?? '—'" center-label="异常总数" value-label="数量" :center-action="!!report.data.AndonManagementData" @center-click="openAndonDetails(undefined,'全部类型',report.data.AndonManagementData?.TotalCount ?? 0)" /></section></div>
<section class="card report-detail"><el-tabs v-model="detailTab" class="report-detail-tabs" aria-label="部门看板明细">
<el-tab-pane label="每日产量明细" name="production"><div class="daily-detail-summary production-detail-summary"><span>{{ board.name }}</span><span>排程开始时间：{{ range.startDate }} 至 {{ range.endDate }}</span><span>统计天数：{{ Math.round((Date.parse(range.endDate)-Date.parse(range.startDate))/86400000)+1 }} 天</span><span>实际总产量：{{ format(periodOutput) }}</span><span class="production-process-hint">--仅统计最后产出工序：成品包装/押出</span></div><el-table :data="days.slice((page-1)*10,page*10)" stripe style="width:100%"><el-table-column label="排程开始日期" min-width="140"><template #default="{row}">{{ row.ThisDay.slice(0,10) }}</template></el-table-column><el-table-column v-for="c in dailyColumns" :key="c.key" :prop="c.key" :label="c.label" min-width="130" align="right"><template #default="{row}"><button class="quantity-link" :aria-label="row.ThisDay.slice(0,10)+' '+c.label+'明细'" @click="openDailyDetails(row.ThisDay,c.key,row[c.key])">{{ format(row[c.key]) }}</button></template></el-table-column><el-table-column label="达成率" min-width="120" align="right"><template #default="{row}">{{ pct(row.DayAchievedRate) }}</template></el-table-column></el-table><el-pagination v-model:current-page="page" :total="days.length" :page-size="10" layout="total, prev, pager, next" class="pagination" /></el-tab-pane>
<el-tab-pane label="质量缺陷分布明细" name="quality"><div class="daily-detail-summary quality-detail-summary"><span>{{ board.name }}</span><span>缺陷明细创建时间：{{ range.startDate }} 至 {{ range.endDate }}</span><span>缺陷总类：{{ format(defects.length) }} 类</span><span>缺陷总量：{{ format(report.data.SuspectProdData?.reduce((sum,row)=>sum+row.DefectQTY,0)) }} 条</span></div><el-table :data="defects.slice((qualityPage-1)*10,qualityPage*10)" stripe style="width:100%"><el-table-column prop="Code" label="缺陷编码" min-width="120" /><el-table-column label="缺陷名称" min-width="180"><template #default="{row}"><span class="defect-tag" :style="defectTagStyle(defectName(row))">{{ defectName(row) }}</span></template></el-table-column><el-table-column label="缺陷数量" min-width="120" align="right"><template #default="{row}"><button class="quantity-link" :aria-label="defectName(row)+'缺陷数量明细'" @click="openDefectDetails(row)">{{ format(row.DefectQTY) }}</button></template></el-table-column><el-table-column label="占比" min-width="110" align="right"><template #default="{row}">{{ pct(qualityTotal > 0 ? row.DefectQTY / qualityTotal * 100 : 0) }}</template></el-table-column><el-table-column label="累计占比" min-width="110" align="right"><template #default="{row}">{{ pct(row.DefectRate) }}</template></el-table-column></el-table><el-pagination v-model:current-page="qualityPage" :total="defects.length" :page-size="10" layout="total, prev, pager, next" class="pagination" /></el-tab-pane>
<el-tab-pane label="安灯管理明细" name="andon"><AndonEventTable v-if="detailTab==='andon'" :selection="inlineAndonSelection" @loaded="andonExportRows=$event" /></el-tab-pane>
</el-tabs></section>
<DailyDetailDrawer :selection="dailySelection" @close="dailySelection=undefined" />
<AndonDetailDrawer :selection="andonSelection" @close="andonSelection=undefined" />
<DefectDetailDrawer :selection="defectSelection" @close="defectSelection=undefined" />
<footer class="report-footer"><span :title="appVersion">v{{ appVersion.slice(0,14) }}</span></footer>
</template>
</template>
