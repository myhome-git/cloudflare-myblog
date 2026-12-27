<template>
    <div v-if="props.enabled" class="markdown-toolbar">
        <!-- 视图模式切换不是表单字段，关闭校验事件避免触发外层 c-form 的字段校验 -->
        <el-radio-group
            v-if="props.showModeSwitch"
            v-model="mode"
            size="small"
            :validate-event="false"
        >
            <el-radio-button value="edit">编辑</el-radio-button>
            <el-radio-button value="split">编辑+预览</el-radio-button>
            <el-radio-button value="preview">预览</el-radio-button>
        </el-radio-group>
        <div class="markdown-toolbar-actions">
            <el-button
                text
                size="small"
                :icon="List"
                :class="{ 'is-active': props.catalogOpen }"
                @click="emit('toggle-catalog')"
            >
                {{ props.catalogOpen ? '收起目录' : '目录' }}
            </el-button>
            <el-button
                text
                size="small"
                :icon="CopyDocument"
                @click="emit('copy')"
            >
                复制
            </el-button>
            <el-dropdown trigger="click" @command="(command: string) => emit('export', command)">
                <el-button text size="small" :icon="Download">
                    导出
                </el-button>
                <template #dropdown>
                    <el-dropdown-menu>
                        <el-dropdown-item command="md">
                            导出 Markdown（.md）
                        </el-dropdown-item>
                        <el-dropdown-item command="html">
                            导出 HTML（.html）
                        </el-dropdown-item>
                    </el-dropdown-menu>
                </template>
            </el-dropdown>
            <el-tooltip :content="props.focusMode ? '退出全屏（Esc）' : '全屏查看'" placement="top">
                <el-button
                    text
                    size="small"
                    :icon="FullScreen"
                    :class="{ 'is-active': props.focusMode }"
                    @click="emit('toggle-focus')"
                >
                    {{ props.focusMode ? '退出全屏' : '全屏' }}
                </el-button>
            </el-tooltip>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { FullScreen, List, CopyDocument, Download } from '@element-plus/icons-vue'

/**
 * Markdown 编辑工具条
 *
 * 独立组件：只负责按钮与事件，不关心编辑器实现。
 * enabled 为 false 时整条隐藏（只读/查看状态传 false）。
 */
const props = defineProps({
    /** 是否启用工具条；只读状态传 false 即可整条隐藏 */
    enabled: {
        type: Boolean,
        default: true
    },
    /** 当前视图模式：edit | split | preview */
    viewMode: {
        type: String,
        default: 'edit'
    },
    /** 是否显示视图模式切换（只读场景可关掉） */
    showModeSwitch: {
        type: Boolean,
        default: true
    },
    /** 目录是否展开 */
    catalogOpen: {
        type: Boolean,
        default: false
    },
    /** 是否处于全屏模式 */
    focusMode: {
        type: Boolean,
        default: false
    }
})

const emit = defineEmits<{
    (e: 'update:viewMode', value: string): void
    (e: 'toggle-catalog'): void
    (e: 'toggle-focus'): void
    (e: 'copy'): void
    (e: 'export', command: string): void
}>()

const mode = computed({
    get: () => props.viewMode,
    set: (value: string) => emit('update:viewMode', value)
})
</script>

<style scoped>
.markdown-toolbar {
    flex: none;
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    padding-bottom: 8px;
}

.markdown-toolbar-actions {
    display: flex;
    align-items: center;
    gap: 0;
    margin-left: auto;
}

/* 去掉 Element Plus 相邻按钮自带的 12px 外边距，按钮之间只留紧凑间距 */
.markdown-toolbar-actions :deep(.el-button + .el-button) {
    margin-left: 0;
}

.markdown-toolbar-actions :deep(.el-button) {
    padding: 4px 8px;
}

/* 目录/全屏激活时文字变主题蓝 */
.markdown-toolbar-actions :deep(.el-button.is-active) {
    --el-button-text-color: var(--el-color-primary, #409eff);
    color: var(--el-color-primary, #409eff);
}
</style>
