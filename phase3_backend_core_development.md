# 《软件工程导论》课程思政智能教学辅助平台
## 第 3 阶段开发文档：后端核心能力实现规范（Phase 3 Backend Core Development）

> 文档阶段：Phase 3 / Backend Core Development  
> 适用范围：MVP 首版后端核心链路  
> 适用对象：后端开发、AI 服务开发、数据库开发、测试、联调负责人  
> 上游依据：Phase 1 正式方案设计、Phase 2 仓库初始化结果  
> 当前目标：在已完成仓库初始化的基础上，按既定优先级完成后端核心能力，实现“可联调、可验收、可继续进入前端联调与 RAG 接入”的业务中台基线。

---

# 1. 文档目标

本文件用于指导第 3 阶段的实际开发，重点解决以下问题：

1. 哪些后端模块必须优先实现
2. 各模块的开发边界、依赖顺序与交付标准是什么
3. 数据库表、服务层、控制层、权限层、审计层如何协同落地
4. Java 主后端与 Python AI 服务在 Phase 3 中的职责边界如何保持稳定
5. 哪些接口需要直接可联调，哪些能力只需占位或回调骨架
6. 哪些行为必须记录日志、写审计、保留 requestId
7. 每一阶段子迭代的验收标准是什么

本阶段不是补充需求，也不是继续做泛设计，而是直接服务于开发落地。

---

# 2. 第 3 阶段范围定义

根据已冻结的开发流程，第 3 阶段必须优先完成以下能力：

1. 用户与权限
2. 课程与资源管理
3. 问卷与反馈
4. 聊天问答接口
5. 引用记录
6. 审核流
7. 日志审计

注意：

- Phase 3 的重点是后端主链路打通，不要求前端页面完整完成
- Python AI 服务在本阶段只需配合完成“可调用、可返回 contract、可失败回写”的接口能力
- 真正的 RAG 切片、向量索引、范围拦截、无依据判定细化属于 Phase 5 强化内容，但 Phase 3 必须提前把 contract、状态流、落库规则钉死
- 所有核心接口都必须可测试，不允许只写空 Service 而无 controller / mapper / schema / SQL 支撑

---

# 3. 上位执行约束

## 3.1 技术与架构约束

1. 主业务后端：Java 17 + Spring Boot 3.x
2. AI 服务：Python 3.9+ + FastAPI
3. 数据库：SQL Server
4. 部署目标：Windows Server
5. 架构模式：单前端 + Spring Boot 主后端 + Python AI 服务 + SQL Server + 本地文件存储
6. 服务协作方式：HTTP API，不允许 Java 与 Python 直接共享数据库事务

## 3.2 工程与编码约束

1. Java 注释必须为英文
2. Java 内部错误码、日志 key、枚举名、数据库对象名统一英文
3. 面向用户展示的中文文本与 Java 核心业务代码分层
4. 所有源码、配置、SQL、CSV 模板默认 UTF-8
5. 涉及中文正文的数据库字段统一使用 NVARCHAR / NVARCHAR(MAX)
6. 必须显式考虑 Windows PowerShell、SQL Server、CSV/Excel 的中文兼容

## 3.3 业务硬约束

1. 智能问答仅限课程范围
2. 回答必须基于知识库证据，且必须可追溯
3. 无依据时必须返回 NO_EVIDENCE，不允许自由编造
4. 明显越界时必须返回 OUT_OF_SCOPE
5. SUCCESS 状态下必须至少存在 1 条 CitationRecord
6. 资源只有在 `review_status=APPROVED` 且 `processing_status=SUCCESS` 时才允许进入检索
7. 匿名问卷通过“查询层脱敏”实现，不通过删除 user_id 实现
8. 教师权限必须按“教师—课程—班级”关系过滤，而不是按教师全局开放

---

# 4. 第 3 阶段默认工程决策

如无更高优先级冲突，本阶段默认采用以下工程决策：

## 4.1 Java 后端分层

- controller：HTTP 接口层
- service：业务编排层
- domain/entity：实体模型
- mapper：MyBatis-Plus 持久化层
- dto/command/query：入参模型
- vo：出参模型
- assembler：对象转换层
- security：认证鉴权
- audit：操作审计与错误日志
- integration：对 Python AI 服务的 client 层

## 4.2 事务边界

- 单个业务写链路优先由 Java 主后端控制事务
- Java 调 Python 采用“本地事务 + 远程调用 + 状态回写”的方式，不做分布式事务
- 聊天问答链路中：用户消息保存、assistant message 保存、citation 落库必须在可控事务边界内完成

## 4.3 状态管理策略

- 所有关键业务实体采用显式状态字段
- 所有跨模块动作要校验前置状态
- 所有状态迁移要写审计日志
- 所有失败状态要保留 machine-readable reason

## 4.4 幂等策略

本阶段至少对以下接口实现服务层幂等保护：

- 资源审核通过
- 资源重处理
- 问卷提交
- 聊天消息发送

## 4.5 安全策略

- 登录采用本地账号 + JWT
- 接口权限先校验角色，再校验课程/班级范围
- 管理端与教师端接口必须严格区分
- 资源下载必须同时校验 role scope 与 allow_download

---

# 5. 开发顺序与迭代拆分

本阶段不应并行无序开发，必须按以下顺序推进：

## 5.1 Iteration 3.1：用户与权限

目标：

- 登录 / 登出 / 获取当前用户信息
- JWT 生成与解析
- 用户表、角色表、用户角色关系表可运行
- 教师—课程—班级绑定关系可查询
- 学生—班级绑定关系可查询
- 统一权限拦截器与范围注入可运行

交付：

- `/api/v1/auth/login`
- `/api/v1/auth/logout`
- `/api/v1/auth/me`
- 用户列表、用户详情、用户启停、用户导入骨架
- Security 配置、JWT Filter、CurrentUserContext
- 基础 RBAC + range check 工具类

## 5.2 Iteration 3.2：课程与资源管理

目标：

- 课程、班级、章节、思政主题基础 CRUD
- 资源上传与元数据维护
- 下载权限控制
- 审核状态流转
- 资源处理任务触发
- 资源预览文本与处理状态回写

交付：

- `/api/v1/courses`
- `/api/v1/class-groups`
- `/api/v1/sections`
- `/api/v1/themes`
- `/api/v1/documents/upload`
- `/api/v1/documents/{id}`
- `/api/v1/documents/{id}/reprocess`
- `/api/v1/reviews/pending`
- `/api/v1/reviews/{documentId}/approve`
- `/api/v1/reviews/{documentId}/reject`

## 5.3 Iteration 3.3：问卷与反馈

目标：

- 问卷草稿、发布、关闭
- 题目管理
- 匿名/实名策略
- 问卷提交
- 问卷统计
- 导出骨架

交付：

- `/api/v1/surveys`
- `/api/v1/surveys/{id}/publish`
- `/api/v1/surveys/{id}/close`
- `/api/v1/surveys/{id}/submit`
- `/api/v1/surveys/{id}/statistics`
- `/api/v1/surveys/{id}/export`

## 5.4 Iteration 3.4：聊天问答与引用落库

目标：

- 创建会话
- 发送消息
- 保存用户消息
- 调用 Python AI 服务
- 校验 response contract
- 保存 assistant message
- 保存 citation records
- 写 learning record 与 audit log

交付：

- `/api/v1/chat/sessions`
- `/api/v1/chat/sessions/{id}/messages`
- `/api/v1/chat/sessions/{id}/history`
- `/api/v1/chat/messages/{assistantMessageId}/citations`

## 5.5 Iteration 3.5：审核流与日志审计

目标：

- 补全资源审核记录
- 补全操作日志、错误日志、问答日志
- requestId 全链路贯通
- 管理端日志查询基础接口

交付：

- `/api/v1/audit/operations`
- `/api/v1/audit/errors`
- `/api/v1/audit/chat`
- `/api/v1/system/health`
- `/api/v1/system/ai-status`

---

# 6. 模块开发清单

## 6.1 auth 模块

职责：

- 登录认证
- Token 签发
- Token 校验
- 当前用户上下文获取

必须实现：

- LoginController
- AuthService
- JwtTokenProvider
- JwtAuthenticationFilter
- CurrentUserResolver
- PasswordEncoder
- AuthAuditService

数据库依赖：

- user
- role
- user_role

关键规则：

- 禁用用户不可登录
- 登录成功写 last_login_at
- 登录失败可记录 audit，但不写过多敏感信息

## 6.2 user / role 模块

职责：

- 用户管理
- 角色绑定
- 用户导入
- 用户启停

必须实现：

- UserController
- UserService
- RoleService
- UserImportService
- UserAssembler

关键规则：

- username 唯一
- student_no / teacher_no 可为空但需区分使用范围
- 批量导入必须返回逐行结果摘要
- 用户导入模板映射采用英文字段代码 + 中文表头说明

## 6.3 course / classgroup / section / ideology 模块

职责：

- 课程、班级、章节、思政主题维护
- 教师与课程班级绑定
- 学生与班级绑定

必须实现：

- CourseController
- ClassGroupController
- SectionController
- IdeologyThemeController
- TeacherCourseClassRelationService
- StudentClassRelationService

关键规则：

- 教师查询接口默认按其绑定关系过滤
- 学生只能看到自己班级所属课程数据
- section 必须属于 course

## 6.4 resource 模块

职责：

- 上传文件
- 保存资源元数据
- 资源详情查询
- 资源下载权限控制
- 触发 AI 处理

必须实现：

- DocumentController
- DocumentService
- DocumentStorageService
- DocumentQueryService
- DocumentProcessingService
- DownloadPermissionService

关键规则：

- 上传成功仅代表元数据 + 文件已落库，不代表可检索
- upload 后默认 `PENDING + NOT_PROCESSED`
- `APPROVED + SUCCESS` 才进入知识可用范围
- 学生下载时必须检查 allow_download
- 下载被关闭时可返回 preview_text，不返回文件流

## 6.5 review 模块

职责：

- 资源审核
- 审核记录查询
- 审核通过触发处理任务
- 驳回说明写回

必须实现：

- ReviewController
- ReviewService
- ReviewRecordService
- ReviewAuditService

关键规则：

- 仅 COURSE_ADMIN / SYS_ADMIN 可审核
- 已 APPROVED 不得重复触发处理任务
- 驳回后允许重新提交并回到 PENDING
- 审核动作必须写 ReviewRecord + AuditLog

## 6.6 survey 模块

职责：

- 问卷创建
- 题目管理
- 状态流转
- 提交保存
- 匿名脱敏
- 统计查询

必须实现：

- SurveyController
- SurveyService
- SurveyQuestionService
- SurveySubmissionService
- SurveyStatisticsService
- SurveyAnonymityPolicyService

关键规则：

- 仅 DRAFT 可编辑
- 仅 PUBLISHED 可提交
- 默认一人一份最终提交
- 匿名为查询层脱敏，不删除 user_id
- 匿名快照在提交时固化

## 6.7 chat 模块

职责：

- 会话创建
- 用户消息保存
- 调用 AI 服务
- assistant response 状态处理
- 问答会话查询

必须实现：

- ChatSessionController
- ChatMessageController
- ChatService
- ChatSessionService
- ChatMessageService
- AiChatClient
- ChatResponseValidator

关键规则：

- 用户消息必须先入库再调 AI
- 如果 AI 返回 SUCCESS 但 citation 为空，Java 侧必须强制降级失败
- history 只回传必要上下文轮次
- FAILED / NO_EVIDENCE / OUT_OF_SCOPE 都要落 assistant message

## 6.8 citation 模块

职责：

- 引用记录保存
- 引用记录查询
- Citation VO 结构化返回

必须实现：

- CitationRecordService
- CitationAssembler
- CitationQueryService

关键规则：

- SUCCESS 必须至少 1 条 citation
- citation 的 document 必须属于当前课程且状态为 APPROVED + SUCCESS
- 保存失败时 assistant message 不能错误地保持 SUCCESS

## 6.9 learning 模块

职责：

- 学习行为记录
- 问答行为记录
- 下载记录
- 问卷提交行为记录

必须实现：

- LearningRecordService
- DownloadRecordService
- ChatLearningLogService
- SurveyLearningLogService

关键规则：

- 记录粒度优先事件级，不强求本阶段复杂聚合
- 每条记录至少包含 userId、courseId、actionType、targetType、targetId、requestId、createdAt

## 6.10 audit 模块

职责：

- 操作日志
- 错误日志
- 问答调用日志
- 审核日志

必须实现：

- AuditLogService
- ErrorLogService
- OperationLogService
- RequestTraceFilter
- AuditQueryController

关键规则：

- 写操作默认写 operation log
- 关键失败默认写 error log
- requestId 必须贯穿 controller -> service -> integration client
- 错误日志 detail 采用 machine-readable JSON

---

# 7. 数据模型与表落地要求

本阶段不重新推翻 Phase 1 建模，而是在已确认实体基础上先落可运行 schema。

## 7.1 本阶段必须完成的表

### 权限与关系
- user
- role
- user_role
- teacher_course_class_relation
- student_class_relation

### 课程与资源
- course
- class_group
- course_section
- ideology_theme
- knowledge_document
- knowledge_chunk
- document_theme_relation
- review_record

### 问卷
- survey
- survey_question
- survey_submission
- survey_answer

### 聊天与引用
- chat_session
- chat_message
- citation_record

### 行为与审计
- learning_record
- audit_log
- error_log（可并入 audit_log，也可独立）

## 7.2 表设计补充要求

1. 所有主表必须包含 `id`, `created_at`, `updated_at`
2. 可软删除的表可带 `deleted` / `is_deleted`
3. 中文字段统一 NVARCHAR
4. 状态字段统一 VARCHAR(20/30)
5. audit / error 详情统一 NVARCHAR(MAX)
6. 索引优先覆盖登录名、状态字段、课程范围字段、会话范围字段、review_status、processing_status

## 7.3 ChatMessage 补充字段建议

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint | 主键 |
| session_id | bigint | 所属会话 |
| role | varchar(20) | USER / ASSISTANT / SYSTEM |
| message_text | nvarchar(max) | 消息正文 |
| response_status | varchar(20) | SUCCESS / NO_EVIDENCE / OUT_OF_SCOPE / FAILED |
| error_code | varchar(50) | 错误码 |
| error_message | nvarchar(500) | 错误摘要 |
| model_name | varchar(100) | 模型名 |
| request_id | varchar(100) | 请求链路 ID |
| created_at | datetime2 | 创建时间 |

规则：

- USER 消息允许 response_status 为空
- ASSISTANT 消息必须带 response_status
- SUCCESS 的 ASSISTANT 消息必须能关联到 citation_record

## 7.4 SurveySubmission 补充字段建议

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint | 主键 |
| survey_id | bigint | 所属问卷 |
| user_id | bigint | 提交用户 |
| class_group_id | bigint | 所属班级 |
| is_anonymous_snapshot | bit | 提交时匿名快照 |
| submitted_at | datetime2 | 提交时间 |
| status | varchar(20) | SUBMITTED |

规则：

- `is_anonymous_snapshot` 在提交时冻结
- 查询层根据 viewer role 与该字段决定是否脱敏

---

# 8. 核心接口设计（Phase 3 落地版）

## 8.1 Auth

### POST /api/v1/auth/login
功能：账号密码登录  
返回：token、user summary、role list、scope summary

### POST /api/v1/auth/logout
功能：登出审计  
返回：success

### GET /api/v1/auth/me
功能：获取当前用户信息  
返回：用户、角色、课程/班级范围摘要

## 8.2 User / Role

### GET /api/v1/users
功能：分页查询用户

### POST /api/v1/users
功能：创建用户

### PUT /api/v1/users/{id}
功能：更新用户

### POST /api/v1/users/import
功能：导入用户

### POST /api/v1/users/{id}/enable
### POST /api/v1/users/{id}/disable
功能：启停用户

## 8.3 Course / Class / Section / Theme

### GET /api/v1/courses
### POST /api/v1/courses
### GET /api/v1/class-groups
### POST /api/v1/class-groups
### GET /api/v1/sections
### POST /api/v1/sections
### GET /api/v1/themes
### POST /api/v1/themes

## 8.4 Documents / Reviews

### POST /api/v1/documents/upload
说明：multipart 上传，写入 KnowledgeDocument(PENDING, NOT_PROCESSED)

### GET /api/v1/documents
说明：分页查询文档，默认注入 role scope

### GET /api/v1/documents/{id}
说明：文档详情

### GET /api/v1/documents/{id}/preview
说明：返回 preview_text 与元信息

### GET /api/v1/documents/{id}/download
说明：按 allow_download 和 scope 控制文件流输出

### POST /api/v1/reviews/{documentId}/approve
说明：写审核记录、更新状态、触发 AI 处理

### POST /api/v1/reviews/{documentId}/reject
说明：写审核记录、更新状态、保存驳回原因

### POST /api/v1/documents/{id}/reprocess
说明：显式重处理

## 8.5 Surveys

### POST /api/v1/surveys
### PUT /api/v1/surveys/{id}
### POST /api/v1/surveys/{id}/publish
### POST /api/v1/surveys/{id}/close
### GET /api/v1/surveys/{id}
### POST /api/v1/surveys/{id}/submit
### GET /api/v1/surveys/{id}/statistics
### GET /api/v1/surveys/{id}/export

## 8.6 Chat / Citation

### POST /api/v1/chat/sessions
说明：创建会话

### GET /api/v1/chat/sessions
说明：查询我的会话列表

### POST /api/v1/chat/sessions/{id}/messages
说明：发送消息并获取回答

### GET /api/v1/chat/sessions/{id}/history
说明：查询历史消息

### GET /api/v1/chat/messages/{assistantMessageId}/citations
说明：查询单条回答的引用

## 8.7 Audit / System

### GET /api/v1/audit/operations
### GET /api/v1/audit/errors
### GET /api/v1/audit/chat
### GET /api/v1/system/health
### GET /api/v1/system/ai-status

---

# 9. Java ↔ Python 协作规范（Phase 3 必须固定）

## 9.1 文档处理接口

### Java -> Python
`POST /internal/rag/documents/process`

请求字段：

- requestId
- documentId
- courseId
- sectionId
- filePath
- fileType
- fileName
- title
- versionNo

响应字段：

- success
- processingStatus
- previewText
- chunks[]
- errorCode
- errorMessage
- traceId

Java 侧处理规则：

- 若 success=true 且 processingStatus=SUCCESS，则写 KnowledgeChunk、preview_text，并更新 processing_status=SUCCESS
- 若失败，则更新 processing_status=FAILED，并落 error log
- 同一版本不得重复写 chunk

## 9.2 问答接口

### Java -> Python
`POST /internal/rag/chat/answer`

请求字段：

- requestId
- courseId
- classGroupId
- sessionId
- userId
- question
- history[]

响应字段：

- responseStatus
- answer
- citations[]
- isOutOfScope
- hasSufficientEvidence
- modelName
- errorCode
- errorMessage
- traceId

Java 侧校验规则：

1. responseStatus=SUCCESS 时，answer 必须非空，citations.length >= 1
2. citation 中 documentId / quoteText 不得为空
3. 若校验不通过，Java 侧不得按 SUCCESS 落库
4. 若远程超时，统一记为 FAILED

## 9.3 Python 服务职责边界

Phase 3 中 Python 服务只负责：

- 文档处理
- 问答生成
- 引用构建
- 越界 / 无依据判定

不得负责：

- 用户权限
- 课程班级范围最终裁决
- 资源审核决策
- 最终落库事务一致性

---

# 10. 关键业务时序

## 10.1 资源上传 -> 审核 -> 处理

```text
Teacher uploads file
  -> Java validates teacher-course-class scope
  -> Save file to storage
  -> Insert knowledge_document(PENDING, NOT_PROCESSED)
  -> Write audit log

Course admin approves
  -> Insert review_record(APPROVED)
  -> Update knowledge_document.review_status=APPROVED
  -> Call processing trigger
  -> Python parses and chunks
  -> Java saves preview_text + chunks
  -> Update processing_status=SUCCESS / FAILED
  -> Write audit/error log
```

## 10.2 问卷创建 -> 发布 -> 提交 -> 统计

```text
Teacher creates survey draft
  -> Save survey(DRAFT)
  -> Add questions
  -> Publish survey
  -> Student submits
  -> Snapshot anonymity flag
  -> Save submission + answers
  -> Build statistics by class/course scope
```

## 10.3 提问 -> 回答 -> 引用落库

```text
User sends message
  -> Java validates session and scope
  -> Save user message
  -> Call Python answer API
  -> Validate response contract
  -> Save assistant message
  -> Save citation records
  -> Save learning record
  -> Save audit/error log
  -> Return response
```

---

# 11. 包结构建议（Java Backend）

```text
apps/backend-java/src/main/java/com/example/platform/
├── auth/
│   ├── controller/
│   ├── service/
│   ├── dto/
│   └── security/
├── user/
│   ├── controller/
│   ├── service/
│   ├── entity/
│   ├── mapper/
│   └── dto/
├── role/
├── course/
├── classgroup/
├── section/
├── ideology/
├── resource/
├── review/
├── survey/
├── chat/
├── citation/
├── learning/
├── audit/
├── system/
├── integration/
│   └── ai/
├── common/
│   ├── api/
│   ├── exception/
│   ├── enums/
│   ├── model/
│   ├── util/
│   └── i18n/
└── config/
```

建议原则：

- 按业务域拆包，不按 controller/service/entity 大平铺
- 每个业务域内部自包含 controller/service/entity/mapper/dto/vo/assembler
- integration/ai 独立放远程调用 client，不混入业务 service

---

# 12. 错误码与状态码补充

## 12.1 通用错误码

- 0: Success
- 40001: Invalid parameter
- 40101: Unauthorized
- 40301: Forbidden
- 40401: Resource not found
- 40901: State conflict
- 42201: Business validation failed
- 50001: Internal server error

## 12.2 Phase 3 新增建议错误码

- 41011: User disabled
- 41021: Survey closed
- 41022: Survey already submitted
- 41031: Document review state invalid
- 41032: Document processing state invalid
- 41033: Download not allowed
- 41041: Chat session not owned by current user
- 41042: Citation missing for successful answer
- 50021: AI service unavailable
- 50022: Model invocation failed
- 50023: Citation persistence failed
- 50024: Document processing failed
- 50025: AI response contract invalid

## 12.3 核心枚举

- UserStatus: ACTIVE / DISABLED
- ReviewStatus: PENDING / APPROVED / REJECTED
- ProcessingStatus: NOT_PROCESSED / PROCESSING / SUCCESS / FAILED
- SurveyStatus: DRAFT / PUBLISHED / CLOSED
- ChatResponseStatus: SUCCESS / NO_EVIDENCE / OUT_OF_SCOPE / FAILED
- AuditType: LOGIN / UPLOAD / REVIEW / SURVEY / CHAT / DOWNLOAD / SYSTEM

---

# 13. 测试要求（Phase 3）

## 13.1 单元测试最低要求

### Auth
- 正确账号登录成功
- 禁用账号登录失败
- JWT 解析成功 / 失败

### Resource
- 非教师上传被拒绝
- 上传后状态正确为 PENDING + NOT_PROCESSED
- 重复 approve 不重复触发处理
- 下载权限关闭时学生下载失败

### Survey
- 非 PUBLISHED 提交失败
- 已提交重复提交失败
- 匿名问卷统计结果不暴露 user identity

### Chat
- SUCCESS 但 citations 为空时强制失败
- AI 服务超时返回 FAILED
- 用户跨会话发送消息被拒绝

## 13.2 接口测试最低要求

1. 登录 -> me -> 带 token 访问受保护接口
2. 教师上传资源 -> 管理员审核通过 -> 处理状态回写
3. 教师创建问卷 -> 学生提交 -> 教师看统计
4. 学生提问 -> Java 调 Python -> assistant + citation 入库
5. 越权访问返回 40301

## 13.3 中文链路测试

1. 中文用户名、课程名、章节名正常存取
2. 中文资源标题、原文件名、preview_text 不乱码
3. 中文问卷题目、选项、回答不乱码
4. 中文 question / answer / quoteText 不乱码
5. Edge / Chrome 下载中文文件名正常

---

# 14. 验收标准（Definition of Done）

## 14.1 用户与权限 DoD

- 用户可登录、获取 me、退出
- JWT 生效
- 学生不可访问教师资源管理接口
- 教师只能访问其绑定课程/班级范围数据
- 用户导入能返回逐行导入结果

## 14.2 资源与审核 DoD

- 教师能上传白名单文件
- 上传后状态为 PENDING + NOT_PROCESSED
- 管理员审核通过后触发处理
- 处理成功后有 preview_text 或 chunk 数据
- 下载权限关闭后学生无法下载文件流
- 重复审批不重复触发处理

## 14.3 问卷 DoD

- 教师可创建草稿并发布
- 学生可提交一次问卷
- 匿名统计不暴露学生身份
- 问卷关闭后不能继续提交

## 14.4 聊天与引用 DoD

- 可创建会话并发送消息
- Java 可调用 Python 问答接口
- SUCCESS 回答必有 citation_record
- NO_EVIDENCE / OUT_OF_SCOPE / FAILED 状态可正确落库
- assistant message 与 citation 落库一致

## 14.5 日志与审计 DoD

- 登录、上传、审核、问卷提交、提问都写 operation log
- 远程调用失败、citation 持久化失败、文档处理失败写 error log
- requestId 可在 Java / Python 日志中关联

---

# 15. 本阶段不做的事情

以下内容不作为 Phase 3 完成标准：

1. 完整前端页面精细化实现
2. 复杂数据分析看板
3. 真正完整的向量检索优化
4. 模型提示词复杂编排优化
5. PDF 页级高保真预览
6. 完整多租户、多课程扩展能力
7. 消息队列、工作流引擎、复杂任务调度平台

这些内容可在 Phase 4/5/6 继续补齐，但不得影响本阶段主链路完成。

---

# 16. 建议交付物清单

第 3 阶段结束时，仓库中至少应新增或完善以下内容：

## Java Backend
- auth / user / role / course / classgroup / section / ideology / resource / review / survey / chat / citation / learning / audit / system 模块代码
- SQL Server migration 或初始化增量脚本
- integration/ai client
- 统一异常与错误码
- 审计日志与 requestId 过滤器

## Python AI Service
- 文档处理接口正式占位实现
- 聊天问答接口正式占位实现
- 基础错误码与 traceId 输出

## Tests
- Java 单元测试
- Java 接口测试
- Python health / contract 测试
- 中文链路回归测试清单

## Docs
- API 文档补充
- 数据库表说明
- 初始化数据说明
- Phase 3 联调说明

---

# 17. 结论

Phase 3 的本质不是“多写几个 controller”，而是把整个系统后端最关键的业务闭环真正变成稳定 contract：

- 权限是收口点
- 资源审核是知识入口闸门
- 问卷是反馈闭环
- 聊天 + 引用是可信问答闭环
- 审计与日志是可追责与可运维基础

只要本阶段按本文档完成，后续前端联调、RAG 接入、测试与部署就不会陷入高耦合返工。
