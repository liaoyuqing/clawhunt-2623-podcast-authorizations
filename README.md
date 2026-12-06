# 播客栏目工作台 · 嘉宾授权书管理页

面向商务会员空间平台「创始人播客栏目」模块的嘉宾授权书管理页面：列表筛选、临期警示、详情抽屉、授权书上传/替换、范围与期限编辑、签名链接下载、带原因的二次确认撤销。

- 前端栈：React 18 + TypeScript + Vite + TDesign React
- 数据层：本仓库内置 mock API（15 条虚构授权记录），无真实后端依赖
- 权限：模拟 S2-IAM 的三个角色（`podcast_admin` / `podcast_editor` / `podcast_viewer`），按权限点控制下载、撤销、编辑、上传入口
- 测试：Vitest + Testing Library，6 个测试文件 28 条用例

## 快速开始

要求 Node.js 20 及以上（开发使用 Node 26 验证）。

```powershell
npm install
npm run dev        # 本地开发，按终端输出的地址访问
npm test           # 运行全部单元/组件测试
npm run typecheck  # 仅类型检查
npm run build      # 类型检查 + 生产构建，产物在 dist/
npm run preview    # 预览生产构建，按终端输出的地址访问
```

截图脚本需要先启动预览服务，再把预览地址通过环境变量传入（脚本不把地址写死）：

```powershell
$env:CAPTURE_BASE_URL="<npm run preview 输出的访问地址>"
npm run shots
```

脚本会用 Playwright 打开页面，逐个筛选条件截图，并把实测到的行数、按钮数写入 `docs/checks/ac-states.log`。

## 测试结果（真实输出）

执行 `npm test`（即 `vitest run`）的真实输出，原始日志见 [docs/checks/test-vitest.log](docs/checks/test-vitest.log)：

```text
RUN  v3.2.7 <repo>

 ✓ src/lib/authorization.test.ts > 到期计算 > 按自然日计算剩余天数，当天到期为 0 2ms
 ✓ src/lib/authorization.test.ts > 到期计算 > 仅已签署且在 30 天内到期的记录需要警示 1ms
 ✓ src/lib/authorization.test.ts > 列表筛选 > 状态筛选四态各自生效 1ms
 ✓ src/lib/authorization.test.ts > 列表筛选 > 30 天内到期筛选只保留已签署的临期记录 0ms
 ✓ src/lib/authorization.test.ts > 列表筛选 > 渠道筛选可与状态、临期组合 0ms
 ✓ src/lib/authorization.test.ts > 关联节目 > 只统计已发布节目 0ms
 ✓ src/mock/data.test.ts > mock 数据 > 共 15 条虚构授权记录 3ms
 ✓ src/mock/data.test.ts > mock 数据 > 覆盖 draft / signed / revoked / expired 四种状态 2ms
 ✓ src/mock/data.test.ts > mock 数据 > 30 天内到期的已签署记录恰好 3 条 1ms
 ✓ src/mock/data.test.ts > mock 数据 > 包含所属企业为空的嘉宾与三种授权范围标签 1ms
 ✓ src/mock/data.test.ts > mock 数据 > 已撤销记录带撤销原因，且其已发布节目自动下架 1ms
 ✓ src/mock/api.test.ts > mock API > 按状态筛选返回对应记录 107ms
 ✓ src/mock/api.test.ts > mock API > 拒绝非 PDF / JPG 的授权书 3ms
 ✓ src/mock/api.test.ts > mock API > 拒绝超过 10MB 的授权书 10ms
 ✓ src/mock/api.test.ts > mock API > 接受 10MB 以内的 PDF 并替换文件 97ms
 ✓ src/mock/api.test.ts > mock API > 撤销必须带原因，且撤销后已发布节目自动下架 107ms
 ✓ src/mock/api.test.ts > mock API > 保存范围与期限时校验日期顺序 193ms
 ✓ src/mock/api.test.ts > mock API > 生成带有效期的签名下载链接 75ms
 ✓ src/mock/api.test.ts > mock API > 没有扫描件时下载报错 76ms
 ✓ src/pages/filters.test.tsx > 列表筛选与警示色（AC1） > 默认展示全部 15 条 633ms
 ✓ src/pages/permissions.test.tsx > 角色权限（AC3） > podcast_viewer 看不到下载与撤销按钮 920ms
 ✓ src/pages/filters.test.tsx > 列表筛选与警示色（AC1） > 勾选「30 天内到期」后只剩 3 条已签署记录 452ms
 ✓ src/pages/filters.test.tsx > 列表筛选与警示色（AC1） > 30 天内到期的行带警示样式，非临期行不带 235ms
 ✓ src/pages/permissions.test.tsx > 角色权限（AC3） > podcast_editor 可见下载、撤销与编辑入口 389ms
 ✓ src/pages/permissions.test.tsx > 角色权限（AC3） > podcast_admin 同样可见下载与撤销入口 399ms
 ✓ src/pages/revoke-flow.test.tsx > 撤销授权：原因必填 + 二次确认（AC2） > 未填原因点击下一步不发请求，仅填原因也不发请求，二次确认后才调用撤销接口 1624ms
 ✓ src/pages/revoke-flow.test.tsx > 撤销授权：原因必填 + 二次确认（AC2） > 二次确认弹窗点「返回修改」不会发请求 936ms
 ✓ src/pages/revoke-flow.test.tsx > 撤销授权：原因必填 + 二次确认（AC2） > 撤销成功后状态变为已撤销，并记录原因 1162ms

 Test Files  6 passed (6)
      Tests  28 passed (28)
   Start at  20:47:40
   Duration  35.36s (transform 10.31s, setup 3.06s, collect 72.45s, tests 7.45s, environment 7.67s, prepare 1.70s)
```

构建（`npm run build`：`tsc --noEmit && vite build`）退出码 0，原始日志见 [docs/checks/build.log](docs/checks/build.log)：

```text
vite v7.3.8 building client environment for production...
transforming...
✓ 3901 modules transformed.
dist/index.html                   0.43 kB │ gzip:   0.33 kB
dist/assets/index-*.css         281.36 kB │ gzip:  30.67 kB
dist/assets/index-*.js          863.80 kB │ gzip: 255.06 kB
✓ built in 35.58s
```

## 页面与截图

截图均为 Playwright 对真实构建产物（`npm run build` + `npm run preview`）的实拍，不是设计稿。

| 截图 | 内容 |
| --- | --- |
| [ac1-list-all.png](docs/screenshots/ac1-list-all.png) | 默认列表：全部 15 条，三条已签署记录整行警示色 |
| [ac1-status-draft.png](docs/screenshots/ac1-status-draft.png) | 状态筛选=草稿，4 条 |
| [ac1-status-signed.png](docs/screenshots/ac1-status-signed.png) | 状态筛选=已签署，6 条 |
| [ac1-status-revoked.png](docs/screenshots/ac1-status-revoked.png) | 状态筛选=已撤销，3 条 |
| [ac1-status-expired.png](docs/screenshots/ac1-status-expired.png) | 状态筛选=已过期，2 条 |
| [ac1-expiring-30d.png](docs/screenshots/ac1-expiring-30d.png) | 勾选「30 天内到期」，3 条临期记录，整行警示色 + 剩余天数 |
| [drawer-detail.png](docs/screenshots/drawer-detail.png) | 详情抽屉：授权信息、扫描件、关联节目、下载与撤销入口 |
| [drawer-revoke-reason.png](docs/screenshots/drawer-revoke-reason.png) | 撤销第一步：必填原因，提示「撤销后相关已发布节目会自动下架」 |
| [drawer-revoke-confirm.png](docs/screenshots/drawer-revoke-confirm.png) | 撤销第二步：二次确认，展示受影响已发布节目数 |
| [ac3-viewer-role.png](docs/screenshots/ac3-viewer-role.png) | podcast_viewer 角色：抽屉内无下载、撤销、编辑、上传入口 |

## 功能说明

### 列表

列为：嘉宾显示名、所属企业（可为空，展示「个人嘉宾」）、授权范围（声音 / 肖像 / 节目 三个标签）、使用渠道、有效期、状态、关联节目数、操作。状态用不同颜色的标签区分草稿 / 已签署 / 已撤销 / 已过期。

筛选条件：状态（全部 + 四态）、30 天内到期、使用渠道（全部 + 四种渠道），可组合使用，右上角实时显示「当前筛选 N 条 / 全部 15 条」。

临期规则：仅「已签署」且到期日在今天起 30 天内（含今天）的记录判为临期；这类行整行加警示底色与左侧色条，有效期列显示「警示：剩余 N 天到期」。已过期、已撤销、草稿不参与临期判定，避免把已失效数据误报成临期。

### 详情抽屉

- 授权信息：范围、有效期、渠道、关联节目数；`podcast_editor` / `podcast_admin` 可切换到编辑态，改授权范围（复选）与起止日期（日期选择器），保存前校验起始日期不得晚于到期日期、范围至少保留一项。
- 授权书扫描件：展示文件名、类型、大小、上传日期；支持上传或替换，前端校验仅 PDF / JPG 且不超过 10MB，超限或类型不符会提示并拒绝。
- 关联节目：列出关联节目标题与发布状态；已撤销记录中由撤销自动下架的节目会标注「撤销后自动下架」。
- 下载授权书：点击后调用签名链接接口，弹窗展示带有效期（900 秒）的临时地址。
- 撤销授权：仅「已签署」记录显示入口。

### 撤销流程（AC2 对应实现）

1. 点击「撤销授权」打开原因弹窗，正文固定提示「撤销后相关已发布节目会自动下架」；原因为空时点「下一步」只显示「请填写撤销原因」，不调用任何接口。
2. 填写原因后进入「二次确认」弹窗，展示嘉宾姓名、撤销原因与将被自动下架的已发布节目数；此步骤仍未发出请求。
3. 只有第二次点击「确认撤销」才调用 `revokeAuthorization`；成功后列表状态变为「已撤销」，mock 中该嘉宾的已发布节目被置为下架。点「返回修改」或「取消」均不产生请求。

单元测试用 mock 调用日志断言了这三个节点（0 次 → 0 次 → 1 次，且原因原文一致）。

### 角色与权限（AC3 对应实现）

权限来自 `src/mock/iam.ts` 的权限点，页面不直接判断角色名：

| 角色 | 读取 | 下载 | 编辑 | 撤销 |
| --- | --- | --- | --- | --- |
| podcast_admin | 是 | 是 | 是 | 是 |
| podcast_editor | 是 | 是 | 是 | 是 |
| podcast_viewer | 是 | 否 | 否 | 否 |

`podcast_viewer` 打开抽屉时只显示信息与「关闭」，不渲染下载、撤销、编辑、上传按钮，并给出只读提示。顶部可切换模拟角色，也支持地址栏 `?role=podcast_viewer` 直接进入，便于验收截图。

## Mock 数据

`src/mock/data.ts` 内置 15 条虚构授权记录，覆盖 4 种状态：draft 4 条、signed 6 条、revoked 3 条、expired 2 条。其中 3 条已签署记录分别在 9 / 18 / 27 天后到期，用于「30 天内到期」演示；日期以页面加载当天为基准生成，任何一天运行都能看到临期数据。嘉宾姓名、企业名均为虚构，不含真实个人信息或企业信息；企业字段有 2 条为空，用于验证「所属企业可空」。

## 接口契约与对接点

页面只通过 `src/mock/api.ts` 取数，接入真实后端时按同名函数替换实现即可，组件层无需改动：

| 函数 | 用途 | 真实对接点 |
| --- | --- | --- |
| `listAuthorizations(filters)` | 列表与筛选 | `GET /podcast/authorizations?status=&expiring_within_days=30&channel=` |
| `getAuthorization(id)` | 详情 | `GET /podcast/authorizations/{id}` |
| `updateAuthorization(id, patch)` | 编辑范围与期限 | `PATCH /podcast/authorizations/{id}` |
| `uploadAgreement(id, file)` | 上传/替换扫描件 | 对象存储预签名上传 + `PUT /podcast/authorizations/{id}/agreement` |
| `requestSignedDownloadLink(id)` | 下载签名链接 | `POST /podcast/authorizations/{id}/download-link` |
| `revokeAuthorization(id, reason)` | 撤销 | `POST /podcast/authorizations/{id}/revoke`，body 含 `reason` |

身份与权限对接 S2-IAM：真实环境用登录态返回的用户与权限点替换 `src/mock/iam.ts` 的 `getSession`，权限点名称保持 `podcast.authorization.read/download/edit/revoke`。撤销后节目自动下架由后端编排，前端只负责提示与刷新。

## 目录结构

```text
src/
  App.tsx                         应用外壳与角色切换
  pages/PodcastAuthorizations.tsx 列表页（筛选、表格、抽屉、弹窗编排）
  components/AuthorizationDrawer.tsx      详情抽屉
  components/RevokeAuthorizationDialog.tsx 两步撤销弹窗
  lib/authorization.ts            筛选与临期计算
  mock/data.ts                    15 条虚构数据
  mock/api.ts                     mock API 与调用日志
  mock/iam.ts                     S2-IAM 接口桩
  pages/*.test.tsx                页面级测试（AC1/AC2/AC3）
  mock/*.test.ts                  数据与接口测试
scripts/capture-screenshots.mjs   Playwright 截图与 AC 状态日志
docs/screenshots/                 10 张实拍截图
docs/checks/                      测试日志、构建日志、AC 状态文本日志
```

## 验收对照

| AC | 证据 |
| --- | --- |
| AC1：4 种状态筛选与「30 天内到期」筛选结果各一张截图 | 5 张截图见上表；`docs/checks/ac-states.log` 记录每次筛选的摘要与表格行数（4 / 6 / 3 / 2 / 3 行）；`src/pages/filters.test.tsx` 另有临期警示样式断言 |
| AC2：撤销必须填写原因并二次确认后才发请求（单测） | `src/pages/revoke-flow.test.tsx` 3 条用例：空原因不发请求、仅填原因未确认不发请求、二次确认后调用 1 次且原因一致；另有用例覆盖「返回修改」不发请求 |
| AC3：podcast_viewer 看不到下载与撤销按钮 | `src/pages/permissions.test.tsx` 断言 download/revoke/edit/upload 按钮均不存在且显示只读提示；`ac3-viewer-role.png` 为同一状态的真实截图 |

## 已知边界

- 仅前端与 mock 数据，没有真实后端、对象存储与文件解析；上传只做类型与大小校验并保存元数据，不会真正上传二进制。
- 签名下载地址由 mock 生成（示例域名，不可实际下载），真实实现应后端签发有时效的存储地址。
- 「撤销后节目自动下架」在前端 mock 中体现为把已发布节目置为下架并打标；真实环境的下架编排属于后端职责。
- 未接入真实 S2-IAM、审计日志与国际化；角色切换是验收演示用开关，真实环境应移除。
- 列表为一次性加载 15 条，未做服务端分页与排序；接入真实数据时需要补分页参数。
- 构建产物单个 JS chunk 约 864KB（TDesign 全量引入），生产环境可按需按需拆包，本单未做优化。
