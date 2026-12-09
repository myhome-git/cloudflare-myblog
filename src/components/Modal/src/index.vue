<template>
    <!--
    :style="{ ...(props.width ? { width: `${props.width}px` } : {}) }"
        :bodyStyle="{ ...(props.height ? { height: `calc(100% - 120px)`, overflow: 'auto' } : {}) }"
    -->
    <a-modal
        v-model:open="open"
        class="a-modal-win"
        :closable="false"
        :destroy-on-close="true"
        :wrap-class-name="fullscreen?'full-modal':''"
        :wrap-style="{ overflow: 'hidden' }"
        :style="{ 
            ...(props.width ? { width: `${props.width}px` } : {})
        }"
        :confirm-loading="confirmLoading"
        :ok-text="props.okText"
        :ok-button-props="okButtonProps"
        :cancel-text="props.cancelText"
        :cancel-button-props="cancelButtonProps"
        :mask-closable="maskClosable"
        @ok="onClickOK"
        @cancel="onClickCancel"
    >
        <template #title>
            <div ref="modalTitleRef" style="width: 100%; cursor: move; display: flex; align-items: center;">
                <slot name="title">
                    <PlusOutlined v-if="(props.status || '').includes('add')" style="margin-right: 8px;" />
                    <EditOutlined v-else-if="(props.status || '').includes('edit')" style="margin-right: 8px;" />
                    <EyeOutlined v-else-if="(props.status || '').includes('view')" style="margin-right: 8px;" />
                    <span>{{ props.title || '' }}</span>
                    <div class="title-button">
                        <a-button
                            v-if="props.fullscreen || props.allowFullscreen"
                            type="text"
                            danger
                            @click="handleClickFullscreen"
                        >
                            <FullscreenExitOutlined v-if="fullscreen" />
                            <FullscreenOutlined v-else />
                        </a-button>
                        <a-button type="text" danger @click="onClickCancel">
                            <CloseOutlined />
                        </a-button>
                    </div>
                </slot>
            </div>
        </template>
        <div class="diy-form" :style="{ height: formatHeight(props.height) }">
            <slot name="default">
                表单内容
            </slot>
        </div>
        <template #modalRender="{ originVNode }">
            <component :is="originVNode" />
        </template>
    </a-modal>
</template>
<script lang="ts" setup>
// 模态对话框
import { ref, computed } from 'vue'
import { PlusOutlined, EditOutlined, EyeOutlined, CloseOutlined, FullscreenOutlined, FullscreenExitOutlined } from '@ant-design/icons-vue'
import { toObject } from '@/utils/utils';
import useModalDrag from './useModalDrag'

// const attrs = useAttrs();
// const slots = useSlots();
// console.log(`modal透传对象`, attrs);
// console.log(`modal透传插槽`, slots);

// 接收父层传递对象
// 格式化高度，支持数字（px）和字符串（如 calc()、100%）
function formatHeight(height) {
    if (typeof height === 'number') {
        return `${height}px`
    }
    return height || '100%'
}

const props = defineProps({
    title: {
        type: [String, Function],
        default: '提示'
    },
    status: {
        type: String,
        required: true
    },
    maskClosable: {
        type: Boolean
    },
    fullscreen: {
        type: Boolean,
        default: false
    },
    /**
     * 只显示全屏切换按钮，但默认不进入全屏
     * （fullscreen 为 true 时等同于「默认全屏 + 显示按钮」）
     */
    allowFullscreen: {
        type: Boolean,
        default: false
    },
    width: {
        type: Number
    },
    height: {
        type: [Number, String]
    },
    visible: {
        type: [Boolean, Function],
        default: true
    },
    disabled: {
        type: [Boolean, Function],
        default: false
    },
    handleClickOK: {
        type: Function
    },
    handleClickCancel: {
        type: Function
    },
    okButtonProps: {
        type: Object,
        default: () => ({})
    },
    cancelButtonProps: {
        type: Object,
        default: () => ({})
    },
    cancelText: {
        type: [String, Function],
        default: '取消'
    },
    okText: {
        type: [String, Function],
        default: '确定'
    }
});

const okButtonProps = computed(() => {
    let display = 'inline-block'
    if(toObject(props.visible) === false){
        display = 'none'
    }else if(props.status === 'view'){
        display = 'none'
    }
    return Object.assign({}, props.okButtonProps, {
        style: {
            display
        },
        disabled: toObject(props.disabled)
    })
})
const cancelButtonProps = computed(() => {
    let display = 'inline-block'
    if(toObject(props.visible) === false){
        display = 'none'
    }else if(props.status === 'view'){
        display = 'none'
    }
    return Object.assign({}, props.okButtonProps, {
        style: {
            display
        },
        disabled: toObject(props.disabled)
    })
})

const open = defineModel<boolean>("open")
const fullscreen = ref(props.fullscreen)
const maskClosable = computed(() => {
    if (props.maskClosable !== undefined) {
        return props.maskClosable
    } else {
        if (props.status === 'view') {
            return true
        }
    }
    return false
})

// 按钮确定被点击
const confirmLoading = ref(false)
async function onClickOK(e: MouseEvent) {
    // 代理点击确认回调，统一处理同步/异步错误
    const proxyClickOK = async (e: any) => {
        if (!props.handleClickOK) {
            return undefined
        }
        try {
            // 同步和异步错误都能被捕获
            return await Promise.resolve(props.handleClickOK(e))
        } catch {
            // console.error('handleClickOK 执行出错:', error)
            // 返回错误标识，让上层知道执行失败，不关闭弹窗
            return false
        }
    }
    if (props.handleClickOK) {
        confirmLoading.value = true
        try {
            const result = await proxyClickOK(e)
            // 如果返回 false，则不关闭模态框
            if (result !== false) {
                defaultHandleCancel(e)
            }
            return result
        } finally {
            confirmLoading.value = false
        }
    } else {
        return defaultHandleCancel(e)
    }
};

// 按钮取消被点击
async function onClickCancel(e: MouseEvent) {
    if (props.handleClickCancel) {
        const result = await props.handleClickCancel(e)
        // 如果返回 false，则不关闭模态框
        if (result !== false) {
            defaultHandleCancel(e)
        }
        return result
    } else {
        return defaultHandleCancel(e)
    }
};
function handleClickFullscreen(){
    fullscreen.value = !fullscreen.value
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const defaultHandleCancel = (e: MouseEvent) => {
    open.value = false
};

// 拖动
const modalTitleRef = ref<HTMLElement | null>(null)
useModalDrag(modalTitleRef, { isFullscreen: fullscreen })

</script>
<style lang="less">
.a-modal-win .ant-modal {
    top: 50% !important;
    transform: translateY(-50%) !important;
    margin: 0 auto !important;
    margin-bottom: 0 !important;
    padding-bottom: 0 !important;
}

.a-modal-win .ant-modal-content{
    padding: 0;
}
/* 覆盖 Ant Design Vue 的默认样式，解决开发环境中的 CSS 变量前缀问题 */
.a-modal-win[class*="ant-modal"] {
    top: 50% !important;
    transform: translateY(-50%) !important;
    margin: 0 auto !important;
    margin-bottom: 0 !important;
    padding-bottom: 0 !important;
    max-height: 100vh;
}
.a-modal-win .title-button{
  position: absolute;
  right: 17px;
  top: 13px;
}
.a-modal-win .title-button button{
  padding: 4px 8px;
}
:where(.a-modal-win.ant-modal) {
    top: 50% !important;
    transform: translateY(-50%) !important;
    margin: 0 auto !important;
    margin-bottom: 0 !important;
    padding-bottom: 0 !important;
}
.a-modal-win .ant-modal-header{
  position: relative;
  margin-bottom: 10px !important;
  /* outline: 1px solid red; */
}
.a-modal-win .ant-modal-header .ant-modal-title > div{
  /* outline: 1px solid blue; */
   padding: 20px 24px;
}
.a-modal-win .ant-modal-header::after {
    display: block;
    content: "";
    position: absolute;
    left: 0;
    bottom: 0;
    width: 100%;
    /* 跟随主题：原硬编码 #eee，深色下会显出一条浅色分隔线 */
    border-bottom: 1px solid var(--app-border, #eee);
}

.a-modal-win .ant-modal-body {
    min-height: 30px;
    overflow-y: auto;
    max-height: calc(100vh - 140px);
    padding: 0px 24px;
}
.a-modal-win .ant-modal-body form{
    width: 100% !important;
}
.a-modal-win .ant-modal-footer {
    padding: 20px 40px;
    margin-top: 0;
}

.a-modal-win .diy-form {
    height: 100%;
}
.full-modal {
  .ant-modal {
    top: 0 !important;                 /* 覆盖基础规则 top: 50% !important */
    transform: none !important;        /* 覆盖基础规则 translateY(-50%) !important */
    width: auto !important;            /* 覆盖模板传入的 inline width，全屏铺满 */
    margin: 20px !important;
    padding-bottom: 0;
    max-width: none;
    min-width: 0;
  }
  .ant-modal-content {
    display: flex;
    flex-direction: column;
    height: calc(100vh - 40px);
  }
  .ant-modal-body {
    flex: 1;
    .diy-form {
      height: 100% !important;   /* 覆盖模板传入的 inline height，全屏铺满 */
    }
  }
}
</style>
