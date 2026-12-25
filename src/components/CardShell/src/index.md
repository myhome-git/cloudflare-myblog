# CardShell 通用薄壳

通用薄壳：单层白色圆角卡片，内部区块透明。

- 仅做布局与样式包裹，插槽内容直接挂载父级传入的 vnode，不会重建/代理业务组件，因此业务组件的 props、attrs、事件绑定以及 setup 中通过 `getCurrentInstance()` 获取的实例均不受影响。
- `enabled=false` 时仅关闭样式，插槽内容与交互逻辑照常执行。
- 内边距档位：`small=20px / default=20px（同 small） / medium=24px / large=36px / none=0`；外边距档位：`small=12px / default=12px（同 small） / medium=24px / large=36px / none=0`，默认 `none` 不开启；`enabled` 不控制外边距，由使用处（tabs 页面壳 `tab-page-shell` 开启 `margin="small"`）或子组件通过 `usePageCardShell({ margin: false })` / `margin: 'none'` 单独控制。
- 支持任意多个具名插槽：遍历 `$slots`，每个插槽渲染为独立白色圆角区块，区块间保留 8px 间距；`default` 插槽占据剩余高度，其余插槽按内容高度排列。
