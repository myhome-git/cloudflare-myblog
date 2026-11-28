<template>
    <div class="system-config-container">
        <a-alert
            class="config-alert"
            message="cloudflare 额度"
            type="info"
            show-icon
        />

        <a-card :bordered="true" class="config-card">
            <a-list item-layout="horizontal" :data-source="dataSource" size="small">
                <template #renderItem="{ item }">
                    <a-list-item>
                        <a-list-item-meta>
                            <template #title>
                                {{ item.title }}
                            </template>
                            <template #description>
                                {{ item.remarks }}
                            </template>
                        </a-list-item-meta>
                    </a-list-item>
                </template>
                <template #emptyText>
                    <a-empty :image="false" description="暂无可展示的额度项" />
                </template>
            </a-list>
        </a-card>
    </div>
</template>

<script lang="ts" setup>
import { ref } from 'vue'

/**
 * 系统配置
 *
 * 沿用改造前的页面语义：展示 Cloudflare 额度说明与额度明细。
 * blog-api 目前没有额度查询接口，数据源保持为空列表（与改造前一致），
 * 后续接入接口时只需替换 loadData 即可。
 *
 * 说明：本页在菜单中 display:false，只能通过地址直接访问。
 */
interface DataItem {
    title: string;
    remarks: string;
    content?: {
        read: number;
        put: number;
        delete: number;
    };
    contentUsed?: {
        read: number;
        put: number;
        delete: number;
    };
}

const dataSource = ref<DataItem[]>([])

// 预留的数据装载位：接口就绪后在此发起请求
// async function loadData() {}
</script>

<style scoped>
.system-config-container {
    height: 100%;
    padding: 16px;
    overflow-y: auto;
    background: var(--app-bg, #f5f5f5);
}

.config-alert {
    border-radius: 0;
    border: 0;
    margin-bottom: 12px;
}

.config-alert :deep(.ant-alert-message) {
    font-size: 16px;
    font-weight: 500;
}

.config-card {
    border-radius: 0;
}
</style>