# 《软件工程导论》课程思政智能教学辅助平台
## 第 4 阶段开发文档：前端可用界面与联调实现规范（Phase 4 Frontend Usable UI & Integration）

> 文档阶段：Phase 4 / Frontend Usable UI & Integration  
> 适用范围：MVP 首版前端与前后端联调阶段  
> 适用对象：前端开发、后端联调负责人、测试、产品验收人员  
> 上游依据：Phase 1 正式方案设计、Phase 2 仓库初始化结果、Phase 3 后端核心能力实现规范  
> 当前目标：在后端核心链路已基本具备的前提下，完成学生端、教师端、管理员端“可登录、可操作、可联调、可验收”的前端界面基线。

---

# 1. 文档目标

本文件用于指导第 4 阶段的实际开发，重点解决以下问题：

1. 前端哪些页面必须优先完成，哪些能力可以占位
2. 如何将学生端、教师端、管理员端统一纳入一个可维护的 React 工程
3. 如何把 Phase 3 已完成的后端接口稳定接入前端
4. 前端如何正确表达资源审核、匿名问卷、问答引用、权限控制等关键业务约束
5. 前端在联调阶段如何处理 loading、empty、error、timeout、forbidden、offline 等状态
6. 哪些页面必须做到“可用”，哪些页面只需完成 MVP 壳层
7. Phase 4 的验收标准是什么

本阶段不是重新做产品设计，也不是直接进入 Phase 5 的完整 RAG 强化，而是把“已有后端能力”变成“用户可实际使用的界面与闭环”。

---

# 2. 第 4 阶段范围定义

根据已冻结的开发流程，第 4 阶段的目标是：

**完成前端可用界面，并实现前后端联调可跑通。**

这里的“可用”不是视觉精修，也不是做成大而全平台，而是至少满足以下标准：

1. 用户可登录并进入对应角色工作区
2. 学生可完成课程学习、资源查看、问卷填写、智能问答、学习记录查看
3. 教师可完成资源上传与管理、问卷管理、基础分析查看、问答记录查看
4. 管理员可完成用户管理、课程配置、资源审核、日志查看、系统状态查看
5. 前端能够正确调用 Java 主后端，不直接调用 Python AI 服务
6. 聊天回答、引用、无依据、超范围、失败等状态都能被正确呈现
7. 中文页面文本、表单、问卷、资源标题在联调中不乱码

本阶段不要求：

- 视觉品牌化精修
- 大规模图表优化
- 复杂拖拽编辑器
- 实时 WebSocket 对话
- 富文本复杂排版器
- 完整向量检索诊断页
- 高级筛选器的全部组合态
- 极致性能优化

---

# 3. 上位执行约束

## 3.1 技术约束

- Frontend：React 18 + TypeScript + Vite + Ant Design
- 路由：React Router
- 请求层：Axios
- 状态管理：Zustand 或等价轻量方案
- 表单：Ant Design Form
- 构建目标：可在 Windows 开发环境与 Windows Server 部署链路中稳定工作

## 3.2 架构约束

- 前端只能调用 Spring Boot 主后端 API
- 前端不得直接调用 Python AI 服务
- 页面权限必须先看角色，再看课程/班级范围
- 页面行为必须遵守后端状态机，不允许前端自行伪造业务状态

## 3.3 编码与文本约束

- 所有前端源码、配置、i18n 资源、Mock JSON、测试数据统一 UTF-8
- 中文展示文本允许存在于前端 i18n 或 message 资源中
- API 字段名保持英文，不允许混入中文 key
- 组件命名、路由名、store 名、hook 名全部使用英文
- 页面内中文文案不能与接口 contract 耦死，必须尽量通过字典或配置映射

## 3.4 业务硬约束

1. 资源只有在 `reviewStatus=APPROVED` 且 `processingStatus=SUCCESS` 时，学生端问答检索才可使用
2. `PROCESSING` / `FAILED` 资源不能被当作已可问答资源使用
3. 匿名问卷不是“无用户”，而是前端查询结果中对教师/课程管理员进行身份隐藏
4. `SUCCESS` 的问答必须展示至少 1 条引用
5. `NO_EVIDENCE`、`OUT_OF_SCOPE`、`FAILED` 必须分别展示不同提示
6. 教师支持多班级绑定，因此前端筛选器、工作台顶部上下文必须支持课程-班级切换

---

# 4. 第 4 阶段默认前端工程决策

如无更高优先级冲突，本阶段默认采用以下前端方案：

## 4.1 工程结构

采用单前端工程承载三类角色视图：

- 学生端（student）
- 教师端（teacher）
- 管理员端（admin）

使用统一登录页，登录后按角色与默认入口路由跳转。

## 4.2 路由组织方式

采用“公共路由 + 角色路由 + 受保护路由”的分层设计：

- public routes：登录、403、404
- protected routes：需要登录
- role routes：按 `STUDENT / TEACHER / COURSE_ADMIN / SYS_ADMIN` 划分入口

## 4.3 页面实现策略

优先完成“列表页 + 详情页 + 操作弹窗/抽屉 + 基础筛选 + 表单提交”的成熟企业后台模式，不引入过度炫技交互。

## 4.4 状态管理策略

前端状态分为四层：

1. session/auth state：token、currentUser、role、availableScopes
2. app context state：当前课程、当前班级、当前学期/章节等上下文
3. page query state：列表筛选、分页、排序、搜索词
4. temporary UI state：modal、drawer、upload progress、message sending

## 4.5 i18n 策略

MVP 默认主语言为中文，但从 Phase 4 起建立资源文件结构，后续可扩为中英双语：

- `src/locales/zh-CN/*.ts`
- `src/locales/en-US/*.ts`（可先占位）

## 4.6 API 封装策略

统一建立：

- axios instance
- request interceptor
- response interceptor
- error mapper
- typed API module
- business hook

避免在页面中直接散落裸 `axios.get/post`。

---

# 5. Phase 4 总体交付物

本阶段必须交付以下内容：

1. 可运行的前端工程
2. 登录鉴权与角色路由守卫
3. 学生端可用页面集合
4. 教师端可用页面集合
5. 管理员端可用页面集合
6. 全局 Layout、菜单、面包屑、错误页、空态、加载态
7. 与 Phase 3 后端接口的稳定联调
8. 前端环境配置与 API base URL 配置
9. 最小前端测试与联调验收脚本/说明

---

# 6. 前端信息架构与路由设计

## 6.1 顶层路由

```text
/
├── /login
├── /403
├── /404
├── /student
│   ├── /home
│   ├── /sections
│   ├── /sections/:sectionId
│   ├── /resources/:resourceId
│   ├── /surveys
│   ├── /surveys/:surveyId
│   ├── /chat
│   ├── /chat/:sessionId
│   └── /learning-records
├── /teacher
│   ├── /dashboard
│   ├── /resources
│   ├── /resources/upload
│   ├── /resources/:resourceId
│   ├── /surveys
│   ├── /surveys/create
│   ├── /surveys/:surveyId/edit
│   ├── /analytics
│   ├── /chat-records
│   └── /profile
└── /admin
    ├── /users
    ├── /courses
    ├── /reviews
    ├── /audit
    ├── /api-status
    ├── /system-health
    └── /profile
```

## 6.2 菜单与导航要求

### 学生端
- 首页
- 课程学习
- 问卷
- 智能问答
- 学习记录

### 教师端
- 工作台
- 资源管理
- 上传资源
- 问卷管理
- 学习分析
- 问答记录

### 管理员端
- 用户管理
- 课程配置
- 内容审核
- 系统日志
- API 状态
- 系统健康

## 6.3 路由守卫要求

1. 未登录统一跳转 `/login`
2. 已登录但角色不匹配，跳转 `/403`
3. 登录成功后按角色进入默认页：
   - 学生 -> `/student/home`
   - 教师 -> `/teacher/dashboard`
   - 课程管理员 / 系统管理员 -> `/admin/reviews` 或 `/admin/users`
4. 当用户具备多个角色时，以后端返回的默认角色或最近一次选择为准

---

# 7. 页面级开发清单

## 7.1 学生端

### 7.1.1 登录页
目标：
- 用户名/密码登录
- 登录成功写入 token、当前用户、角色信息
- 跳转对应首页

必须具备：
- 表单校验
- 登录中 loading
- 登录失败错误提示
- 记住登录状态（本地存储或 session 持久化）

### 7.1.2 课程首页
目标：
- 展示当前课程简介、学习入口、最近资源、待完成问卷、最近问答记录

必须具备：
- 课程上下文显示
- 快速入口卡片
- 待办信息
- 空态提示

### 7.1.3 章节学习页
目标：
- 展示章节树、章节资源列表、章节简介
- 支持切换章节查看资源

必须具备：
- 左侧章节树或顶部章节 tabs
- 右侧资源列表
- 资源状态标签
- 仅显示学生可见资源

### 7.1.4 资源详情与预览页
目标：
- 查看资源元数据、摘要、章节预览、下载入口

必须具备：
- 标题、上传者、更新时间、所属章节
- `allowDownload=true` 时展示下载按钮
- 禁止下载时展示“仅支持在线摘要/章节预览”
- 预览不可用时展示兜底空态

### 7.1.5 问卷列表与填写页
目标：
- 查看可填写问卷
- 完成提交

必须具备：
- 问卷状态展示（PUBLISHED/CLOSED）
- 题目渲染（单选、多选、文本）
- 必填校验
- 提交确认
- 提交成功页或提交结果提示
- 已提交问卷应禁止重复提交

### 7.1.6 智能问答页
目标：
- 创建会话、发送问题、查看回答与引用

必须具备：
- 会话列表
- 对话区
- 消息发送框
- 问答状态差异化呈现：
  - `SUCCESS`：显示回答与引用卡片
  - `NO_EVIDENCE`：显示无依据提示
  - `OUT_OF_SCOPE`：显示超出课程范围提示
  - `FAILED`：显示系统失败提示
- 发送中 loading
- 引用展开查看
- 错误重试

### 7.1.7 学习记录页
目标：
- 展示资源学习、下载、问卷、问答等个人行为记录

必须具备：
- 时间筛选
- 记录类型筛选
- 列表分页
- 空态

## 7.2 教师端

### 7.2.1 教师工作台
目标：
- 展示资源数量、待审核情况、问卷情况、学生活跃概览、最近问答问题摘要

必须具备：
- 顶部课程-班级切换器
- 核心统计卡片
- 最近动态区

### 7.2.2 资源上传页
目标：
- 上传课程资源并填写元数据

必须具备：
- 文件上传
- 章节选择
- 标题、摘要、标签表单
- 下载权限开关
- 上传成功提示
- 上传失败错误提示

### 7.2.3 资源管理页
目标：
- 查询、筛选、查看、编辑自己的资源

必须具备：
- 列表 + 筛选器
- 状态列（reviewStatus / processingStatus）
- 详情跳转
- 未审核资源删除/编辑
- 审核结果显示
- 失败资源重处理按钮（视权限）

### 7.2.4 问卷管理页
目标：
- 创建、编辑、发布、关闭问卷

必须具备：
- 问卷列表
- 创建/编辑表单
- 匿名开关
- 状态流转按钮
- 预览问卷功能
- 发布确认

### 7.2.5 学习分析页
目标：
- 查看学生总体学习表现与基础统计

MVP 要求：
- 先完成列表+卡片级统计
- 不要求复杂图表库堆叠

必须具备：
- 资源使用热度
- 问卷完成率
- 高频问题列表
- 薄弱章节提示（可先占位）

### 7.2.6 问答记录查看页
目标：
- 查看学生问答记录，支持按时间、课程、班级、命中状态筛选

必须具备：
- 问题列表
- 回答状态标签
- 引用查看入口
- 仅在权限范围内可见

## 7.3 管理员端

### 7.3.1 用户管理页
目标：
- 查询、新增、编辑、启停用户

必须具备：
- 列表 + 搜索
- 角色展示
- 状态切换
- 用户表单弹窗/抽屉

### 7.3.2 课程配置页
目标：
- 管理课程、班级、章节、教师绑定关系

必须具备：
- 课程列表
- 班级列表
- 章节树管理
- 教师-课程-班级绑定关系管理

### 7.3.3 内容审核页
目标：
- 审核教师上传资源

必须具备：
- 待审核列表
- 资源摘要/元数据查看
- 审核通过/驳回
- 驳回原因输入
- 重复提交保护

### 7.3.4 系统日志页
目标：
- 查看操作日志、错误日志、问答日志

必须具备：
- 类型筛选
- 时间筛选
- requestId 搜索
- 详情查看抽屉

### 7.3.5 API 状态页
目标：
- 查看 Java API、AI Service、数据库等状态

必须具备：
- 状态卡片
- 最近检查时间
- 错误提示

### 7.3.6 系统健康页
目标：
- 展示系统版本、部署环境、初始化状态等基础信息

必须具备：
- 环境状态展示
- 初始化检查结果
- 基础配置状态（只查看，不允许修改）

---

# 8. 前端模块划分

建议在 `src/` 下按以下结构组织：

```text
src/
├── app/
│   ├── router/
│   ├── providers/
│   └── store/
├── api/
│   ├── client.ts
│   ├── auth.ts
│   ├── course.ts
│   ├── resource.ts
│   ├── survey.ts
│   ├── chat.ts
│   ├── review.ts
│   ├── analytics.ts
│   ├── audit.ts
│   └── system.ts
├── components/
│   ├── common/
│   ├── layout/
│   ├── tables/
│   ├── forms/
│   ├── upload/
│   ├── preview/
│   ├── survey/
│   ├── chat/
│   └── status/
├── hooks/
│   ├── useAuth.ts
│   ├── usePermission.ts
│   ├── useCourseScope.ts
│   └── useRequest.ts
├── pages/
│   ├── login/
│   ├── student/
│   ├── teacher/
│   ├── admin/
│   ├── error/
│   └── profile/
├── stores/
│   ├── authStore.ts
│   ├── appContextStore.ts
│   └── uiStore.ts
├── locales/
│   ├── zh-CN/
│   └── en-US/
├── types/
├── utils/
├── constants/
└── styles/
```

模块职责：

- `api/`：统一请求封装与 typed API
- `stores/`：全局状态
- `hooks/`：业务复用逻辑
- `components/`：复用 UI 组件
- `pages/`：路由页面
- `locales/`：中英文资源

---

# 9. 前后端接口接入规范

## 9.1 接口分层原则

前端只对接 Java 主后端。API 需按业务域封装：

- auth api
- course api
- resource api
- survey api
- chat api
- review api
- analytics api
- audit api
- system api

## 9.2 必接核心接口

### 认证
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`

### 学生学习
- `GET /api/v1/courses/current`
- `GET /api/v1/sections`
- `GET /api/v1/sections/{id}`
- `GET /api/v1/documents/{id}`
- `GET /api/v1/documents/{id}/preview`
- `GET /api/v1/documents/{id}/download`

### 问卷
- `GET /api/v1/surveys`
- `GET /api/v1/surveys/{id}`
- `POST /api/v1/surveys/{id}/submit`
- `GET /api/v1/surveys/{id}/statistics`

### 聊天
- `POST /api/v1/chat/sessions`
- `GET /api/v1/chat/sessions`
- `GET /api/v1/chat/sessions/{id}/history`
- `POST /api/v1/chat/sessions/{id}/messages`
- `GET /api/v1/chat/messages/{assistantMessageId}/citations`

### 教师资源
- `POST /api/v1/documents/upload`
- `GET /api/v1/documents`
- `PUT /api/v1/documents/{id}`
- `DELETE /api/v1/documents/{id}`
- `POST /api/v1/documents/{id}/reprocess`

### 审核
- `GET /api/v1/reviews/pending`
- `POST /api/v1/reviews/{documentId}/approve`
- `POST /api/v1/reviews/{documentId}/reject`

### 管理与系统
- `GET /api/v1/users`
- `POST /api/v1/users`
- `PUT /api/v1/users/{id}`
- `GET /api/v1/courses`
- `GET /api/v1/audit/operations`
- `GET /api/v1/audit/errors`
- `GET /api/v1/system/health`
- `GET /api/v1/system/ai-status`

## 9.3 通用响应处理要求

前端必须统一处理：

- 200 成功
- 400 参数错误
- 401 未登录/登录失效
- 403 无权限
- 404 资源不存在
- 409 状态冲突/重复提交
- 422 业务校验失败
- 500 服务异常
- 网关/网络错误

处理规则：

1. 401：清理会话并跳转登录页
2. 403：跳转 403 页或弹出权限提示
3. 409：保留页面状态并提示“数据状态已变化，请刷新后重试”
4. 500：展示统一错误提示，不暴露后端堆栈
5. 网络超时：展示“请求超时，请稍后重试”

---

# 10. 关键页面联调规则

## 10.1 资源页联调规则

1. 资源列表必须展示审核状态与处理状态
2. 学生端只显示可见资源
3. 资源详情页中的下载按钮必须受 `allowDownload` 控制
4. 教师端上传成功后，列表应立即出现 `PENDING + NOT_PROCESSED` 资源
5. 管理员审核通过后，前端应能看到状态从 `PENDING` 切换为 `APPROVED`
6. 若 AI 处理回写成功，前端应展示 `SUCCESS`
7. 若 AI 处理失败，前端应展示 `FAILED` 与可读提示

## 10.2 问卷页联调规则

1. 仅 `PUBLISHED` 问卷可提交
2. 已提交问卷再次进入时，应显示“已提交”状态
3. 匿名问卷在教师统计页中不显示学生身份字段
4. 问卷关闭后，前端必须禁止继续提交

## 10.3 聊天页联调规则

1. 发送消息前必须已选定课程上下文
2. 发送后先显示用户消息，再显示 assistant loading 占位
3. 收到 `SUCCESS`：展示回答正文 + 引用区
4. 收到 `NO_EVIDENCE`：展示“当前知识库未检索到足够依据”
5. 收到 `OUT_OF_SCOPE`：展示“当前问题超出本课程知识范围”
6. 收到 `FAILED`：展示“系统处理失败，请稍后重试”
7. `SUCCESS` 但无引用数据时，前端应按异常状态处理并记录前端日志

---

# 11. 通用 UI 状态规范

每个关键页面必须覆盖以下状态：

1. Initial：首次加载前
2. Loading：骨架屏或 Spin
3. Empty：无数据
4. Error：请求失败
5. Forbidden：无权限
6. Offline/Timeout：网络问题
7. Success：正常显示

统一要求：

- 列表页优先使用表格空态与重试按钮
- 详情页优先使用 Result/Empty 组件
- 聊天页单独处理消息级失败态
- 不允许只用浏览器默认报错

---

# 12. 组件设计要求

## 12.1 必须沉淀的通用组件

- `AppLayout`
- `AppHeader`
- `SideMenu`
- `PageContainer`
- `PermissionGuard`
- `CourseScopeSwitcher`
- `StatusTag`
- `AppTable`
- `SearchFilterBar`
- `ConfirmActionButton`
- `UploadPanel`
- `PreviewCard`
- `CitationList`
- `ChatMessageItem`
- `SurveyQuestionRenderer`
- `RequestErrorView`
- `EmptyStateView`

## 12.2 状态标签映射

前端必须建立统一状态标签映射，不允许每页各写一套：

- 审核状态：PENDING / APPROVED / REJECTED
- 处理状态：NOT_PROCESSED / PROCESSING / SUCCESS / FAILED
- 问卷状态：DRAFT / PUBLISHED / CLOSED
- 问答状态：SUCCESS / NO_EVIDENCE / OUT_OF_SCOPE / FAILED
- 用户状态：ACTIVE / DISABLED

---

# 13. 权限控制与前端安全要求

## 13.1 最低要求

前端权限控制只能做“体验层保护”，真正权限仍以后端为准。

前端必须实现：

- 路由级角色守卫
- 菜单级显隐
- 按钮级显隐
- 当前课程/班级范围上下文切换

## 13.2 禁止事项

- 不要把权限只做成前端静态判断
- 不要把隐藏按钮当作真正安全措施
- 不要把管理员接口暴露给学生端页面直接可见
- 不要将 token 放入不安全的拼接 URL 中

---

# 14. 联调环境与配置要求

## 14.1 环境变量

前端 `.env.*` 至少包含：

- `VITE_APP_TITLE`
- `VITE_API_BASE_URL`
- `VITE_REQUEST_TIMEOUT`
- `VITE_DEFAULT_LOCALE`

## 14.2 联调模式

至少支持两种模式：

1. 本地 dev 模式
   - 前端 Vite 本地启动
   - 连接本地/测试环境 Java 后端

2. Docker / 集成模式
   - 通过统一域名或反向代理访问
   - 校验部署链路下路由刷新、静态资源、API 代理均正常

## 14.3 CORS 与代理

优先通过前端 dev proxy 或 Nginx 反向代理解决联调，不在页面中硬编码跨域规避逻辑。

---

# 15. 开发顺序与迭代拆分

## 15.1 Iteration 4.1：框架与登录

目标：
- 搭建 Layout、Router、Store、API Client
- 完成登录页、鉴权、角色跳转、403/404

交付：
- 可登录
- 可进入对应角色首页
- 可保持会话

## 15.2 Iteration 4.2：学生端主链路

目标：
- 打通课程首页、章节学习、资源详情、问卷填写、智能问答、学习记录

交付：
- 学生可完成一条从学习到提问的最小闭环

## 15.3 Iteration 4.3：教师端主链路

目标：
- 打通工作台、资源上传与管理、问卷管理、分析页、问答记录页

交付：
- 教师可上传资源并查看状态
- 教师可创建问卷并查看反馈

## 15.4 Iteration 4.4：管理员端主链路

目标：
- 打通用户管理、课程配置、内容审核、日志页、系统状态页

交付：
- 管理员可完成审核与系统巡检

## 15.5 Iteration 4.5：联调收口与体验兜底

目标：
- 补齐状态提示、异常兜底、空态、权限提示、中文链路检查
- 修复接口字段不一致与路由问题

交付：
- 进入联调验收版本

---

# 16. 测试要求

## 16.1 前端最小测试范围

至少补齐以下测试：

1. 登录页表单校验测试
2. 路由守卫测试
3. 资源列表状态渲染测试
4. 问卷提交表单测试
5. 聊天消息状态渲染测试
6. 权限按钮显隐测试

## 16.2 联调测试清单

1. 登录成功/失败
2. 学生查看章节与资源
3. 学生填写问卷并提交
4. 学生发起问答并查看引用
5. 教师上传资源并查看处理状态
6. 教师创建/发布/关闭问卷
7. 管理员审核资源通过/驳回
8. 管理员查看 API 状态与系统健康
9. 中文资源标题、问卷题目、聊天回答不乱码
10. 401/403/500/timeout 页面反馈正确

---

# 17. 验收标准（Definition of Done）

当且仅当满足以下条件，Phase 4 才算完成：

## 17.1 工程完成度

- 前端项目可独立启动
- 路由结构稳定
- 三类角色页面入口完整
- 全局 Layout 与基础组件可复用

## 17.2 联调完成度

- 前端能稳定调用 Java 主后端
- 登录、资源、问卷、聊天、审核、日志、系统状态主链路联调通过
- 前端不直接访问 Python AI 服务

## 17.3 业务表达正确性

- 匿名问卷在教师/管理员查看时正确脱敏
- 问答的 `SUCCESS / NO_EVIDENCE / OUT_OF_SCOPE / FAILED` 正确区分
- 资源审核与处理状态正确显示
- 下载权限正确受控
- 多班级教师可切换上下文

## 17.4 体验基线

- 页面具备 loading / empty / error / forbidden 状态
- 主要表单具备校验与提交反馈
- 主要列表支持分页与基础筛选
- 中文链路不乱码

## 17.5 可移交性

- 前端 README 或 docs 中补齐启动方式
- API 对接说明可读
- 环境变量说明清晰
- 关键组件与状态映射可维护

---

# 18. 与 Phase 5 的边界说明

Phase 4 结束后，前端已经具备“可见、可点、可提交、可查看返回”的完整外壳，但以下能力仍属于 Phase 5 深化内容：

- 文档切片结果可视化
- 检索召回调试信息展示
- 更细粒度引用高亮
- 超范围问题更精细的前端引导
- 无依据时推荐相关章节/资源
- AI 处理任务看板与重试诊断页

因此，Phase 4 的前端实现要预留扩展点，但不要在本阶段提前做重型 RAG 运维界面。

---

# 19. 本阶段对 CodeAgent / 开发执行的直接要求

1. 先完成路由、Layout、Auth、API Client、Store，再铺页面
2. 先打通最小闭环，再补齐列表和管理能力
3. 每完成一个页面，都要补齐 loading/empty/error 状态
4. 页面文案尽量走资源文件或集中常量，不要散写
5. 前端字段命名必须对齐后端 contract，禁止自行改名
6. 所有上传、审核、提交、发送动作必须有防重复提交机制
7. 所有状态标签、错误提示、角色判断必须统一收口，不要分散复制

