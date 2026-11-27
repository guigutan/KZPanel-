import { describe,it,expect } from 'vitest'
import { filterSchema,metrics,columns,summarySchema,detailSchema } from './production'
describe('生产报表查询契约',()=>{
 it('12个指标都有独立明细列',()=>{expect(metrics).toHaveLength(12);for(const m of metrics)expect(columns[m].length).toBeGreaterThan(0)})
 it('默认工厂2830支持无额外条件',()=>expect(filterSchema.parse({FactoryCode:'2830'}).WorkOrderNo).toBe(''))
 it('拒绝未开放工厂与任意字段',()=>{expect(filterSchema.safeParse({FactoryCode:'9999'}).success).toBe(false);expect(filterSchema.safeParse({FactoryCode:'2830',SQL:'x'}).success).toBe(false)})
 it('拒绝反向时间范围',()=>expect(filterSchema.safeParse({FactoryCode:'2830',PlanBeginFrom:'2026-11-28T00:00:00+08:00',PlanBeginTo:'2026-11-27T00:00:00+08:00'}).success).toBe(false))
 it('保留负数汇总与明细总数',()=>{const values=Object.fromEntries(metrics.map(m=>[m,-1]));expect(summarySchema.parse(values).UnreportedQty).toBe(-1);expect(detailSchema.parse({TotalCount:25,Rows:[]}).TotalCount).toBe(25)})
})
