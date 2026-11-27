<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { DataAnalysis, Grid, Download, Document, Menu, ArrowRight } from '@element-plus/icons-vue'
import { boards } from './catalog'
const open = ref(false)
const route = useRoute()
const currentBoard = computed(() => boards.find(board => String(board.id) === String(route.params.boardId)))
</script>
<template>
<header class="topbar"><button class="mobile-menu" aria-label="打开导航" @click="open = !open"><el-icon><Menu /></el-icon></button><a class="brand" href="/"><span class="brand-symbol">K</span><span>KZ <b>Panel</b><small>凯中制造运营平台</small></span></a><span class="top-caption">SMOM 数字化工作台</span><div class="user"><span class="online-dot"></span><span>公开报表</span></div></header>
<div v-if="open" class="scrim" @click="open = false"></div>
<aside :class="['sidebar', { open }]"><div class="nav-caption">工作空间</div><div class="workspace"><span>HY</span><div>制造运营中心<small>Manufacturing Operations</small></div></div><div class="nav-caption mt-6">平台服务</div>
<details class="nav-group" open>
  <summary class="nav-item"><el-icon><Grid /></el-icon>生产看板<el-icon class="nav-arrow"><ArrowRight /></el-icon></summary>
  <details class="nav-subgroup" open>
    <summary class="nav-item"><el-icon><DataAnalysis /></el-icon>部门综合看板<el-icon class="nav-arrow"><ArrowRight /></el-icon></summary>
    <nav aria-label="部门综合看板">
      <router-link v-for="board in boards" :key="board.id" :to="`/reports/${board.id}`" class="nav-item board-link" active-class="active" @click="open = false">{{ board.name }}</router-link>
    </nav>
  </details>
</details>
<details class="nav-group" open><summary class="nav-item"><el-icon><DataAnalysis /></el-icon>生产报表<el-icon class="nav-arrow"><ArrowRight /></el-icon></summary><router-link to="/production/summary" class="nav-item board-link" active-class="active" @click="open = false">生产报表-汇总与明细</router-link></details>
<div class="nav-item disabled"><el-icon><Download /></el-icon>软件下载 <small>待接入</small></div><div class="nav-item disabled"><el-icon><Document /></el-icon>文档中心 <small>待接入</small></div><div class="sidebar-foot"><span class="online-dot"></span>SMOM 现有接口接入<br><small>KZ PANEL · 制造运营</small></div></aside>
<main><div v-if="route.path.startsWith('/production')" class="breadcrumb">平台服务 <span>/</span> 生产报表 <span>/</span><b>汇总与明细</b></div><div v-else class="breadcrumb">平台服务 <span>/</span> 生产看板 <span>/</span> 部门综合看板 <template v-if="currentBoard"><span>/</span><b>{{ currentBoard.name }}</b></template></div><router-view /></main>
</template>
