import {defectTagStyle} from './defectColors'
const states:Record<number,{color:string;backgroundColor:string}>={
 10:{color:'#996300',backgroundColor:'#fff3d6'},
 20:{color:'#175dba',backgroundColor:'#e4efff'},
 30:{color:'#8044ac',backgroundColor:'#f1e5fb'},
 40:{color:'#147855',backgroundColor:'#dff5ec'},
 50:{color:'#647084',backgroundColor:'#edf0f5'},
}
const types:Record<string,{color:string;backgroundColor:string}>={
 '设备异常':{color:'#7653b5',backgroundColor:'#f0e9fb'},
 '品质异常':{color:'#996300',backgroundColor:'#fff3d6'},
 '模具异常':{color:'#b93636',backgroundColor:'#fde8e8'},
 '物料短缺':{color:'#175dba',backgroundColor:'#e4efff'},
}
export const andonStateStyle=(state:number)=>states[state]??states[50]!
export const andonTypeStyle=(name:string|null)=>types[name??'']??defectTagStyle(name||'未分类')
