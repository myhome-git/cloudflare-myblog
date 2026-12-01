<template>
    <div class="mine app-unit app-shadow">
        <div class="mine__header">
            <div class="mine__title">我的已购</div>
            <template v-if="reader">
                <span class="mine__email">{{ reader.email }}</span>
                <a-button size="small" @click="handleLogout">退出登录</a-button>
            </template>
        </div>

        <div v-if="!checked" class="mine__tip">加载中…</div>

        <template v-else-if="!reader">
            <div class="mine__tip">登录后可查看已购文章；同一邮箱在任何设备登录都能看到。</div>
            <a-button type="primary" @click="loginOpen = true">邮箱验证码登录</a-button>
        </template>

        <div v-else-if="articles.length < 1" class="mine__tip">
            还没有已购文章。付费文章解锁后会出现在这里。
        </div>

        <template v-else>
            <a
                v-for="item in articles"
                :key="item.id"
                class="mine__item"
                :href="`/app/blog?id=${item.scope_id}`"
                target="_blank"
                rel="noopener noreferrer"
            >
                <div class="mine__item-title">{{ item.title || `文章 #${item.scope_id}` }}</div>
                <div class="mine__item-meta">
                    {{ formatDate(item.create_time) }}
                    <span v-if="item.price"> · ¥{{ ((Number(item.price) || 0) / 100).toFixed(2) }}</span>
                </div>
            </a>
        </template>

        <ReaderLoginModal v-model:open="loginOpen" @success="load" />
    </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { message } from 'ant-design-vue'
import { getCurrentDate } from '@/utils/utils'
import { getReaderMe, readerLogout } from '../api/reader'
import ReaderLoginModal from './components/ReaderLoginModal.vue'

const reader = ref(null)
const articles = ref([])
const loginOpen = ref(false)
const checked = ref(false)

function formatDate(timestamp) {
    return timestamp ? getCurrentDate(Number(timestamp)) : ''
}

async function load() {
    try {
        const res = await getReaderMe({ _isShowMessage: false })
        reader.value = res?.result?.reader || null
        articles.value = res?.result?.articles || []
    } catch {
        reader.value = null
        articles.value = []
    } finally {
        checked.value = true
    }
}

async function handleLogout() {
    try {
        await readerLogout()
        reader.value = null
        articles.value = []
        message.success('已退出登录')
    } catch {
        // 错误提示由 readerRequest 统一弹出
    }
}

onMounted(load)
</script>

<style scoped>
.mine {
    padding: 20px 24px;
    min-height: 320px;
}

.mine__header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
}

.mine__title {
    font-size: 20px;
    font-weight: bold;
    color: #666;
}

.mine__email {
    color: #999;
    font-size: 13px;
}

.mine__tip {
    color: #999;
    font-size: 14px;
    line-height: 1.8;
    margin-bottom: 14px;
}

.mine__item {
    display: block;
    padding: 12px 4px;
    border-bottom: 1px solid #eee;
    color: inherit;
    text-decoration: none;
}

.mine__item:hover {
    background-color: #fff;
    color: #ff5722;
}

.mine__item-title {
    font-size: 15px;
    color: #666;
    word-break: break-word;
}

.mine__item:hover .mine__item-title {
    color: #ff5722;
}

.mine__item-meta {
    margin-top: 4px;
    font-size: 12px;
    color: #999;
}

@media (max-width: 767px) {
    .mine {
        padding: 14px 16px;
    }

    .mine__title {
        font-size: 17px;
    }
}
</style>