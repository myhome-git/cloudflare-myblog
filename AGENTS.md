# cloudflare-myblog

> **本文是这个工程唯一的工程文档**：取值、边界、定位、构建、git、架构全在这里。
> 通用规则不在这里 —— 铁律见 `D:\ai-worker-docs\最高铁律.md`，判断方法见 `D:\ai-worker-docs\越界判断方法.md`，分层通识见 `D:\ai-worker-docs\项目文档\工程画像\`。
> **落地位置：`<仓库根>\AGENTS.md`（本文）**，随代码入库。
> **建档：2026-11-28　·　建档背景：后台架构对齐 `system-admin`（配置驱动页面 + c-* 组件库 + 明暗主题）**
> **2026-11-29 追加：文件上传与管理模块**（R2 双通道：分片直传 + Worker 中转；菜单 `/files`）
> **2026-11-29 追加：后台菜单归并为二级**（文件 / 账户 / 数据 收进「系统配置」，路径改为 `/admin/systemconfig/*`，旧地址保留重定向；原「额度概览」页已删除）
> **2026-11-29 追加：备份与上传体验调整**（备份改调 Cloudflare 导出接口并支持下载；上传按钮直接弹文件选择框；表格默认左对齐；接口侧删除跨域开关）
> **2026-11-29 追加：接口侧配置合并为单条 `APP_CONFIG`**（JSON，含 `file` 与 `backup` 段；R2 直传凭据走三条独立变量 `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY`；本地写 `wrangler.jsonc`，线上写面板变量）
> **2026-12-12 追加：系统配置改页内 TAB**（左侧不再有子菜单，`/admin/systemconfig` 一个入口，页内 `a-segmented` 分段控件承载系统信息 / 修改密码 / 文件管理 / 数据管理；tab 同步到 `?tab=`，旧地址全部重定向）
>
> **2026-12-13 追加：页内标签由下划线式改成分段控件**。下划线标签自带一条贯穿整屏的分割线，右边大片空白看着像「线没画完」，且与顶部页签形态太近。分段控件只在内容宽度内成条；选中项是白底药丸（`--app-surface` + 1px `--app-border` 描边 + 微阴影），轨道用 `--app-hover`，深色下才不会与页面同色。覆盖组件样式时选择器一律带 `.system-config` 前缀，权重高过运行时注入的组件规则。
> **2026-12-25 追加：前端整体替换为 system-admin 工程栈**。UI 由 `ant-design-vue` 换成 `Element Plus 2.14.9`（`@element-plus/icons-vue`），组件 / hooks / stores / 工具 / 布局 / 登录页全部对齐 `system-admin`；后台只保留博客模块（首页 / 文章 / 记事 / 分类 / 友链 / 系统配置页内 4 个 TAB / 登录日志）；前台 `/app` 同步用 Element Plus 重做（首页 / 列表 / 详情 / 友链）。旧 `utils/request.js` 与 antd 专用文件已删除，前后台统一走 `hooks/useApi` + `hooks/useRequest`。
> **2026-12-27 追加：登录日志**。新增顶级菜单「登录日志」（`page/loginLog`，仅账户登录日志）；接口 `POST /api/admin/loginLog/page`，登录接口每次调用（成功/失败）写入 `tb_login_log`。
> **2027-01-02 追加：云存储节点**。接口侧新增 `tb_storage_node`（多账户 R2，统一走 S3 API），`tb_files` / `tb_database_backup` 增加 `node_id`；全局 R2 配置与 Worker R2 绑定已移除，历史配置迁移为默认文件节点与默认备份节点。前端「系统配置」新增「云存储节点」TAB（`page/storageNode`，复用节点选择弹窗 `StorageNodeDialog` / `useStorageNodePicker`）；上传前选节点（整批选一次）、跨节点按 MD5+扩展名去重；数据库备份前选开启 `allow_backup` 的节点；「系统信息」改为按节点对账（记录值 vs `ListObjects` 真实值）。

---

## 0. 工作流（每次接到指令都按这四步走）

> **铁律：发送命令 → 确认细节 → 确定细节 → 开工。四步不可合并、不可跳步。**

| 步骤 | 做什么 | 是否动代码 |
|---|---|---|
| **1. 发送命令** | 宿主下达指令 | — |
| **2. 确认细节** | 先读相关代码搞清现状（**不要凭空提问**），再复述我对需求的理解，并列出真正的不确定点，一次问清 | **不动** |
| **3. 确定细节** | 宿主回答/修正，我复述最终结论，双方对齐 | **不动** |
| **4. 开工** | 才允许改代码、构建、验证、commit | **动** |

### 硬性要求

- **哪怕改动再小也要走完四步**（例如"改个颜色""删掉一条线"）。
- **第 2 步禁止空手提问**：先自己读代码、查配置、量数据，把能从代码里确认的先确认掉，
  只把「宿主才知道」的问题拿去问（如视觉取舍、业务意图、是否要保留某功能）。
- **需求有多个合理解释时，必须问清是哪一个**，不允许挑一个默认实现直接做。
- 第 2/3 步的输出要**短**：复述理解 + 关键不确定点（通常 1~3 个），不要长篇分析。
- 若宿主明确说"直接做"/"别问了"，则以该指令为准，跳过确认。

> 本工程**没有**单文件行数上限的硬性规矩（历史文件普遍超 200 行）；拆不拆按可读性判断，拆之前先说方案。

---

## 1. 仓库与工作区

| 参数 | 取值 |
|---|---|
| 前端仓库根 | `D:\projects\cloudflare-myblog` |
| 配套接口仓库 | `D:\projects\cloudflare-myblog-api`（**独立仓库**，改它属跨仓库操作，要先获授权） |
| 授权工作区 | `<前端仓库根>`（单体仓库，全部目录） |
| 工作区之外一律不碰 | 其它仓库、`node_modules`、`.git`、系统目录 |
| 线上前端 | Cloudflare Pages（可自定义域，例如 `blog.myhome.top`） |
| 线上接口 | Cloudflare Workers + D1 + R2，**与页面同域**，路径 `/api/*` |

> **前后端必须成对改**：后台页面现在走新接口契约（§6.2），只改前端或只改接口都会 404。

---

## 2. 这是什么

Vue 3 博客前端，一套代码两套壳：

- **前台 `/app`**：博客展示（首页 / 文章列表 / 文章详情 / 友链 / 搜索），走 `/api/app/*`（`GET`）
- **后台 `/admin`**：配置驱动的 CRUD 后台（首页 / 文章 / 记事 / 分类 / 友链 + 「系统配置」页内的 系统信息 / 修改密码 / 文件 / 备份），走 `/api/admin/*`（`POST /api/.../page`）

产物是纯静态文件（构建后落在 `dist/`，不入库），由 Cloudflare Pages 托管；登录态是 HttpOnly Cookie（`user_token`），因此页面与接口**必须同域**。

---

## 3. 栈与命令（照抄 `package.json`，不猜）

| 项 | 取值 |
|---|---|
| 框架 | Vue `3.5` + TypeScript `~5.7` |
| 构建 | Vite `6.1`（多页产物插件按路由复制 `index.html`） |
| UI | `element-plus 2.14.9`（**锁版本**，非 `^`）+ `@element-plus/icons-vue 2.3.2` |
| 表格 | `vxe-table 4.7.40`（**锁版本**）+ `vxe-pc-ui` |
| 状态 | Pinia `4` |
| 路由 | vue-router `4.5` |
| Markdown | `md-editor-v3`（后台编辑与前台文章正文预览都走 `c-markdown`） |
| 图表 | `echarts 6`（仅后台首页） |
| 样式 | Less（无 sass） |

```bash
bun install          # 依赖安装（仓库根有 bun.lock）
npm run dev          # 先 lint，再 vite --host --mode dev --port 5173
npm run build        # 先 lint，再 vite build（产出 dist/，不入库）
npm run lint         # eslint src/ --ext .js,.ts
npm run lint:fix
npm run type-check   # vue-tsc --build
npm run preview
```

> **`dev` / `build` 都会先跑 lint** —— lint 不过就起不来 / 打不出包。这是设计，不要为了起服务去改脚本。
>
> **本机构建可能踩的坑**：若 `npm run build` 报 `esbuild ... Access is denied`（安全软件占住系统 `%TEMP%` 下的临时文件），把 `TMP` / `TEMP` 指到工作区内某个目录再跑即可通过；与代码无关，别去改 `vite.config.ts`。
>
> **`release/` 现在只是占位**：产物落在 `dist/`（`/dist` 已被 gitignore），仓库里的 `release/` 只剩 `.gitkeep`。
> 历史上曾把构建产物贴进 `release/` 入库，**现在不再这么做** —— 对外分发用的是把 `dist/` 打包好的
> `dist.zip`（放在 `D:\projects\cloudflare-blog部署包\前端`）。

### 包管理器与实测版本

- 锁文件 `bun.lock` **已入库**（`.gitignore` 里有一条 `/bun.lock`，但它挡不住已跟踪文件；新克隆仍在库里）
- 本机实测：`bun 1.3.2`、`node v24.10.0`、`npm 11.6.1`

### 环境变量

| 键 | 用途 | 落点 |
|---|---|---|
| `API_PATH` | 接口前缀，默认 `/api` | `.env.example`；构建期由 `vite.plugins/envReplace.ts` 替换 `process.env.API_PATH` |
| `SYSTEM_NAME` | 侧栏 Logo / 登录页品牌 / 底栏名称，默认 `MyBlog` | 同上 |
| `PROXY_TARGET` | **仅本地联调用**，dev 代理指向本地 worker（如 `http://127.0.0.1:8787`） | `.env.example` / `.env.dev`；`vite.config.ts` 读 `loadEnv()` 的 `env.PROXY_TARGET`（进程环境变量仍可覆盖） |

- `.gitignore` 放行 `.env.example` 与 `.env.production`（后者只放非敏感的构建期取值）；`.env` / `.env.dev` 属本机配置，**不入库**
- `API_PATH` / `SYSTEM_NAME` 的兜底默认值**已移除**（`vite.config.ts` 直接用 `loadEnv()` 的结果）：`build` 读 `.env.production`、`dev` 读 `.env.dev`。两者都不存在时这两个值会落空、产物里的接口前缀变成 `undefined`（`.env.production` 已入库，新克隆默认就有）

---

## 4. 目录地图（相对 `<仓库根>`）

| 目录 | 放什么 | 改动自由度 |
|---|---|---|
| `src/views/admin/page/` | 后台业务页（`welcome` / `blogs` / `notepad` / `blogClass` / `link` / `files` / `database` / `systemConfig` / `systemInfo` / `password`），一页一个目录 | **可直接改** |
| `src/views/admin/layout/` | 后台骨架（侧栏、面包屑、标签页、主题设置、底栏） | 改前必读 |
| `src/views/login/`、`src/views/logout/` | 登录（`brandWall` + `loginForm`）与登出 | **改前必读**（动错登不进） |
| `src/views/app/` | 前台页面与布局（`Home.vue` 布局 + `components/` 头部/侧栏/底栏 + `page/` 首页/列表/详情/友链，统一走 `views/app/api.js`） | 可直接改 |
| `src/components/` | 通用组件库 `c-button/c-form/c-grid/c-table/c-table-action/c-tree/c-modal/c-card-shell/c-markdown`（Element Plus 实现；`Select.vue` 供表单内部使用） | **需授权**（多处共用） |
| `src/hooks/` | 组合式函数（`useApi`/`useRequest`/`useGrid`/`useTable`/`useForm`/`useDataSource`/`useModal`/`useTheme`/`useStorage`/`useTableActions`/`useVModel`/`useDownload`/`useStyle`/`useUploadFile`） | **需授权**（全站依赖） |
| `src/stores/` | Pinia：`theme`（明暗）、`tagsView`（多标签） | **需授权** |
| `src/router/` | 路由装配（`baseRouterBuild` + `index*.json`） | **需授权** |
| `src/utils/` | 工具：`utils.ts`（加解密/类型/表单转换）、`md5.js`（**增量 MD5**，供上传去重）、`elementIcons.ts`（antd 图标名 → Element 图标映射）、`canvas.js`、`object.ts`、`postMessage.js` | 改前必读 |
| `public/` | 静态资源（favicon、`web.loader.hook.insert.before.js` / `web.loader.hook.insert.after.js` 构建期注入脚本）；遗留 jQuery / zTree / `web.loader.*.js` 已清理 | 可直接加，**不改既有** |
| `docs/` | `部署手册.md` | **需授权** |
| `release/` | **占位目录**：只剩 `.gitkeep`。产物落在 `dist/`（gitignore），分发用打包好的 `dist.zip`（部署包内），不要把产物贴回 `release/` | 不需要动 |

---

## 5. 红线与禁区

| 红线 | 为什么 |
|---|---|
| **不许手改 `src/auto-imports.d.ts`** | `unplugin-auto-import` 每次启动 / 构建重写；要加自动导入改 `vite.plugins/autoImport.js` |
| **不许动 `vite.plugins/build/rollupOptions.js` 里 `manualChunks` 的 element / vxe / md / echarts 分组** | 分组是踩坑换来的：vxe 全家（`@vxe-ui`/`vxe-table`/`vxe-pc-ui`/`xe-utils`/`dom-zindex`）必须同 chunk，否则跨 chunk 循环引用触发 ESM TDZ；`echarts`+`zrender`、`md-editor-v3`+`@codemirror`+`@lezer` 同理；Element Plus 单独归 `chunk-element`，图标动态导入不参与分组 |
| **不许改 `.env.example` 的键名 `API_PATH` / `SYSTEM_NAME`** | 被 `vite.plugins/envReplace.ts` 在构建期替换，改键名会让替换**静默落空** |
| **不许把 `.env*` 的真实值（密钥 / 凭据 / 个人数据）提交** | 铁律六；`.gitignore` 只放行 `.env.example` 与 `.env.production`，后者只允许非敏感的构建期取值 |
| **不许顺手升级 `element-plus` / `vxe-table`** | 两个都是锁死版本（无 `^`），升级属跨代重构 |
| **不许再引入 `ant-design-vue` / `@ant-design/icons-vue`** | 工程已整体迁到 Element Plus；混用两套 UI 库会让样式变量与主题互相打架 |
| **不许把接口改成跨域调用** | 页面与接口必须同域：登录是 HttpOnly Cookie，且 `*.pages.dev` 子域无法配 `/api/*` 路由 |
| **不要"顺手恢复" `vueDevTools()`** | `vite.config.ts` 里它是注释状态（原注释：排查 LINE 浏览器卡死），属未结兼容问题 |
| **不许往 `release/` 贴产物、也不许给 build 加自动发布** | `release/` 现在只是占位；产物统一由 `dist/` 打包分发，混进仓库会让入库内容变成不可控的随机快照 |
| **不许把接口侧密钥写进任何入库文件**（`tb_system` 的 `DATABASE_BACKUP.api_token`、`tb_storage_node` 的 `access_key_id` / `secret_access_key`） | 铁律六；真实值只放 D1 数据库（后台「系统配置 → 基础配置 / 云存储节点」维护），仓库里留空占位；节点凭据不完整时接口报「配置不完整」，前端自动退回 Worker 中转 |
| **不再使用 Worker 的 R2 绑定** | 上传与备份统一走云存储节点（`tb_storage_node` + S3 API 预签名）；`wrangler.jsonc` 只保留 `D1_DATABASE` 绑定，不要重新加回 `r2_buckets` |

---

## 6. 架构要点（改路由 / 组件 / 请求层前必读）

### 6.1 路由

- **配置**：`src/router/index.json`（入口 / 登录 / 登出 / 404）、`index_admin.json`（后台菜单树）、`index_app.json`（前台）
- **合并**：`index.config.ts` = `[...index.json, ...index_admin.json, ...index_app.json]`
- **构建器**：`baseRouterBuild.ts` —— `import.meta.glob('../views/**/*.vue')` 懒加载；子路由 `path` 归一为绝对路径 `__fullPath`；给 `name` 追加 UUID 保证唯一；原中文名存进 `meta.title` 供标签页用；组件缺失兜底到 `views/NotFoundPage.vue`
- **菜单与面包屑读的是同一份 `router.options.routes`**：侧栏按 `/admin` 的 children 渲染（`display:false` 过滤），面包屑按 `__fullPath` 逐级匹配

**二级菜单 / 页内 TAB**

现状：`/admin` 下 7 个平铺页（首页 / 文章 / 记事 / 分类 / 友链 / 系统配置 / 登录日志），**没有二级菜单**。
「系统配置」是普通叶子页（`page/systemConfig/index.vue`），页内用 `el-segmented` 分段控件承载系统信息 / 修改密码 / 基础配置 / 云存储节点 / 文件管理 / 数据管理——各子页仍是独立文件，由容器直接 `import` 后用 `<component :is>` 渲染，**不走子路由**。「系统信息」排第一位并作为默认页（进来先看空间够不够）。

页内 TAB 的三条约定：

1. **当前 tab 写在 query**（`/admin/systemconfig?tab=files`），不存组件内部状态：刷新、前进后退、分享链接都能回到同一页；外层标签页按 `route.path` 记录，query 变化不会多开标签。
2. **切走的子页用 `<KeepAlive>` 缓存**：列表页码、查询条件不丢，首屏请求只发一次。
3. **旧地址一律指向 query 形式**（`/admin/systemconfig/files` → `?tab=files`），写在 `index_admin.json` **顶层**；`tabs/Index.vue` 的 `isRouteRegistered` 会把「纯重定向路由」的历史标签清掉，避免点进去又跳走。

> 二级菜单的做法已废弃，但坑仍在——将来若要重新加分组，先看这四条：
>
> 1. **父节点不要写 `source`**。`vue-router` 的 `RouterView` 会跳过没有 `components` 的记录（源码：`while (matchedRoute && !matchedRoute.components) initialDepth++`），所以纯分组父级下，子页仍渲染在 `/admin` 骨架里。若给父级挂了组件，子页会渲染进**它的** `router-view`，而它通常没有 → 白屏。
> 2. **子路由 URL 必然被拼到父路径下**：`__fullPath = 父.__fullPath + '/' + 子.path`。改父级路径 = 改所有子页 URL，记得同步 `index_admin.json` 顶层的旧地址重定向与文档里的页面清单。
> 3. **`redirect` 不能写在子级节点上**：构建器会调用 `toAbsolutePath(redirect, 父路径+自身路径)`，绝对地址会被再拼一遍，变成 `/admin/files/admin/systemconfig/files`。旧地址别名要放 **`index_admin.json` 顶层**（`parentPath` 为空时才原样保留）。
> 4. **父级要带 `redirect` 指向某个可见子项**，否则直达父路径没有组件也没有匹配的子路由 → 白屏。

> 首页的模块入口（`page/welcome/hooks/useModuleEntries.js`）与侧栏同源，也会读这份路由树；它的 `DESCRIPTION_MAP` 按**路径分段从后往前**回退匹配，所以模块改名/迁移时要同步这张表，否则卡片会命中父级文案（或掉到通用文案「点击进入该模块」）。

### 6.2 接口契约（最容易踩的地方）

**后台（新）**：`POST {API_PATH}/admin/<module>/page`，body 传 `pageIndex` / `pageSize` / 查询条件，响应

```json
{ "status": 200, "message": "success", "content": [], "total": 0 }
```

`POST {API_PATH}/admin/<module>/detail` → `{ status, message, result: {...} }`。

**前台（旧）**：`GET {API_PATH}/app/blogs/query`、`GET {API_PATH}/app/blogClass` → `{ status, message, result, page: { total } }`，分页参数 `index` / `size`。旧的后台接口（`GET {API_PATH}/admin/...`，返回 `result` + `page.total`）也**保留不动**，供已部署的旧版前端使用。

**登录/退出**：`POST {API_PATH}/user/accountVerification`、`GET {API_PATH}/user/out`。

**挂载点坑**：管理员（账户）模块挂在 `/api/admin` **本身**，不是 `/api/admin/admin` —— 所以账户页的 `page` 是 `/admin/page`，不是 `/admin/admin/page`。

**文件模块（`/admin/files`，两套上传通道）**：

| 端点 | 方法 | 说明 |
|---|---|---|
| `/admin/files/page` | POST | 列表 `{ content, total }`；`searchText` 同时匹配 `name` 与 `originalname` |
| `/admin/files/detail` | POST | 详情 `{ result }` |
| `/admin/files/upload` | POST | 中转上传（`multipart/form-data`，字段 `file` + `name` + `nodeId`），受 Worker 请求体上限约束 |
| `/admin/files/presign/init` `/part` `/complete` | POST | 分片直传三步；`init` 返回 `needUpload` / `nodeId` / `uploadId` / `objectKey` / `partSize` / `totalParts`，**平铺返回**（不包 `result`） |
| `/admin/storageNode/*` | GET/POST/PUT/DELETE | 云存储节点管理（`page` / `detail` / `options` / `test` / `usage` / `reconcile`） |
| `/admin/files` | PUT | 改原始文件名（`id` + `originalname`），不动对象键 |
| `/admin/files` `/multiple` | DELETE | 删除；请求体为数组时按批量。对象按 `node_id` + `apiURL` **引用计数**决定是否删节点对象 |

> 这三个 presign 端点**保留平铺返回**，不要再套 `{ result }`：前端 `uploadFile` 直接读 `needUpload` / `uploadId`。
> 返回里的 `apiURL` 是相对路径（`/{md5}.{ext}`），接口按文件节点 `base_url` 补域名；**节点未配置公开访问域名时前端拿到的仍是相对路径**，页面会提示「未配置公开访问域名」。
> 上传前由 `pickStorageNode()` 弹出节点选择框（`uploadTrigger` 整批选一次）；内容已存在时跨节点按 MD5+扩展名复用，不再上传。

**数据库备份（`/admin/database`）**：

| 端点 | 方法 | 说明 |
|---|---|---|
| `/admin/database` | POST | 立即备份；请求体带 `nodeId` 指定 `allow_backup=1` 的节点，接口侧调 **Cloudflare 官方 D1 导出接口**，产物存节点桶 |
| `/admin/database/download` | GET | 下载备份，参数 `id`；Worker 经节点 S3 API 取流转发，响应带 `Content-Disposition: <备份名>.sql` |
| `/admin/database` `/multiple` | DELETE | 删除备份（同时删节点对象） |

> 备份前由 `pickStorageNode({ backupOnly: true })` 选择备份节点；备份失败会明确报「数据库备份配置缺失…」，需要 `tb_system` 的 `DATABASE_BACKUP` 配置（api_token / account_id / database_id）。
> 列表含 `node_name`；`size` 新记录为数值（字节），旧记录可能是格式化字符串，前端展示做兼容。
> **导出期间该 D1 会阻塞其他查询**（Cloudflare 官方限制），备份时前台可能短暂不可用。
> 前端行按钮用 `code:'download'` + `options.api`，由 `c-table-action` 取 blob 并触发保存（详见 §6.3）。

**前端 `api.js` 的方法规则**（`hooks/useApi.js` 的 `createApi`，优先级从高到低）：

1. 定义里显式写的 `method`（如 `stats: { url: '/admin/welcome', method: 'get' }`）
2. `DEFAULT_METHODS` 表：`page` / `detail` **一律 POST**（后台契约只有 POST 一种，不要改成 GET）
3. 键名本身是 `get` / `post` / `put` / `delete`
4. 其余键默认 POST

> 调用时传入的 `config` 仍可临时覆盖 method（与原实现一致）。

### 6.3 页面骨架（新增模块照此建）

```
src/views/admin/page/<模块>/
├── index.vue                # <c-grid :page-data :page-option>
└── components/page/
    ├── index.js             # pageOption：{ query, formConfig, createLoad, actions, tableConfig }
    ├── api.js               # createApi({ page, detail, post, put, delete })
    ├── form.js              # 查询表单（items）
    ├── table.js             # 列、工具栏 actions、data(params) 取数
    ├── dataSource.js        # 下拉数据源（可选）
    └── modal/add.vue        # 新增/编辑弹窗（c-form + initModal）
```

- 权限位：本工程没有权限系统，`index.js` 里的 `permission` 一律写 `{ add:true, edit:true, remove:true, ... }`（`c-table` 的工具栏/行按钮只显示 permission 里为 `true` 的 code，**漏写就整排按钮消失**）
- **`code: 'download'` 是 `c-table-action` 的保留字**：它会覆盖 `onClick`、改成「经接口取 blob 下载」并调用 `options.api`。行内按钮若只是打开/复制公开地址，**必须换别的 code**（文件模块用的是 `copy` / `edit` / `rename`）
- 文件模块不套 `modal/add.vue`：**上传按钮直接弹系统文件选择框、选完即传**（`components/page/uploadTrigger.js`，进度用顶部 message 显示），没有上传弹窗；改名才用 `modal/rename.vue`；上传逻辑本身在 `hooks/useUploadFile.js`
- **表格默认左对齐**：`c-table` 的 `useTableColumns.js` 把默认 `align`/`headerAlign` 都定为 `left`（多选、序号、操作列也一起左对齐）。个别列要居中/右对齐，在该列显式写 `align` 覆盖，不要改组件默认值
- **备份下载按钮**：`code:'download'` 是 `c-table-action` 的特判，行按钮必须提供 `options.api({ row, config })`（数据管理页就是这么接 `api.download`），写 `onClick` 无效
- 加扰字段：文章标题/正文、日记正文在库里是加扰存储，列表取数后用该行 `key` 解码（`handleDecodemultiple`），保存前用同一个 `key` 加密（`getKey()` + `handleEncodemultiple`）

### 6.4 主题

- `stores/theme.ts` 管状态（`light/dark/auto`），写 `body.className`、`data-theme-mode`、`data-vxe-ui-theme`，并给 `html` 挂 `dark` class 驱动 Element Plus 暗色变量
- `hooks/useTheme.ts` 只是组件入口（`isDark` / `toggle` / `setMode`），不依赖任何 UI 库
- `index.html` 里的**内联脚本负责防闪烁**，逻辑必须与 store 的归一化一致（改动一边就要同步另一边）
- 颜色变量集中在 `views/admin/layout/layout-theme.css`（`--app-*`，并保留 `--appwin--*` 兼容层）；前台 `app/Home.vue` 用 `useStyle` 注入同一份变量，明暗与后台共用

### 6.5 登录态

- 登录：`POST /api/user/accountVerification` → 后端下发 HttpOnly Cookie `user_token`，前端**不保存 token**
- 落盘：`sessionStorage` 的 `username` / `admin_id` / `file_upload_max_size`；勾选「记住我」时另存 `localStorage.username`
- 退出：`GET /api/user/out`（作废令牌 + 清 Cookie）→ 回 `/login`

### 6.6 组件注册

`src/components/index.ts` 的 `setupComponents(app)` **显式注册**（没有自动扫描）：`c-form` / `c-grid` / `c-table` / `c-table-action` / `c-tree` / `c-button` / `c-card-shell` / `c-markdown` / `c-markdown-preview` + 动态弹窗 `DynamicApp`。新增全局组件必须在这里挂一次。Element Plus 本体在 `main.ts` 里 `app.use(ElementPlus, { locale: zhCn })` 全量注册（图标按需显式导入）。

`c-tree` 已改为 `el-tree` 实现（`Tree/src/index.vue` + `treeUtils.ts`），不再依赖 `jquery.ztreev3`；`uuid` / `treeSetting` 等旧 props 仍保留兼容。

前台 `/app` 的文章正文也走全局 `c-markdown`（`type="view"` + `catalog-top="60px"` + `:catalog-max-depth="3"`，用于保持改造前的目录观感）；旧的 `src/views/componentsPlus/` 已整体删除，不要再往那里加文件。

后台编辑器（`c-markdown` 的 `type` 非 `view`）已接 `onUploadImg`：插图直接上传到文件模块并回填地址，用的是 `hooks/useUploadFile` 的 `uploadFile`。只接受完整地址，未配 `APP_CONFIG.file.baseUrl` 时会提示而不插入坏链接。

---

## 7. 构建要点

- **产物目录**：`build` 走 Vite 默认 `dist/`（`emptyOutDir: true` 只清空 `dist/`，`.gitignore` 已忽略）；多页插件按解析后的 `build.outDir` 把 `index.html` 复制到各路由目录
- **发布目录**：`release/` 现在只是占位（`.gitkeep`），产物统一在 `dist/`（gitignore），分发用打包好的 `dist.zip`（见 §5 红线）
- **env 替换**：`vite.plugins/envReplace.ts` 只在应用代码里替换 `process.env.*`，跳过 `node_modules`
- **多页产物**：`vite.plugins/multipage.ts` 在 `build` 后按 `index.config.ts` 为每个静态路由复制一份 `index.html`（跳过含 `:` 的动态路由）
- **分包**：`chunk-vue` / `chunk-element` / `chunk-vxe` / `chunk-md` / `chunk-echarts` / `chunk-vendor`
- **压缩**：`terser`，丢 `log/info/debug/trace`，保留 `warn/error`
- **本地接口联调**：api 仓库起 `wrangler dev`（端口 `8787`），在本工程 `.env.dev` 里写 `PROXY_TARGET = 'http://127.0.0.1:8787'`（`vite.config.ts` 用 `loadEnv()` 读它，进程环境变量仍可覆盖）
  - **没有 `PROXY_TARGET` 时**：代理 target 为空，每个 `/api` 请求都会被 Vite 代理拒绝并打印 `http proxy error: Must provide a proper URL as target`（返回 500），属预期，不要再把线上兜底加回去

---

## 8. 分支与 git

| 项 | 取值 |
|---|---|
| 当前分支 | `main`（`feature/arch-refactor` 已于 2026-11-29 回流后删除，本地只剩 `main`） |
| 基线分支 | `main` |
| 远程 | `origin` → `https://github.com/myhome-git/cloudflare-myblog.git` |
| 集成分支 / MR 目标 | `main`（2026-11-29 已用 `--no-ff` 合入并推送，`origin/main` = 合并提交） |
| `release/` | **占位**：只剩 `.gitkeep`；产物在 `dist/`（gitignore），对外分发用 `dist.zip` |

> 通用流程见 `D:\ai-worker-docs\git工作流.md`。**没有明确集成分支前，不要自行假设 MR 目标。**

### 配套接口仓库

| 项 | 取值 |
|---|---|
| 仓库根 | `D:\projects\cloudflare-myblog-api` |
| 当前分支 | `main`（本地无 `feature/arch-refactor`） |
| 构建 | `npm run build` → `release/index.js`（esbuild 单文件） |
| 发布 | **手动**：Cloudflare 网页 → Worker → 编辑代码 → 粘贴/上传 `release/index.js` → 部署（仓库不提供 deploy 脚本） |
| 本地 | `npm run dev`（wrangler，`127.0.0.1:8787`）；本地 D1 状态在 `.wrangler/state/` |
| 质量门 | `npm run lint`、`npm test`（119 项）、`npm run check:schema` |

---

## 9. 改前必做 / 改后必验

**改前三件事**

1. `git status --porcelain` —— 确认工作区状态（`dist/` 被忽略；改完源码要重新 `npm run build` 并把 `dist/` 重新打包成分发的 `dist.zip`）
2. `git log --oneline -5` —— 看最近在改什么
3. `npm run lint` —— 拿基线

> 已知基线：`npm run lint` 当前 **0 error**（约 46 warning，均为历史 `no-explicit-any`，不阻塞构建）。

**改完至少验到**

| 改了什么 | 至少验到 |
|---|---|
| 页面 / 组件 | `npm run dev` 能起、目标页能进、控制台无新报错 |
| 路由 / 菜单 | 登录 → `/admin` → 目标路由可直达、刷新不 404 |
| 接口契约 | 本地 `wrangler dev` + `PROXY_TARGET` 下，目标列表 / 详情 / 删除返回 200 |
| 构建配置 / 依赖 | `npm run build` 通过，且 chunk 分组未变（对比 `dist/assets` 文件名前缀） |
| 主题 | 明暗切换后侧栏 / 卡片 / 表格 / 弹窗都跟随，刷新不闪白 |
| 文件上传 / 文件管理 | 本地 `wrangler dev` 下 `/admin/files/upload` 返回 200、列表能看到记录；删除后 `tb_files` 记录消失且（无其他引用时）R2 对象同步删除；未配 `APP_CONFIG.file.baseUrl` 时页面提示「未配置公开域名」而不报错 |
| 编辑器插图 | 后台文章编辑里插图 → 文件出现在「文件管理」列表、正文里插入的是完整地址（需 `APP_CONFIG.file.baseUrl`） |
| 备份 / 下载 | 本地 `wrangler dev` 下备份列表能出；`GET /admin/database/download?id=` 返回 200 且响应头带 `Content-Disposition: <备份名>.sql`（接口侧需配 `APP_CONFIG.backup` 三项才会真正生成备份） |
| 接口配置 | 改完 `APP_CONFIG` 后：登录接口仍 200 且返回 `file_upload_max_size`；JSON 写错时应看到 500「APP_CONFIG 不是合法 JSON」（属预期，说明报错没被吞） |
| 表格对齐 | 任意列表页刷新后表头与单元格均左对齐（多选/序号/操作列同）；若某列仍居中，检查该列是否显式写了 `align` |

> 验不过就停手报告，不要"再改改看"（铁律八）。

---

## 10. 环境特殊处置

本机若启用透明加密 / 代理 / 专有工具链，见 `D:\ai-worker-docs\templates\工程模板\环境特殊处置\`（按需复制过来）。
加密环境下的读源码 / 还原明文 / 安全写文件，用该目录下的脚本与文档。

---

## 11. 还没确认的事（别当成事实用）

| 项 | 状态 |
|---|---|
| ~~集成分支 / MR 目标~~ | 已确认 `main`（2026-11-29 合并），此项关闭 |
| ~~前台 `/app` 是否迁到后台 `useRequest`~~ | 2026-12-25 已统一：前后台都走 `hooks/useApi` + `hooks/useRequest`，`utils/request.js` 已删除 |
| 前台 Markdown | 走全局 `c-markdown`（`type="view"`），编辑器插图走 `hooks/useUploadFile` |
| i18n / 按钮权限 / 动态路由 / 路由时间戳守卫 | 本轮按决定**未移植**（接口侧无角色与菜单数据）；后续是否补待定 |
| 备份下载 / 数据库恢复 | **下载已实现**（接口 `GET /api/admin/database/download` + 数据管理页行按钮）；**恢复仍未移植**，需用 Cloudflare 面板手动导入 SQL |
| 文件模块的 `APP_CONFIG.file.baseUrl` | 接口侧尚未配置（R2 桶的公开域名未定）。当前列表里只有相对路径，点「打开/复制」会提示；桶建好、配该字段后无需改代码即生效 |
| 真实 R2 分片直传 | 2026-11-29 已用**线上同款签名代码 + 真实凭据**跑通 `init → part PUT → complete → GET 校验 → DELETE`（均 200/204，读回内容一致）；**但桶的 CORS 尚未配置**，浏览器直传仍会在预检阶段被拦（需在桶上配 CORS，并把 `ETag` 放进 `ExposeHeaders`） |
| 前台 `/app` 的样式体系 | 已改用与后台同一套 `--app-*` 主题变量（`app/Home.vue` 注入 `layout-theme.css`），明暗切换前后台同步 |