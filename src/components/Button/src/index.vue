<template>
    <el-button
        v-if="toObject(defaultOptions.visible)"
        :class="{ 'c-button--compact': compact }"
        :type="buttonType"
        :size="defaultOptions.size"
        :plain="!!defaultOptions.ghost"
        :dashed="isDashed"
        :text="isText"
        :link="isLink"
        :title="defaultOptions.title"
        :loading="defaultOptions.loading"
        :disabled="toObject(defaultOptions.disabled)"
        @click="handleClick"
    >
        <el-icon v-if="buttonIcon">
            <component :is="buttonIcon" />
        </el-icon>
        <template v-if="props.title">
            <span>{{ props.title }}</span>
        </template>
        <template v-else>
            <slot></slot>
        </template>
    </el-button>
</template>

<script lang="ts" setup>
import { computed, unref } from 'vue'
import { ElMessage } from 'element-plus'
import {
    Plus,
    Edit,
    View,
    Delete,
    Close,
    FullScreen,
    Upload,
    Download,
    Search,
    RefreshLeft,
    Setting,
    Refresh,
    Check
} from '@element-plus/icons-vue'
import { getType, toObject } from '@/utils/utils'

// 接收父层数据
const props = defineProps({
    title: {
        type: String,
        default: ''
    },
    code: {
        type: String
    },
    options: {
        type: [Object, Function],
        default: () => {}
    },
    onClick: {
        type: Function,
        default: () => {}
    },
    // 紧凑型按钮：更小的内边距与字高，用于工具栏/树面板等空间有限区域
    compact: {
        type: Boolean,
        default: false
    }
})

const defaultConf = {
    status: null,
    title: null,
    type: 'primary',
    size: 'default',
    ghost: true,
    danger: false,
    visible: true,
    disabled: false,
    loading: false,
    icon: undefined,
}
const defaultOptions = computed(() => {
    const newValue = Object.assign({}, defaultConf, props.options)
    if(props.code == 'remove'){
        newValue.danger = true
    }
    return newValue
})

/**
 * antd 的按钮语义 → el-button 语义
 *
 * antd：type(primary/dashed/text/link) + ghost + danger + status
 * el  ：type(default/primary/success/warning/info/danger) + plain + dashed + text + link
 * ghost → plain：项目里业务页的按钮几乎都靠 ghost 表达「描边、无底色」。
 */
const normalizeType = computed(() => {
    const ops = unref(defaultOptions)
    if (ops.danger || ops.status === 'error') { return 'danger' }
    if (ops.status === 'warning') { return 'warning' }
    if (ops.status === 'success') { return 'success' }
    const type = ops.type
    if (type === 'text' || type === 'link') { return '' }
    if (['primary', 'success', 'warning', 'info', 'danger'].includes(type)) { return type }
    return 'default'
})

const buttonType = computed(() => normalizeType.value)
const isText = computed(() => unref(defaultOptions).type === 'text')
const isLink = computed(() => unref(defaultOptions).type === 'link')
const isDashed = computed(() => unref(defaultOptions).type === 'dashed')

const buttonIconOptions = {
    view: View,
    add: Plus,
    edit: Edit,
    delete: Delete,
    remove: Delete,
    close: Close,
    fullscreen: FullScreen,
    upload: Upload,
    import: Upload,
    download: Download,
    search: Search,
    reset: RefreshLeft,
    set: Setting,
    refresh: Refresh,
    // 保存/提交类按钮
    save: Check,
    check: Check,
    submit: Check,
    ReloadOutlined: Refresh
}

// 包装 onClick 事件
const handleClick = () => {
    return props.onClick().then((option) => {
        try {
            if(option._isShowMessage===false){
                return;
            }
        } catch {

        }
        ElMessage.success('操作成功')
    }).catch(() => {
        return undefined
    })
}

const buttonIcon = computed(() => {
    const ops = unref(defaultOptions)
    if(ops.icon){
        if(getType(ops.icon) === 'string'){
            return buttonIconOptions[ops.icon]
        } else if(getType(ops.icon) === 'object'){
            return ops.icon
        }
    }else if(props.code){
        return buttonIconOptions[props.code]
    }
    return null
})

</script>

<style scoped>
.c-button--compact {
    height: 24px;
    padding: 0 8px;
    font-size: 12px;
    border-radius: var(--app-radius-button);
}

.c-button--compact :deep(.el-icon) {
    font-size: 14px;
}
</style>
