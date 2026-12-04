<script setup lang="ts">
import {ref,onMounted,onBeforeUnmount} from 'vue'
const latest=ref('');let timer:ReturnType<typeof setInterval>|undefined;let controller:AbortController|undefined;let busy=false
async function check(){
 if(!import.meta.env.PROD||document.visibilityState!=='visible'||busy)return
 busy=true;controller=new AbortController()
 try{const response=await fetch(`/version.json?t=${Date.now()}`,{cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10000)])});if(!response.ok)return;const data:unknown=await response.json();if(data&&typeof data==='object'&&'version' in data&&typeof data.version==='string')latest.value=data.version===__APP_VERSION__?'':data.version}catch{}finally{busy=false}
}
function refresh(){window.location.reload()}
onMounted(()=>{void check();timer=setInterval(()=>void check(),60000);window.addEventListener('focus',check);document.addEventListener('visibilitychange',check)})
onBeforeUnmount(()=>{clearInterval(timer);controller?.abort();window.removeEventListener('focus',check);document.removeEventListener('visibilitychange',check)})
</script>
<template><div v-if="latest" class="version-update-notice" role="status"><span>发现新版本，刷新后可使用最新页面。</span><el-button size="small" type="primary" @click="refresh">刷新更新</el-button></div></template>
<style scoped>.version-update-notice{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border:1px solid #bed8ff;background:#edf5ff;color:#245eaa;border-radius:6px;margin-bottom:12px;font-size:13px}</style>
