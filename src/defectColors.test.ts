import { defectPreview } from './defectColors'
import { describe, it, expect } from 'vitest'
import { defectTagStyle, defectDistribution, defectCode, defectName } from './defectColors'

describe('缺陷标签配色', () => {
 it('前端将兜底编码和名称改为000000、可疑品未判定，其他缺陷保持原值', () => {
  expect(defectCode('000')).toBe('000000')
  expect(defectCode('000000')).toBe('000000')
  expect(defectCode('WG013A')).toBe('WG013A')
  expect(defectName({Code:'000',Description:'待处理未判定'})).toBe('可疑品未判定')
  expect(defectName({Code:'000',Description:null})).toBe('可疑品未判定')
  expect(defectName({Code:'WG013A',Description:'外观不良'})).toBe('外观不良')
  const [segment] = defectDistribution([{Code:'000',Description:'待处理未判定',DefectQTY:12}])
  expect(segment?.name).toBe('可疑品未判定')
  expect(segment?.count).toBe(12)
  expect(segment?.color).toBe(defectTagStyle('可疑品未判定').color)
 })
 it('40种名称的文字及背景各自不同，排序或分页不改变配色', () => {
  const names = Array.from({length: 40}, (_, i) => `外观不良（缺陷分类${i + 1}）`)
  const styles = names.map(defectTagStyle)
  expect(new Set(styles.map(s => s.color)).size).toBe(40)
  expect(new Set(styles.map(s => s.backgroundColor)).size).toBe(40)
  expect(defectTagStyle(names[35]!)).toEqual(styles[35])
  expect([...names].reverse().map(defectTagStyle).reverse()).toEqual(styles)
 })
 it('全部40种缺陷均独立分段，颜色与明细标签文字一致', () => {
  const rows = Array.from({length:40}, (_,i) => ({Code:'D'+i,Description:`缺陷${i}`,DefectQTY:i+1}))
  const segments = defectDistribution(rows)
  expect(segments).toHaveLength(40)
  expect(segments.reduce((sum,s) => sum+s.count,0)).toBe(820)
  expect(segments.reduce((sum,s) => sum+s.ratio,0)).toBeCloseTo(100)
  for (const s of segments) expect(s.color).toBe(defectTagStyle(s.name).color)
 })
 it('按名称合并同名编码，不把其余名称合并成其他缺陷', () => {
  const segments = defectDistribution([{Code:'A',Description:'划伤',DefectQTY:5},{Code:'B',Description:'划伤',DefectQTY:10},{Code:'C',Description:'开裂',DefectQTY:5}])
  expect(segments.map(s=>[s.name,s.count,s.ratio,s.offset])).toEqual([['划伤',15,75,0],['开裂',5,25,75]])
  expect(defectDistribution([])).toEqual([])
 })
})

it('卡片前四类加其他保持总量及占比，不修改完整分类',()=>{
 const segments=defectDistribution(Array.from({length:40},(_,i)=>({Code:String(i),Description:'缺陷'+i,DefectQTY:i+1})))
 const preview=defectPreview(segments)
 expect(preview).toHaveLength(5)
 expect(preview[4]!.name).toBe('其他缺陷')
 expect(preview.reduce((s,r)=>s+r.count,0)).toBe(820)
 expect(preview.reduce((s,r)=>s+r.ratio,0)).toBeCloseTo(100)
 expect(preview[4]!.offset+preview[4]!.ratio).toBeCloseTo(100)
 expect(segments).toHaveLength(40)
 expect(defectPreview(segments.slice(0,4))).toHaveLength(4)
 expect(defectPreview([])).toEqual([])
})
