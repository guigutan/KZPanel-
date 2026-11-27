import { createRouter, createWebHistory } from 'vue-router'
export const router=createRouter({history:createWebHistory(),routes:[
{path:'/',redirect:'/reports/442'}, {path:'/reports/heyuan',redirect:'/reports/442'},
{path:'/production/summary',component:()=>import('./views/ProductionView.vue')},
{path:'/reports/:boardId',component:()=>import('./views/ReportView.vue')},
{path:'/:pathMatch(.*)*',component:()=>import('./views/NotFound.vue')}]})
