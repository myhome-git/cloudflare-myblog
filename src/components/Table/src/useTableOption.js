import { computed, reactive, unref } from 'vue'

/**
 * vxe-grid 默认配置与最终 gridOption 计算
 * - defaultOption：vxe-grid 默认配置（含 loading 标志位，可被 useTableData 变更）
 * - showFooter / computedGridOption：派生配置
 */
export default function useTableOption({ size, props, model, containerHeight, toolbarConfig }) {
    const defaultOption = reactive({
        query: true,
        title: '',
        width: '100%',
        height: 'auto',
        minHeight: 80,
        loading: false,
        emptyText: '暂无数据',
        border: true,
        /* 圆角边框：半径由 --vxe-ui-table-border-radius 控制 */
        round: true,
        size,
        align: 'left',
        columnAutoWidth: true,
        showOverflow: true,
        scrollX: { enabled: true },
        scrollY: { enabled: true },
        scrollbarConfig: {
            width: 24,
            height: 24
        },
        autoResize: false,
        resizeConfig: { refreshDelay: 300 },
        columnConfig: {
            fixed: true,
            autoOptions: {
                isCalcHeader: false,
                isCalcBody: false,
                isCalcFooter: false
            },
            resizable: true,
            useKey: true,
            maxFixedSize: 12
        },
        'row-config': {
            useKey: true,
            keyField: '_row_index',
            isHover: true,
            height: 36,
            isCurrent: true
        },
        footerData: [],
        showHeaderOverflow: true,
        showFooterOverflow: true,
        checkboxConfig: {
            highlight: false, // 关闭高亮功能
            range: false, // 关闭范围选择功能
        },
        virtualXConfig: {
            enabled: true,
            gt: 50,
            oSize: 50,
            immediate: false,
            scrollToLeftOnChange: false
        },
        virtualYConfig: {
            enabled: true
        },
        filterConfig: {
            isEvery: true,
            showIcon: true
        }
    })

    const showFooter = computed(() => (unref(model).footerData || []).length > 0)

    // 列宽自适应配置：页面可覆盖默认值
    const columnAutoWidth = computed(() => {
        const value = unref(model).columnAutoWidth
        return value === undefined ? defaultOption.columnAutoWidth : value
    })

    const computedGridOption = computed(() => {
        const option = Object.assign({
            ...defaultOption,
            permission: props.gridOption.permission || {},
            toolbarConfig,
            showFooter: unref(showFooter)
        }, unref(model))

        if (typeof option.height === 'number') {
            option.panelHeight = `${option.height}px`
        } else if (option.height === 'auto') {
            option.panelHeight = '100%'
            // 将 c-ref-point 测得的容器实际高度（取整）动态传给 vxe-grid
            if (containerHeight.value > 0) {
                option.height = containerHeight.value
            }
        }
        delete option.title
        // 页面可通过 toolbarCustom:false 关闭工具栏右侧的列设置按钮
        if (option.toolbarCustom === false) {
            option.toolbarConfig = { ...option.toolbarConfig, custom: false }
        }
        delete option.toolbarCustom
        // columnAutoWidth / tableClass / viewMode / tileRender / tileDblclick 为自定义配置项，不传给 vxe-grid
        delete option.columnAutoWidth
        delete option.tableClass
        delete option.viewMode
        delete option.tileRender
        delete option.tileDblclick
        return option
    })

    return {
        defaultOption,
        showFooter,
        columnAutoWidth,
        computedGridOption
    }
}