<template>
    <!--默认给1px，要不然回调事件不触发-->
    <span ref="actionContainerRef" style="display: table-cell;height:1px;">
        <el-space :size="size">
            <template v-if="actonsButtons.length">
                <component :is="v" v-for="(v, index) in actonsButtons" :key="index"></component>
            </template>
        </el-space>
    </span>
</template>
<script lang="ts" setup>
import { h, resolveComponent, computed, ref, unref, watch, onMounted, onUnmounted, nextTick } from "vue"
import { showModal } from '@/hooks/useModal'
import ModalConfirmDelete from "@/components/Modal/src/confirmDelete.vue"
import { handleDownloadBlob } from '@/hooks/useDownload'

const size = 'small'

// 接收父层传递对象
const props = defineProps({
    permission: {
        type: Object
    },
    actions: {
        type: Array,
        default: () => ([])
    },
    textShow: {
        type: Boolean,
        default: true
    },
    row: {
        type: Object,
        required: true
    },
    onWidthChange: {
        type: Function
    },
    onButtonCountChange: {
        type: Function
    }
})

// 按钮容器引用，用于测量实际宽度
const actionContainerRef = ref(null)
let resizeObserver = null
let isMounted = false

// 独立的计算函数（不防抖，立即执行）
function calcActionWidth(entries) {
    if (!isMounted) { return }
    for (const entry of entries) {
        const width = entry.contentRect.width
        props.onWidthChange?.(Math.ceil(width))
    }
}

onMounted(() => {
    isMounted = true
    nextTick(() => {
        const el = unref(actionContainerRef)
        if (el) {
            resizeObserver = new ResizeObserver(calcActionWidth)
            resizeObserver.observe(el)
        }
    })
})

onUnmounted(() => {
    isMounted = false
    if (resizeObserver) {
        resizeObserver.disconnect()
    }
})

// 创建统一的onClick处理器
const createOnClickHandler = (originalOnClick: Function | undefined) => {
    return function () {
        if (originalOnClick) {
            return originalOnClick(props.row)
        }
        return Promise.reject(props.row)
    }
}

// 删除操作确认弹窗包装器
function handleOnRemove(originalOnClick) {
    return function () {
        return showModal(
            ModalConfirmDelete,
            {
                data: [props.row]
            },
            {
                status: 'confirm',
                width: 460,
                height: 60,
                maskClosable: true,
                // 确认提示不套父层 CardShell，避免弹窗正文出现灰色背景
                cardShell: false
            }
        ).then(() => {
            if (originalOnClick) {
                return originalOnClick(props.row)
            }
            return Promise.resolve()
        })
    }
}

// 动态按钮
const dyButtons = computed(() => {
    const buttons: any = []
    props.actions.map((item: any) => {
        const buttonItem = { ...item }
        buttonItem.title = props.textShow ? buttonItem.title : ''
        if (buttonItem.code === 'download') {
            const options = buttonItem.options
            buttonItem.onClick = createOnClickHandler(() => {
                return options.api({
                    row: props.row,
                    config: {
                        method: 'get',
                        responseType: 'blob',
                        responseCall: (resp: any) => {
                            return resp
                        }
                    }
                }).then((resp: any) => {
                    return handleDownloadBlob(resp)
                })
            })
        } else if (buttonItem.code === 'remove') {
            buttonItem.onClick = createOnClickHandler(handleOnRemove(buttonItem.onClick))
        } else {
            buttonItem.onClick = createOnClickHandler(buttonItem.onClick)
        }
        buttons.push(buttonItem)
    })
    return buttons
})

// 动态创建组件
const actonsButtons = computed(() => {
    const buttons: any = []
    const defButton = {
        size,
    }

    const filterByPermission = (items: any[]) => items.filter((item: any) => {
        if (item.visible !== undefined) {
            return !!item.visible
        }
        if (item.options?.visible !== undefined) {
            return !!item.options.visible
        }
        if (item.code && props.permission && item.code in props.permission) {
            return !!props.permission[item.code]
        }
        return false
    })

    filterByPermission(unref(dyButtons)).map((item: any) => {
        const fn = () => h(resolveComponent('c-button'), {
            ...defButton,
            ...item
        }, () => [])
        buttons.push(fn)
    })

    return buttons
})

// 监听按钮数量变化，上报给父级
watch(actonsButtons, (val) => {
    props.onButtonCountChange?.(val.length)
}, { immediate: true })
</script>