<template>
    <a-button
        v-if="toObject(defaultOptions.visible)"
        :type="defaultOptions.type"
        :size="defaultOptions.size"
        :ghost="defaultOptions.ghost"
        :status="defaultOptions.status"
        :danger="defaultOptions.danger"
        :title="defaultOptions.title"
        :loading="defaultOptions.loading"
        :disabled="toObject(defaultOptions.disabled)"
        @click="handleClick"
    >
        <component :is="buttonIcon" v-if="typeof buttonIcon === 'function' "></component>
        <template v-if="props.title">
            <span>{{ props.title }}</span>
        </template>
        <template v-else>
            <slot></slot>
        </template>
    </a-button>
</template>

<script lang="ts" setup>
import { computed, unref } from 'vue'
import { message } from 'ant-design-vue'
import { getType, toObject } from '@/utils/utils'
import { 
    PlusOutlined, 
    EditOutlined, 
    EyeOutlined, 
    DeleteOutlined, 
    CloseOutlined, 
    FullscreenOutlined,
    UploadOutlined,
    DownloadOutlined,
    SearchOutlined,
    RollbackOutlined,
    SettingOutlined,
    ReloadOutlined
} from '@ant-design/icons-vue'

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

const buttonIconOptions = {
    view: EyeOutlined,
    add: PlusOutlined,
    edit: EditOutlined,
    delete: DeleteOutlined,
    remove: DeleteOutlined,
    close: CloseOutlined,
    fullscreen: FullscreenOutlined,
    upload: UploadOutlined,
    import: UploadOutlined,
    download: DownloadOutlined,
    search: SearchOutlined,
    reset: RollbackOutlined,
    set: SettingOutlined,
    refresh: ReloadOutlined,
    ReloadOutlined: ReloadOutlined
}

// 包装 onClick 事件
const handleClick = () => {
    // 如果没有传入 onClick，直接返回，不显示成功提示
    return props.onClick().then((option) => {
        try {
            if(option._isShowMessage===false){
                return;
            }
        } catch {
      
        }
        message.success('操作成功')
    }).catch(() => {
        // 错误已在上一级处理，这里只需终止链，不创建新的 rejected promise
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
/* button[status='success']{
  color: #00b96b;
  border-color: #00b96b;
}
button[status='success']:hover{
  color: #00b96b !important;
  border-color: #00b96b !important;
} */
</style>