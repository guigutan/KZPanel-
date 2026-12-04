/** 按缺陷名称生成配色，不依赖行号、排序或分页，也不循环使用少量预设色。 */
export function defectTagStyle(name: string) {
 let hueHash = 2166136261; let toneHash = 5381
 for (const character of name) {
  const code = character.codePointAt(0)!
  hueHash = Math.imul(hueHash ^ code, 16777619) >>> 0
  toneHash = (Math.imul(toneHash, 33) ^ code) >>> 0
 }
 const hue = (hueHash % 3600) / 10
 const saturation = 55 + toneHash % 21
 const backgroundLightness = 91 + (toneHash >>> 8) % 4
 const textLightness = 26 + (toneHash >>> 16) % 6
 return {
  color: `hsl(${hue} ${saturation}% ${textLightness}%)`,
  backgroundColor: `hsl(${hue} ${saturation}% ${backgroundLightness}%)`,
 }
}

export function defectCode(code: string | null) {
 return code === '000' ? '000000' : code
}

export function defectName(row: { Code: string | null; Description: string | null }) {
 const name = row.Description || (row.Code === '000' || row.Code === '000000' ? '可疑品未判定' : defectCode(row.Code)) || '可疑品未判定'
 return name === '待处理未判定' ? '可疑品未判定' : name
}

export function defectDistribution(rows: { Code: string | null; Description: string | null; DefectQTY: number }[]) {
 const grouped = new Map<string, number>()
 for (const row of rows) {
  if (row.DefectQTY <= 0) continue
  const name = defectName(row)
  grouped.set(name, (grouped.get(name) ?? 0) + row.DefectQTY)
 }
 const total = [...grouped.values()].reduce((sum, quantity) => sum + quantity, 0)
 let offset = 0
 return [...grouped].sort((a, b) => b[1] - a[1]).map(([name, count]) => {
  const ratio = total > 0 ? count / total * 100 : 0
  const segment = { name, count, ratio, offset, color: defectTagStyle(name).color }
  offset += ratio
  return segment
 })
}

/** 紧凑卡片展示前四类，其余合并；完整明细仍保留所有类别。 */
export function defectPreview(segments: ReturnType<typeof defectDistribution>) {
 const top = segments.slice(0, 4)
 const rest = segments.slice(4)
 if (!rest.length) return top
 return [...top, {name:'其他缺陷',count:rest.reduce((sum,row)=>sum+row.count,0),ratio:rest.reduce((sum,row)=>sum+row.ratio,0),offset:rest[0]!.offset,color:'#c4cfdf'}]
}
