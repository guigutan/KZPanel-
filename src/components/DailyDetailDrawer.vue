<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'
import { dailyMetricTitles, type DailyDetail } from '@contracts/dashboard'
import { readDailyDetails, type DailySelection } from '../api'

const props = defineProps<{ selection?: DailySelection }>()
const emit = defineEmits<{ close: [] }>()
const page = ref(1); const pageSize = ref(20)
const totalCount = ref(0)
const data = ref<DailyDetail>(); const busy = ref(false); const error = ref('')
let revision = 0; let controller: AbortController | undefined
const format = (value: number) => new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 6 }).format(value)
async function load() {
 const version = ++revision
 controller?.abort(); controller = undefined
 data.value = undefined; error.value = ''; busy.value = false
 const selected = props.selection
 if (!selected) return
 controller = new AbortController(); busy.value = true
 try {
  const result = await readDailyDetails(selected.boardId, {
   startDate: selected.startDate, endDate: selected.endDate, date: selected.date, metric: selected.metric,
   page: page.value, pageSize: pageSize.value,
  }, controller.signal)
  if (version === revision) { data.value = result; totalCount.value = result.TotalCount }
 } catch (e) { if (version === revision) error.value = e instanceof Error ? e.message : '明细查询失败' }
 finally { if (version === revision) busy.value = false }
}
watch(() => props.selection, () => { page.value = 1; pageSize.value = 20; totalCount.value = 0; void load() }, { immediate: true })
onBeforeUnmount(() => { revision++; controller?.abort() })
</script>

<template>
<el-drawer :model-value="!!selection" :title="selection ? `${selection.date} · ${dailyMetricTitles[selection.metric]}明细` : '数量明细'" size="min(1100px, 96vw)" class="daily-detail-drawer" @close="emit('close')">
 <template v-if="selection">
  <div class="daily-detail-summary"><span>{{ selection.boardName }}</span><span>汇总数量：<b>{{ format(selection.summaryQty) }}</b></span><span>明细合计：<b>{{ data ? format(data.TotalQty) : '—' }}</b></span><span>{{ data ? `${data.TotalCount} 条记录` : '' }}</span></div>
  <p class="daily-detail-note">{{ selection.metric === 'PlanQty' ? '按计划开始日期查询派工任务。' : '按报工日期查询报工记录。' }}</p>
  <el-alert v-if="error" :title="error" type="error" :closable="false" />
  <el-button v-if="error" @click="load">重新查询</el-button>
  <el-table v-loading="busy" :data="data?.Rows ?? []" stripe empty-text="暂无对应记录" style="width:100%">
   <el-table-column prop="FactoryCode" label="工厂" width="80" />
   <el-table-column prop="WorkOrderNo" label="工单号" min-width="150" />
   <el-table-column prop="TaskNo" label="派工任务号" min-width="170" />
   <el-table-column prop="ProductCode" label="产品编码" min-width="150" />
   <el-table-column prop="OldItemCode" label="原物料编码" min-width="150" />
   <el-table-column prop="ProcessCode" label="工序" min-width="110" />
   <el-table-column prop="ResourceName" label="生产资源" min-width="140" />
   <el-table-column prop="Time" :label="selection.metric === 'PlanQty' ? '计划开始时间' : '报工时间'" min-width="170" />
   <el-table-column v-if="selection.metric !== 'PlanQty'" prop="ReporterName" label="报工人" min-width="100" />
   <el-table-column prop="Qty" :label="dailyMetricTitles[selection.metric]" fixed="right" min-width="120" align="right"><template #default="{row}">{{ format(row.Qty) }}</template></el-table-column>
  </el-table>
  <el-pagination v-model:current-page="page" v-model:page-size="pageSize" :page-sizes="[20,50,100]" :total="totalCount" :disabled="busy || !!error" layout="total, prev, pager, next, sizes" class="pagination" @current-change="load" @size-change="page=1;load()" />
 </template>
</el-drawer>
</template>
