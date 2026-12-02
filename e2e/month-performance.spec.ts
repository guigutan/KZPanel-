import {test,expect} from '@playwright/test'

test('线上本月查询实际加载计时',async({page})=>{
 const measurements:unknown[]=[]
 for(const board of [442,459]){
  for(const run of ['first','repeat']){
   const requests:{method:string;milliseconds:number}[]=[]
   const collect=(request:import('@playwright/test').Request)=>{
    if(request.url().includes('/public-reports/'))requests.push({method:new URL(request.url()).pathname.split('/').at(-1)!,milliseconds:request.timing().responseEnd})
   }
   page.on('requestfinished',collect)
   await page.goto(`http://172.17.12.224:5173/reports/${board}`)
   await expect(page.getByRole('button',{name:'刷新数据'})).not.toHaveClass(/is-loading/,{timeout:60000})
   requests.length=0
   const start=Date.now()
   await page.locator('.el-radio-button').filter({hasText:'本月'}).click()
   await expect(page.getByRole('radio',{name:'本月',exact:true})).toBeChecked()
   await expect(page.getByRole('button',{name:'刷新数据'})).not.toHaveClass(/is-loading/,{timeout:60000})
   await expect(page.locator('.el-alert--error')).toHaveCount(0)
   measurements.push({board,run,pageSeconds:(Date.now()-start)/1000,requests})
   page.off('requestfinished',collect)
  }
 }
 console.log('MONTH_PERFORMANCE '+JSON.stringify(measurements))
 await test.info().attach('month-performance.json',{body:JSON.stringify(measurements,null,2),contentType:'application/json'})
})
