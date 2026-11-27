import { describe, it, expect } from 'vitest'
import { completion, csvCell, daySchema, schemas } from './api'
describe('报表数据边界', () => {
 it('零计划不计算无穷大达成率', () => expect(completion(0, 10)).toBeNull())
 it('达成率保留超过100%的事实', () => expect(completion(100,120)).toBe(120))
 it('CSV转义引号及公式', () => { expect(csvCell('=1+1')).toBe('"\'=1+1"'); expect(csvCell('a"b')).toBe('"a""b"') })
 it('拒绝数量字符串污染', () => expect(daySchema.safeParse({ ThisDay:'2026-11-27',PlanQty:'100' }).success).toBe(false))
 it('接受空数据', () => expect(schemas.PlanAchievedData.parse([])).toEqual([]))
})
