import { defineComponent } from 'vue'

/** 卡片内容渲染：把页面传入的 renderItem 包成组件，便于模板中直接使用 */
export const ItemContent = defineComponent({
    name: 'VirtualTileItemContent',
    props: {
        row: {
            type: Object,
            required: true
        },
        renderItem: {
            type: Function,
            default: null
        }
    },
    setup(itemProps) {
        return () => itemProps.renderItem?.(itemProps.row) ?? null
    }
})
