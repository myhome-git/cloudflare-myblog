# src/views/login · 登录模块（自包含）

风格：A 方案「极简白卡」—— 420px 白卡居中，teal 青绿 `#0D9488`（按钮/链接用 `#0F766E` 保证对比度）+ 冷白画布 `#F8FAFC`，只做浅色一套。

结构对齐参考工程的后台登录模块：**brandWall（品牌墙）+ loginForm（表单）** 两个子组件，页面只负责卡片骨架。

## 文件

| 文件 | 作用 |
| --- | --- |
| `index.vue` | 页面骨架：画布、白卡、标题/副标题、页脚与卡外提示；组合下面两个子组件 |
| `brandWall/index.vue` | 品牌墙：Logo 方块 + 站点名（取 `SYSTEM_NAME`）+ `BLOG ADMIN` 右标记 |
| `loginForm/index.vue` | 表单：用户名/密码/记住我/回到博客首页/登录按钮，含全部登录逻辑 |
| `theme.less` | `--login-*` 主题变量，作用域锁在 `.login-page`，不污染全局 |
| `api.js` | 登录接口 `POST /api/user/accountVerification` |

## 登录成功后的落盘

| 键 | 存储位置 | 用途 |
| --- | --- | --- |
| `username` | sessionStorage（勾选「记住我」时另存 localStorage） | 顶栏用户名、改密弹窗 |
| `admin_id` | sessionStorage | 顶栏改密时定位当前账号（`PUT /api/admin`） |
| `file_upload_max_size` | sessionStorage | 文件上传大小上限 |

认证本身走 HttpOnly Cookie（`user_token`），前端不保存令牌。

## 路由

`src/router/index.json` 中 `/login` 的 `source` 指向 `/login/index.vue`。

## 迁移 / 替换

整个目录可单独搬走或整体替换。除路由的一行 `source` 外，只依赖：

- `ant-design-vue` 组件（表单、输入框、勾选框、按钮）
- `@/utils/request.js`（前台与登录共用的请求封装，含错误提示；不注入 token、不跳 401）
- `@/utils/utils` 无直接依赖

## 约定

- 不读取 `body` 主题 class，不做深色变体；换肤只需改 `theme.less`。
- 文案全部集中在 `index.vue` 与两个子组件模板内，改文案不必动样式。
- 站点名统一走构建期注入的 `SYSTEM_NAME`（与侧边栏、底栏同源），不再写死 “MyBlog”。
- 版本号 `v0.0.1` 与 `package.json` 一致，升级时手工同步。