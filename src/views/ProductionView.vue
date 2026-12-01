<script setup lang="ts">
import { reactive, ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Refresh, Download } from '@element-plus/icons-vue'
import ChartPanel from '../components/ChartPanel.vue'
import { factories, metrics, metricTitles, columns, filterSchema, summarySchema, detailSchema } from '../production'
import type { Metric, ProductionFilter, Detail } from '../production'
import { csvCell } from '../api'
const filters=reactive({FactoryCode:'2830',WorkOrderNo:'',ProductCode:'',SpecificationModel:'',ProcessCode:''})
const dates=ref<[string,string]>()
const summary=ref<Record<Metric,number>>();const details=ref<Detail>();const metric=ref<Metric>('WorkOrderQty')
const totalCount=ref(0)
const activeTab=ref<'charts'|'details'>('charts')
const detailTabTitle=ref('明细查询')
const busy=ref(false);const detailBusy=ref(false);const error=ref('');const detailError=ref('');const page=ref(1);const pageSize=ref(20);const updated=ref('')
let applied:ProductionFilter;let revision=0;let detailRevision=0
const format=(v:unknown)=>typeof v==='number'?new Intl.NumberFormat('zh-CN',{maximumFractionDigits:6}).format(v):v==null?'—':String(v).replace('T',' ').replace(/\+08:00$/,'')
async function request(operation:string,extra:Record<string,string>={}){
 const q=new URLSearchParams({...applied,...extra} as Record<string,string>)
 const response=await fetch(`/public-production/${operation}?${q}`,{signal:AbortSignal.timeout(60000)})
 const body=await response.json() as {Result?:unknown;message?:string};if(!response.ok)throw new Error(body.message || '查询失败');return body.Result as {Summary?:unknown;Details?:unknown}
}
async function query(){
 const parsed=filterSchema.safeParse({...filters,...(dates.value?.[0]?{PlanBeginFrom:dates.value[0],PlanBeginTo:dates.value[1]}:{})})
 if(!parsed.success){ElMessage.warning(parsed.error.issues[0]?.message || '查询条件无效');return}
 applied=parsed.data;const version=++revision;++detailRevision;busy.value=true;summary.value=undefined;details.value=undefined;error.value='';detailError.value='';page.value=1;totalCount.value=0
 try{const result=await request('summary');if(version!==revision)return;summary.value=summarySchema.parse(result.Summary);updated.value=new Date().toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'});void loadDetails()}
 catch(e){if(version===revision)error.value=e instanceof Error?e.message:'查询失败'}finally{if(version===revision)busy.value=false}
}
async function loadDetails(){
 if(!summary.value)return
 const version=++detailRevision;detailBusy.value=true;detailError.value='';details.value=undefined
 try{const result=await request('details',{Metric:metric.value,PageNumber:String(page.value),PageSize:String(pageSize.value)});if(version===detailRevision){details.value=detailSchema.parse(result.Details);totalCount.value=details.value.TotalCount}}
 catch(e){if(version===detailRevision)detailError.value=e instanceof Error?e.message:'明细查询失败'}finally{if(version===detailRevision)detailBusy.value=false}
}
function selectMetric(m:Metric){detailTabTitle.value=metricTitles[m]+'明细';activeTab.value='details';metric.value=m;page.value=1;void loadDetails()}
const colors=['#4384ef','#20ae9c','#92a7d4','#f2b15c','#e48285','#9c83db']
function bars(keys:Metric[],horizontal=false){return {color:colors,tooltip:{trigger:'axis'},grid:{left:horizontal?110:60,right:25,top:20,bottom:horizontal?30:70},xAxis:horizontal?{type:'value'}:{type:'category',data:keys.map(k=>metricTitles[k].replace('总数量','')),axisLabel:{rotate:20}},yAxis:horizontal?{type:'category',data:keys.map(k=>metricTitles[k].replace('总数量',''))}:{type:'value'},series:[{type:'bar',barMaxWidth:36,data:keys.map((k,i)=>({value:summary.value?.[k]??0,itemStyle:{color:colors[i%colors.length],borderRadius:4}}))}]}}
const stage=computed(()=>bars(['ProcessQty','ScheduledQty','UnscheduledQty','DispatchedQty','PendingDispatchQty','ReportedQty','UnreportedQty']))
const quality=computed(()=>bars(['OkQty','NgQty','ReworkQty','SuspectQty'],true))
const dispatch=computed(()=>({color:['#4285f4','#f4b561'],tooltip:{trigger:'item'},legend:{bottom:0},series:[{type:'pie',radius:['45%','70%'],label:{formatter:'{b}: {c}'},data:[{name:'已派工',value:Math.max(0,summary.value?.DispatchedQty??0)},{name:'待派工',value:Math.max(0,summary.value?.PendingDispatchQty??0)}]}]}))
const schedule=computed(()=>bars(['ScheduledQty','UnscheduledQty'],true))
function exportPage(){if(!details.value)return;const cols=columns[metric.value];const rows=[cols.map(c=>c[1]),...details.value.Rows.map(row=>cols.map(c=>row[c[0]!]))];const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`${applied.FactoryCode}-${metricTitles[metric.value]}-第${page.value}页.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
onMounted(query)
</script>
<template>
<div class="page-heading"><div><div class="eyebrow">PRODUCTION REPORT</div><h1>生产报表 · 汇总与明细</h1><p>未关闭工单 · 排程点与派工点工序 · 点击数量查看明细</p></div><el-tag round>公开报表</el-tag></div>
<section class="card production-filter"><el-form label-position="top" @submit.prevent="query"><div class="production-fields"><el-form-item label="工厂"><el-select v-model="filters.FactoryCode"><el-option v-for="f in factories" :key="f.code" :value="f.code" :label="`${f.code} · ${f.name}`" /></el-select></el-form-item><el-form-item v-for="f in [{key:'WorkOrderNo',label:'工单号'},{key:'ProductCode',label:'产品编码'},{key:'SpecificationModel',label:'型号'},{key:'ProcessCode',label:'工序编码'}] as const" :key="f.key" :label="f.label"><el-input v-model="filters[f.key]" clearable maxlength="100" placeholder="精确匹配" /></el-form-item><el-form-item label="计划开始时间"><el-date-picker v-model="dates" type="datetimerange" value-format="YYYY-MM-DDTHH:mm:ssZ" start-placeholder="开始时间" end-placeholder="结束时间" /></el-form-item></div><div class="filter-actions"><el-button type="primary" native-type="submit" :loading="busy" :icon="Refresh">查询报表</el-button><span class="muted">{{ updated ? '最近查询：'+updated : '查询当前条件的全部结果' }}</span></div></el-form></section>
<el-alert v-if="error" :title="error" type="error" :closable="false" class="mt-4" />
<div v-loading="busy" class="production-metrics"><button v-for="(m,i) in metrics" :key="m" :class="['card metric-card',{selected:metric===m}]" :disabled="!summary" @click="selectMetric(m)"><span>{{ metricTitles[m] }}</span><strong :style="{color:colors[Math.floor(i/2)%colors.length]}">{{ summary ? format(summary[m]) : '—' }}</strong><small>查看明细 →</small></button></div>
<div class="section-tabs" role="tablist" aria-label="生产报表内容">
<button id="production-charts-tab" role="tab" :aria-selected="activeTab==='charts'" aria-controls="production-charts-panel" :class="{selected:activeTab==='charts'}" @click="activeTab='charts'">图表分析</button>
<button id="production-details-tab" role="tab" :aria-selected="activeTab==='details'" aria-controls="production-details-panel" :class="{selected:activeTab==='details'}" @click="activeTab='details'">{{ detailTabTitle }}</button>
</div>
<section v-if="activeTab==='charts'" id="production-charts-panel" role="tabpanel" aria-labelledby="production-charts-tab">
<template v-if="summary"><div class="chart-grid"><section class="card"><div class="card-heading"><div><h2>生产阶段数量对比</h2><p>各指标口径不同，不代表同一批产品逐级流转</p></div></div><ChartPanel :option="stage" /></section><section class="card"><div class="card-heading"><div><h2>派工任务数量分布</h2><p>已派工 / 待派工 · 按任务状态划分</p></div></div><ChartPanel v-if="summary.DispatchedQty>0||summary.PendingDispatchQty>0" :option="dispatch" /><el-empty v-else description="暂无正数任务数量" /></section></div><div class="chart-grid"><section class="card"><div class="card-heading"><div><h2>质量数量对比</h2><p>合格、不合格、返工与可疑品，分别按原报表累计</p></div></div><ChartPanel :option="quality" /></section><section class="card"><div class="card-heading"><div><h2>排程数量对比</h2><p>未排程按工单工序差额计算</p></div></div><ChartPanel :option="schedule" /></section></div></template>
<el-empty v-if="!summary" :description="busy ? '正在加载图表数据…' : '查询成功后显示图表'" />
</section>
<section v-else id="production-details-panel" role="tabpanel" aria-labelledby="production-details-tab" class="card"><div class="card-heading"><div><h2>{{ metricTitles[metric] }} · 明细</h2><p>服务端分页 · 按汇总查询条件展开</p></div><el-button :icon="Download" :disabled="!details?.Rows.length" @click="exportPage">导出当前页</el-button></div><el-alert v-if="detailError" :title="detailError" type="error" :closable="false" /><el-table v-loading="detailBusy" :data="details?.Rows ?? []" stripe style="width:100%"><el-table-column v-for="c in columns[metric]" :key="c[0]" :prop="c[0]" :label="c[1]" :min-width="c[2]==='date'?175:140" :align="c[2]==='number'?'right':'left'"><template #default="{row}"><span :class="{ 'quantity-cell': c[2]==='number' }">{{ format(row[c[0]!]) }}</span></template></el-table-column></el-table><el-pagination v-model:current-page="page" v-model:page-size="pageSize" :page-sizes="[20,50,100]" :total="totalCount" :disabled="detailBusy" layout="total, prev, pager, next, sizes" class="pagination" @current-change="loadDetails" @size-change="page=1;loadDetails()" /><p class="muted mt-3">未报工汇总保留原报表差额；明细只显示正数，两者可能存在口径差异。每页任务数量为所属任务总数，不应跨多次报工行重复相加。</p></section>

</template>
