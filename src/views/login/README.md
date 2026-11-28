# src/views/login · 登录模块（自包含）

风格：A 方案「极简白卡」—— 420px 白卡居中，teal 青绿 `#0D9488`（按钮/链接用 `#0F766E` 保证对比度）+ 冷白画布 `#F8FAFC`，只做浅色一套。

## 文件

| 文件 | 作用 |
| --- | --- |
| `index.vue` | 页面结构与全部登录逻辑（记住用户名、写 sessionStorage、跳转 `/admin`） |
| `theme.less` | `--login-*` 主题变量，作用域锁在 `.login-page`，不污染全局 |
| `api.js` | 登录接口 `POST /api/user/accountVerification` |

## 路由

`src/router/index.json` 中 `/login` 的 `source` 指向 `/login/index.vue`。

## 迁移 / 替换

整个目录可单独搬走或整体替换。除路由的一行 `source` 外，只依赖：

- `ant-design-vue` 组件（表单、输入框、勾选框、按钮）
- `@/utils/request.js`（全站请求封装，含错误提示）

## 约定

- 不读取 `body` 主题 class，不做深色变体；换肤只需改 `theme.less`。
- 文案全部集中在 `index.vue` 模板内，改文案不必动样式。
- 版本号 `v0.0.1` 与 `package.json` 一致，升级时手工同步。