import { defineComponent } from 'vue'

/**
 * 渲染 toolbarConfig.slots 中的指定插槽
 * 平铺模式通过它复用列表模式的工具栏渲染函数（文件夹导航 / 刷新 / 按钮 / 右侧操作）
 */
export default defineComponent({
    name: 'TileToolbarSlot',
    props: {
        render: {
            type: Function,
            required: true
        }
    },
    setup(props) {
        return () => props.render()
    }
})
