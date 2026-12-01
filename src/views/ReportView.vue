<script setup lang="ts">
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { Refresh, Download, TrendCharts, Setting } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useRoute, useRouter } from 'vue-router'
import { boards } from '../catalog'
import { useReport } from '../stores'
import { csvCell } from '../api'
import ChartPanel from '../components/ChartPanel.vue'
const report=useReport();const route=useRoute();const router=useRouter()
const board=computed(()=>boards.find(x=>String(x.id)===String(route.params.boardId)))
const selectedBoard = computed({
 get: () => board.value?.id,
 set: (id: number | undefined) => { if (boards.some(item => item.id === id)) void router.push(`/reports/${id}`) }
})
const auto=ref(false);const page=ref(1);const tab=ref('overview')
watch(()=>board.value?.id,id=>{ page.value=1;if(id)void report.refresh(id);else report.reset() },{immediate:true})
const timer=setInterval(()=>{if(auto.value && board.value && document.visibilityState==='visible')void report.refresh(board.value.id)},60000)
onBeforeUnmount(()=>clearInterval(timer))
const days = computed(() => report.data.PlanAchievedData ?? [])
const latest = computed(() => days.value.at(-1))
const format = (value?: number) => value === undefined ? '—' : new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(value)
const pct = (value?: number) => value === undefined ? '—' : `${value.toFixed(2)}%`
const planOption = computed(() => ({ color: ['#c6d8fa', '#367bf5', '#17a795'], tooltip: { trigger: 'axis' }, legend: { bottom: 0 }, grid: { left: 60, right: 45, top: 25, bottom: 60 }, xAxis: { type: 'category', data: days.value.map(x => x.ThisDay.slice(5,10)) }, yAxis: [{ type: 'value', axisLabel: { formatter: (x: number) => x >= 10000 ? `${x/10000}万` : x } }, { type: 'value', axisLabel: { formatter: '{value}%' } }], series: [{ name: '计划产量', type: 'bar', data: days.value.map(x=>x.PlanQty), barMaxWidth: 22, itemStyle: { borderRadius: [3,3,0,0] } }, { name: '实际产量', type: 'bar', data: days.value.map(x=>x.ActualQty), barMaxWidth: 22, itemStyle: { borderRadius: [3,3,0,0] } }, { name: '达成率', type: 'line', yAxisIndex: 1, data: days.value.map(x=>x.DayAchievedRate), smooth: true }] }))
const statusNames: Record<string,string> = { Unscheduled: '未排产', Scheduling: '生产中', Abnormal: '异常' }
const machines = computed(() => report.data.LineMachineStatusData ?? [])
const machineOption = computed(() => ({ color: ['#d8e1ef','#3d83f6','#f5ac58'], tooltip: { trigger: 'item' }, legend: { bottom: 0 }, series: [{ type: 'pie', radius: ['50%','72%'], center: ['50%','43%'], label: { show: false }, data: machines.value.map(x => ({ name: statusNames[x.StatusName] ?? x.StatusName, value: x.StatusQty })) }] }))
const andonColors = ['#278360', '#d59212', '#c34435', '#5178bf', '#8e68b2']
const andonCategories = computed(() => {
 const rows = report.data.AndonTypeReportData?.CountOfType ?? []
 const total = rows.reduce((sum, row) => sum + Math.max(0, row.TotalCount), 0)
 return rows.map((row, index) => ({ name: row.AndonType, count: row.TotalCount,
  ratio: total > 0 ? Math.max(0, row.TotalCount) / total * 100 : 0,
  color: andonColors[index % andonColors.length] }))
})
const andonRing = computed(() => {
 let offset = 0
 const segments = andonCategories.value.filter(row => row.ratio > 0).map(row => {
  const start = offset; offset += row.ratio
  return `${row.color} ${start}% ${offset}%`
 })
 return segments.length ? `conic-gradient(${segments.join(',')})` : '#e5e7eb'
})
const defects = computed(() => report.data.SuspectProdData ?? [])
const qualityColors = ['#3f78ee', '#38a5b6', '#a082d5', '#e6aa49', '#c2ccdc']
const qualityTotal = computed(() => defects.value.reduce((sum, row) => sum + Math.max(0, row.DefectQTY), 0))
const qualityCategories = computed(() => {
 const sorted = defects.value.filter(row => row.DefectQTY > 0).slice().sort((a, b) => b.DefectQTY - a.DefectQTY)
 const top = sorted.slice(0, 4).map(row => ({ name: row.Description || row.Code || '未分类缺陷', count: row.DefectQTY }))
 const other = sorted.slice(4).reduce((sum, row) => sum + row.DefectQTY, 0)
 if (other > 0) top.push({ name: '其他缺陷', count: other })
 return top.map((row, index) => ({ ...row, color: qualityColors[index], ratio: qualityTotal.value > 0 ? row.count / qualityTotal.value * 100 : 0 }))
})
const qualityRing = computed(() => {
 let offset = 0
 const segments = qualityCategories.value.map(row => { const start = offset; offset += row.ratio; return `${row.color} ${start}% ${offset}%` })
 return segments.length ? `conic-gradient(${segments.join(',')})` : '#e5e7eb'
})
const qualityTotalLabel = computed(() => !report.data.SuspectProdData ? '—' : qualityTotal.value >= 10000 ? `${format(qualityTotal.value / 10000)}万` : format(qualityTotal.value))
function exportCsv() { const header = ['日期','计划产量','实际产量','合格数量','不合格数量','返工数量','达成率(%)']; const rows = days.value.map(x => [x.ThisDay.slice(0,10),x.PlanQty,x.ActualQty,x.OkQty,x.NgQty,x.ReworkQty,x.DayAchievedRate]); const url = URL.createObjectURL(new Blob(['\ufeff'+[header,...rows].map(row => row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})); const link=document.createElement('a');link.href=url;link.download=`${board.value?.name || '制造报表'}-产量明细.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000) }
</script>
<template>
<el-alert v-if="!board" title="看板不存在，请从菜单重新进入部门综合看板" type="warning" :closable="false" />
<template v-if="board">
<section class="filter-bar card"><div class="filter-scope"><span class="scope-icon"><el-icon><Setting /></el-icon></span><div class="department-select"><label for="department-board">部门综合看板</label><el-select id="department-board" v-model="selectedBoard" aria-label="选择部门" filterable><el-option v-for="item in boards" :key="item.id" :label="item.name" :value="item.id" /></el-select><small>工厂 {{ board.factories.join(' / ') || '按部门匹配组织代码' }} · 现有接口口径</small></div></div><div class="filter-actions"><el-checkbox v-model="auto">每分钟刷新</el-checkbox><el-button :icon="Refresh" :loading="report.busy" @click="report.refresh(board.id)">刷新数据</el-button><el-button type="primary" :icon="Download" :disabled="!days.length" @click="exportCsv">导出明细</el-button></div></section>
<div class="data-note"><span class="online-dot"></span>现有 SMOM 接口数据 <span class="update">最近请求：{{ report.updated || '加载中…' }}</span></div>
<el-alert v-for="(message,key) in report.errors" :key="key" :title="`${key}：${message}`" type="error" :closable="false" class="mb-3" />
<div class="kpi-grid"><section class="card kpi monthly-summary"><div class="summary-copy"><p>月度计划达成率</p><strong>{{ pct(report.data.MonthAchievedRate?.MouthAchievedRate) }}</strong><small>当前月 · 沿用原看板口径</small></div><div class="monthly-progress"><el-progress type="circle" :width="82" :stroke-width="8" color="#2f6bff" :percentage="Math.max(0, Math.min(100, report.data.MonthAchievedRate?.MouthAchievedRate ?? 0))" :format="() => pct(report.data.MonthAchievedRate?.MouthAchievedRate)" :aria-label="'月度计划达成率 ' + pct(report.data.MonthAchievedRate?.MouthAchievedRate)" /></div></section><section class="card kpi quality-summary"><div class="summary-copy"><div class="andon-summary-heading"><p>质量缺陷分布</p><span>{{ defects.length }} 类缺陷</span></div><div class="quality-summary-legend"><div v-for="item in qualityCategories" :key="item.name" class="quality-summary-row"><i :style="{background:item.color}"></i><span class="quality-category-name" :title="item.name">{{ item.name }}</span><b>{{ format(item.count) }}</b><span class="quality-category-ratio">{{ item.ratio.toFixed(1) }}%</span></div><span v-if="!qualityCategories.length" class="muted">{{ report.data.SuspectProdData ? '暂无缺陷数据' : '等待缺陷数据' }}</span></div><small>主要缺陷及其他 · 占比按缺陷数量合计计算</small></div><div class="quality-ring" :style="{background:qualityRing}" role="img" :aria-label="'缺陷总量：'+format(report.data.SuspectProdData ? qualityTotal : undefined)"><div class="andon-ring-center"><b :title="format(report.data.SuspectProdData ? qualityTotal : undefined)">{{ qualityTotalLabel }}</b><span>缺陷总量</span></div></div></section><section class="card kpi andon-summary"><div class="summary-copy"><div class="andon-summary-heading"><p>安灯异常分类</p><span>单位：项</span></div><div class="andon-summary-legend"><div v-for="item in andonCategories" :key="item.name" class="andon-summary-row"><i :style="{background:item.color}"></i><span class="andon-category-name" :title="item.name">{{ item.name }}</span><b>{{ format(item.count) }}</b><span class="andon-category-ratio">{{ item.ratio.toFixed(1) }}%</span></div><span v-if="!andonCategories.length" class="muted">暂无分类数据</span></div><small>占比按分类数量合计计算</small></div><div class="andon-ring" :style="{ background: andonRing }" role="img" :aria-label="'安灯异常总数：' + format(report.data.AndonTypeReportData?.AllTotalCount)"><div class="andon-ring-center"><b>{{ format(report.data.AndonTypeReportData?.AllTotalCount) }}</b><span>异常总数</span></div></div></section></div>
<div class="section-tabs"><button :class="{selected:tab==='overview'}" @click="tab='overview'">运营总览</button><button :class="{selected:tab==='detail'}" @click="tab='detail'">产量明细 <span>{{ days.length }}</span></button></div>
<template v-if="tab==='overview'"><div class="chart-grid"><section class="card"><div class="card-heading"><div><h2>生产计划与实际达成</h2><p>最近七日 · 计划、产出与达成率</p></div><el-tag type="success" effect="light">{{ latest?.ThisDay.slice(0,10) || '暂无数据' }}</el-tag></div><ChartPanel v-if="days.length" :option="planOption" /><el-empty v-else description="暂无产量数据" /></section><section class="card"><div class="card-heading"><div><h2>设备运行状态</h2><p>生产资源状态分布</p></div></div><ChartPanel v-if="machines.length" :option="machineOption" /><el-empty v-else description="暂无设备数据" /><div class="machine-legend"><div v-for="m in machines" :key="m.StatusName"><b>{{ format(m.StatusQty) }}</b><small>{{ statusNames[m.StatusName] || m.StatusName }}</small></div></div></section></div>
<div class="chart-grid"><section class="card"><div class="card-heading"><div><h2>质量缺陷分布</h2><p>按接口返回顺序展示 · 数量与累计占比</p></div><span class="muted">{{ defects.length }} 类</span></div><div v-if="defects.length" class="defect-list"><div v-for="(d,i) in defects.slice(0,6)" :key="i" class="defect-row"><span class="rank">{{ i+1 }}</span><div class="defect-name"><b>{{ d.Description || d.Code || '未分类缺陷' }}</b><el-progress :percentage="Math.max(0,Math.min(100,defects[0]?.DefectQTY ? d.DefectQTY/defects[0].DefectQTY*100 : 0))" :show-text="false" :stroke-width="6" /></div><div class="defect-value">{{ format(d.DefectQTY) }}<small>累计 {{ pct(d.DefectRate) }}</small></div></div></div><el-empty v-else description="暂无缺陷数据" /></section><section class="card"><div class="card-heading"><div><h2>安灯异常分类</h2><p>异常事件数量分布</p></div></div><div class="andon-list"><div v-for="a in report.data.AndonTypeReportData?.CountOfType" :key="a.AndonType"><span class="andon-dot"></span><b>{{ a.AndonType }}</b><strong>{{ format(a.TotalCount) }}<small>项</small></strong></div></div><el-empty v-if="!report.data.AndonTypeReportData?.CountOfType.length" description="暂无安灯数据" /></section></div></template>
<section v-else class="card"><div class="card-heading"><div><h2>每日产量明细</h2><p>数据来自 PlanAchievedData，不改变原始计算口径。</p></div></div><el-table :data="days.slice((page-1)*10,page*10)" stripe style="width:100%"><el-table-column label="日期" min-width="120"><template #default="{row}">{{ row.ThisDay.slice(0,10) }}</template></el-table-column><el-table-column v-for="c in [{key:'PlanQty',label:'计划产量'},{key:'ActualQty',label:'实际产量'},{key:'OkQty',label:'合格数量'},{key:'NgQty',label:'不合格数量'},{key:'ReworkQty',label:'返工数量'}]" :key="c.key" :prop="c.key" :label="c.label" min-width="130" align="right"><template #default="{row}">{{ format(row[c.key]) }}</template></el-table-column><el-table-column label="达成率" min-width="120" align="right"><template #default="{row}">{{ pct(row.DayAchievedRate) }}</template></el-table-column></el-table><el-pagination v-model:current-page="page" :total="days.length" :page-size="10" layout="total, prev, pager, next" class="pagination" /></section>
<footer>数据范围：{{ board.name }} · {{ board.factories.join(' / ') || '部门匹配' }} <span>KZ PANEL · 制造运营</span></footer>
</template>
</template>
