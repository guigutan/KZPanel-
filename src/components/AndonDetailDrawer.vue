<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'
import { type AndonDetail } from '@contracts/dashboard'
import { readAndonDetails, type AndonSelection } from '../api'

const props = defineProps<{ selection?: AndonSelection }>()
const emit = defineEmits<{ close: [] }>()
const page = ref(1); const pageSize = ref(20)
const totalCount = ref(0)
const data = ref<AndonDetail>(); const busy = ref(false); const error = ref('')
let revision = 0; let controller: AbortController | undefined
async function load() {
 const version = ++revision
 controller?.abort(); controller = undefined
 data.value = undefined; error.value = ''; busy.value = false
 const selected = props.selection
 if (!selected) return
 controller = new AbortController(); busy.value = true
 try {
  const result = await readAndonDetails(selected.boardId, {
   startDate: selected.startDate, endDate: selected.endDate, state: selected.state,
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
<el-drawer :model-value="!!selection" :title="selection ? `安灯管理明细 · ${selection.stateName}` : '安灯管理明细'" size="min(1100px, 96vw)" class="daily-detail-drawer andon-detail-drawer" @close="emit('close')">
 <template v-if="selection">
  <div class="daily-detail-summary"><span>{{ selection.boardName }}</span><span>创建时间：{{ selection.startDate }} 至 {{ selection.endDate }}</span><span>汇总：{{ selection.summaryCount }} 条</span><span>明细：{{ totalCount }} 条</span></div>
  <el-alert v-if="error" :title="error" type="error" :closable="false" />
  <el-button v-if="error" @click="load">重新查询</el-button>
  <el-table v-loading="busy" :data="data?.Rows ?? []" stripe empty-text="暂无对应记录" style="width:100%">
   <el-table-column prop="FactoryCode" label="工厂" width="80" />
   <el-table-column prop="Code" label="安灯单号" min-width="180" />
   <el-table-column prop="StateName" label="状态" min-width="100" />
   <el-table-column prop="TypeName" label="安灯类型" min-width="130" />
   <el-table-column prop="CreatedTime" label="创建时间" min-width="170" />
   <el-table-column prop="TriggerTime" label="触发时间" min-width="170" />
   <el-table-column prop="ResourceName" label="产线" min-width="150" />
   <el-table-column prop="Department" label="负责部门" min-width="130" />
   <el-table-column prop="ProblemDesc" label="问题描述" min-width="260" />
  </el-table>
  <el-pagination v-model:current-page="page" v-model:page-size="pageSize" :page-sizes="[20,50,100]" :total="totalCount" :disabled="busy || !!error" layout="total, prev, pager, next, sizes" class="pagination" @current-change="load" @size-change="page=1;load()" />
 </template>
</el-drawer>
</template>
