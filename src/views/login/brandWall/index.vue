<template>
    <aside class="brand-wall">
        <div class="brand-wall__brand">
            <span class="brand-wall__mark">
                <el-icon><Notebook /></el-icon>
            </span>
            <span class="brand-wall__name">
                {{ systemName }}
                <small>博客后台</small>
            </span>
        </div>

        <div class="brand-wall__body">
            <span class="brand-wall__eyebrow">
                <i></i>
                记录 · 分享 · 留存
            </span>
            <h1 class="brand-wall__title">
                写下的每一篇，<br />
                都在<em>这里</em>。
            </h1>
            <p class="brand-wall__desc">
                文章、分类、日记与友链一处打理，文件与备份也顺手照看。
            </p>

            <ul class="brand-wall__feats">
                <li v-for="item in feats" :key="item.title" class="brand-wall__feat">
                    <span class="brand-wall__feat-icon">
                        <el-icon><component :is="item.icon" /></el-icon>
                    </span>
                    <span class="brand-wall__feat-body">
                        <b>{{ item.title }}</b>
                        <span>{{ item.desc }}</span>
                    </span>
                </li>
            </ul>
        </div>

        <div class="brand-wall__foot">
            <span>© {{ year }} {{ systemName }}</span>
            <span>v{{ version }}</span>
        </div>
    </aside>
</template>

<script lang="ts" setup>
import { Notebook, CircleCheck, Key, OfficeBuilding } from '@element-plus/icons-vue'

/**
 * 系统名与版本号
 *
 * SYSTEM_NAME 由 .env.* 在【构建期】替换（vite.plugins/envReplace.ts）；
 * 开发态不替换时浏览器里没有 process，故必须先判断 process 是否存在，
 * 否则开发环境会直接抛 ReferenceError。
 */
const systemName = typeof process !== 'undefined'
    ? String(process.env.SYSTEM_NAME || 'MyBlog')
    : 'MyBlog'

const version = String(import.meta.env.VITE_APP_VERSION || '0.0.1')
const year = new Date().getFullYear()

/**
 * 三条能力点
 *
 * 只写博客后台真实负责的事（内容 / 文件 / 备份），文案面向写作者，不出现技术术语。
 */
const feats = [
    { title: '内容管理', desc: '文章、分类、日记与友链一处维护', icon: CircleCheck },
    { title: '文件管理', desc: '上传文件、随时查看空间用量', icon: Key },
    { title: '数据备份', desc: '一键备份，可下载可清理', icon: OfficeBuilding }
]
</script>

<style lang="less" scoped>
@import './brand-wall.less';
</style>
