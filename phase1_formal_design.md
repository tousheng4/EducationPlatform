# 《软件工程导论》课程思政智能教学辅助平台
## 第 1 阶段正式方案设计（优化增强版 MD 文档）

> 文档阶段：Phase 1 / 正式方案设计（Optimized for Implementation）  
> 适用范围：MVP 首版  
> 适用对象：产品负责人、架构师、后端开发、前端开发、AI/RAG 开发、测试与运维  
> 上游输入：需求冻结清单、MVP 功能边界、总体技术方案、项目目录结构建议、决策记录与开放项  
> 本版重点增强：执行约束、链路 contract、验收标准、编码规范、乱码规避规范

---

# 1. 文档目标

本文件用于在需求已冻结的前提下，给出项目在 MVP 阶段的正式技术与产品方案，作为后续仓库初始化、前后端实现、数据库建模、AI 服务开发、测试与部署的统一基线。

本阶段解决的问题包括：

1. 系统整体架构如何拆分  
2. 各模块职责如何划分  
3. 数据模型如何设计  
4. 核心接口如何定义  
5. 页面与信息架构如何组织  
6. 状态流与权限边界如何约束  
7. 关键链路如何落成可执行 contract  
8. 乱码与多语言文本如何治理  
9. 迭代开发如何分阶段推进

本阶段**不直接进入完整代码实现**，但所有设计均应足够具体，可直接指导第 2 阶段仓库初始化与第 3 阶段核心能力开发。

---

# 2. 设计输入与边界摘要

## 2.1 业务边界摘要

平台仅服务于《软件工程导论》单门课程，是课程级教学辅助平台，而非全校平台、开放域问答平台或高影响决策平台。

平台围绕以下四条闭环构建：

- 资源建设闭环  
- 问卷反馈闭环  
- 智能问答闭环  
- 教学反馈闭环  

平台必须满足以下强约束：

- 智能问答仅限课程范围  
- 回答必须基于课程知识库检索  
- 回答必须带引用依据与来源位置  
- 无依据时必须明确提示  
- 教师上传资源需经课程管理员单级审核后才能进入正式知识库  
- 问卷默认实名，但支持匿名配置  
- 匿名问卷对教师与课程管理员隐藏学生身份  
- 学生可下载资源，但教师可关闭下载权限；关闭后仅提供文本摘要与章节内容预览  

## 2.2 技术边界摘要

- 前端：React + TypeScript + Vite + Ant Design  
- 主业务后端：Java 17 + Spring Boot 3.x  
- AI/RAG 服务：Python 3.9+  
- 数据库：SQL Server  
- 部署：Windows Server  
- 模型：DeepSeek 官方 API，经代理访问  
- 配置：通过环境变量注入，不在页面中修改密钥  

## 2.3 角色边界摘要

平台固定 4 类角色：

- 学生（STUDENT）  
- 任课教师（TEACHER）  
- 课程管理员（COURSE_ADMIN）  
- 系统管理员（SYS_ADMIN）  

数据访问遵循课程与班级双重边界：

- 学生只能访问自己班级范围内的数据  
- 教师只能访问自己所绑定的“课程—班级”范围内的数据  
- 教师可能对应多个班级，必须采用多绑定关系设计  

---

# 3. 本版增强点

相较于基础版 Phase 1 文档，本版补强以下内容：

1. 将“总体设计”下沉为“可执行 contract”  
2. 增加主链路时序约束与失败补偿规则  
3. 增加问答状态判定表与检索/引用硬规则  
4. 增加接口幂等、超时、错误码、追踪字段规范  
5. 增加模块级验收标准（Definition of Done）  
6. 增加工程编码规范，明确 **Java 注释必须使用英文**  
7. 增加防乱码约束，统一 UTF-8 / i18n / 数据库存储规则  
8. 将“中文显示”与“英文源码”分层，减少 Windows 开发环境乱码风险  

---

# 4. 为什么这样做

本项目不适合一开始直接“从页面开始做”，原因有三：

1. 它不是单纯内容展示站，而是包含**权限、审核、问卷、问答、日志、分析**的教学系统。  
2. 智能问答链路受课程范围、审核状态、引用追溯严格约束，不能当作普通聊天功能处理。  
3. 若在未明确实体关系、权限边界、状态流、失败补偿与 API 责任前直接编码，后续会在资源审核、匿名问卷、引用记录、日志追踪和教学分析处出现大量返工。  

因此，本阶段优先解决结构问题与执行约束，而不是直接堆实现细节。

---

# 5. 系统架构设计

## 5.1 架构结论

采用“单前端 + 双后端 + 单主数据库 + 本地文件存储 + 独立向量索引”的架构：

- 前端负责学生端、教师端、管理员端统一承载  
- Spring Boot 主平台负责业务主链路  
- Python AI/RAG 服务负责文档处理与问答能力  
- SQL Server 负责主业务数据存储  
- 本地文件系统负责原始文件与预处理产物  
- 向量索引首版独立于 SQL Server 持久化  

## 5.2 总体架构图（文字版）

```text
[Browser]
   ├─ Student React App
   ├─ Teacher React App
   └─ Admin React App
          │
          ▼
   [Nginx / Front Web]
          │
          ├────────────────────────────────┐
          ▼                                ▼
[Spring Boot Core API]               [Python AI/RAG Service]
          │                                │
          │                                ├─ Parser
          │                                ├─ Chunker
          │                                ├─ Embedding
          │                                ├─ Retriever
          │                                ├─ Citation Builder
          │                                ├─ Scope Guard
          │                                └─ DeepSeek Provider
          │
          ├─ Auth / JWT / RBAC
          ├─ User / Role / Binding
          ├─ Course / ClassGroup / Section
          ├─ Resource / Review / Download
          ├─ Survey / Submission / Statistics
          ├─ Chat Session / Message / Citation
          ├─ Learning Record / Analytics
          ├─ Audit / Error / Operation Log
          ├─ Import / Export
          └─ System Status / API Status
          │
          ▼
      [SQL Server]

[Local File Storage]
   ├─ uploads/
   ├─ previews/
   ├─ processed/
   ├─ exports/
   └─ vector_index/

[Outbound Proxy]
   └─ DeepSeek API
```

## 5.3 架构原则

### 5.3.1 主业务稳定优先
涉及鉴权、权限、审核、问卷、日志、导入导出的能力统一在 Spring Boot 中完成，避免分散到 AI 服务。

### 5.3.2 AI 能力独立优先
AI 服务不负责用户登录、课程管理或问卷业务，只负责：

- 文档处理  
- 检索  
- 引用  
- 问答编排  
- 越界与无依据判断  

### 5.3.3 可追溯优先
问答链路必须保留：

- 用户问题  
- 助手回答  
- 检索证据  
- 引用记录  
- 错误日志  
- requestId / traceId  

### 5.3.4 可替换优先
以下能力必须抽象为 Provider：

- LLM Provider  
- Embedding Provider  
- Storage Provider  
- AI Service Client  

### 5.3.5 低耦合优先
前端、主业务后端、AI 服务以 HTTP API 协作，不做直接库级依赖。

### 5.3.6 文本边界清晰优先
**源码、注释、日志 key、数据库对象名使用英文；UI 展示文本允许中文。**  
不要把大量中文直接硬编码进 Java 源码，否则 Windows 开发环境与日志链路最容易出现乱码与转码不一致。

---

# 6. 工程编码与防乱码规范（新增重点）

## 6.1 总原则

为降低 Windows Server、本地 IDE、Git、JDK、SQL Server、控制台输出之间的编码不一致风险，项目采用以下强约束：

1. **Java 源码注释全部使用英文**  
2. Java / TypeScript / Python 代码中的内部常量、枚举、日志 key、异常码说明全部使用英文  
3. 面向用户显示的中文文案统一放在前端 i18n 资源或后端消息资源中，不直接散落在 Java 业务代码里  
4. 所有源码文件、配置文件、SQL 脚本、Markdown、CSV 模板默认使用 **UTF-8**  
5. 数据库存储支持中文内容，但数据库对象名、字段名、索引名、约束名统一英文  
6. 所有 REST API 字段名统一英文小驼峰或下划线风格，不混入中文 key  
7. 导入导出的 Excel/CSV 模板可包含中文表头，但内部字段映射仍以英文字段代码为准  

## 6.2 Java 注释语言规范

### 必须执行
- 类注释：English  
- 方法注释：English  
- 字段注释：English  
- inline comment：English  
- TODO / FIXME：English  

### 示例

```java
/**
 * Create a chat response based on course-scoped retrieval results.
 */
public ChatAnswerResult answer(ChatAnswerCommand command) {
    // Validate session ownership before invoking AI service.
}
```

### 不建议
```java
// 这里先查一下课程权限，然后再调 AI
```

## 6.3 UI 文案与源码解耦规范

### 后端
- Java service / controller / repository 中避免硬编码中文提示  
- 用户可见错误消息优先走统一 message resolver  
- 审计日志 detail_json 中存英文 machine-readable 字段  
- 如需用户提示，返回稳定错误码，由前端映射中文提示  

### 前端
- 中文按钮文案、提示语、表单标签允许写在前端资源文件中  
- 页面内展示中文正常，但接口字段名仍保持英文  
- 后续如需要中英双语，只替换资源文件，不改接口 contract  

## 6.4 文件编码与工具链规范

### Git
- `.gitattributes` 中统一文本文件按 UTF-8 处理  
- 禁止提交 GBK / ANSI 编码源文件  

### Java
- Maven / Gradle 明确设置 sourceEncoding = UTF-8  
- JVM 启动参数建议显式指定 `-Dfile.encoding=UTF-8`  
- Spring Boot 响应默认 UTF-8  

### Node / Frontend
- Vite / TS 工程默认 UTF-8  
- `.env` 文件使用 UTF-8 without BOM  

### Python
- `.py` 文件默认 UTF-8  
- 导出文本与日志文件统一 UTF-8  

### SQL Server
- 表字段支持 NVARCHAR / NCHAR / NTEXT（如仍需兼容旧类型则优先 NVARCHAR）  
- 中文正文、标题、问卷文本、资源摘要等统一使用 Unicode 字段  
- 表名、列名、约束名统一英文  

## 6.5 日志规范

- 日志 message 模板统一英文  
- 结构化字段统一英文 key  
- 不把整段中文异常堆到日志 message 中  
- 用户可见中文提示应由前端或 message bundle 负责

### 推荐
```text
Document processing failed: documentId=12, reason=embedding_timeout
```

### 不推荐
```text
文档 12 处理失败，可能是向量化超时，请联系管理员
```

## 6.6 导入导出与乱码风险点

重点高风险场景：

1. Windows 本地 Excel 导出 CSV 默认编码不稳定  
2. PowerShell 重定向输出可能出现乱码  
3. SQL 初始化脚本若非 UTF-8 容易导致中文种子数据异常  
4. Java 控制台日志与文件日志编码不一致  
5. 下载文件名在浏览器响应头中的转码问题  

治理要求：

- CSV 模板下载优先提供 `.xlsx` 与 `.csv(UTF-8)` 两种  
- 下载响应头文件名统一做 RFC 5987 编码兼容  
- 初始化 SQL 样例若含中文，必须标明 UTF-8 保存  
- 前后端联调时专门增加“中文标题/问卷/资源名”的测试用例  

---

# 7. 模块划分

## 7.1 前端模块划分

### 学生端
- 登录页  
- 课程首页  
- 章节学习页  
- 资源详情与预览页  
- 问卷填写页  
- 智能问答页  
- 学习记录页  

### 教师端
- 教师工作台  
- 资源上传页  
- 资源管理页  
- 问卷管理页  
- 学生学习分析页  
- 问答记录查看页  

### 管理员端
- 用户管理页  
- 课程配置页  
- 内容审核页  
- 系统日志页  
- API 状态页  
- 系统健康页  

## 7.2 Spring Boot 模块划分

### 7.2.1 auth
职责：
- 登录  
- 登出  
- JWT 生成与校验  
- 当前用户上下文  

### 7.2.2 user
职责：
- 用户查询  
- 用户新增/编辑/停用  
- 用户导入  
- 个人信息维护  

### 7.2.3 role
职责：
- 角色定义  
- 用户角色绑定  
- 角色校验辅助  

### 7.2.4 course
职责：
- 课程管理  
- 课程状态管理  
- 课程基础配置  

### 7.2.5 classgroup
职责：
- 班级管理  
- 学生班级绑定  
- 教师—课程—班级绑定  

### 7.2.6 section
职责：
- 章节管理  
- 章节层级与排序  
- 章节关联主题  

### 7.2.7 ideology
职责：
- 思政主题管理  
- 主题查询与配置  

### 7.2.8 resource
职责：
- 资源上传  
- 元数据维护  
- 下载控制  
- 调用 AI 服务触发预处理  
- 资源预览与下载统计  

### 7.2.9 review
职责：
- 待审核资源查询  
- 审核通过/驳回  
- 审核记录查询  

### 7.2.10 survey
职责：
- 问卷创建  
- 题目维护  
- 问卷发布/关闭  
- 问卷填写  
- 匿名策略控制  
- 统计与导出  

### 7.2.11 chat
职责：
- 会话创建  
- 消息保存  
- AI 服务调用  
- 响应状态回写  

### 7.2.12 citation
职责：
- 引用记录落库  
- 引用内容结构化返回  

### 7.2.13 learning
职责：
- 学习行为记录  
- 下载记录  
- 问答记录  
- 问卷行为记录  

### 7.2.14 analytics
职责：
- 教师分析面板  
- 资源使用热度  
- 高频提问统计  
- 未命中问题统计  
- 章节薄弱点分析  
- 思政主题理解薄弱项统计  

### 7.2.15 audit
职责：
- 操作日志  
- 审核日志  
- 错误日志  
- 问答日志  

### 7.2.16 system
职责：
- API 配置状态查看  
- 系统健康检查  
- 环境配置状态查看  
- 初始化状态查看  

### 7.2.17 importexport
职责：
- Excel / CSV 导入  
- 模板下载  
- 导出文件生成  
- SQL 初始化辅助说明  

## 7.3 Python AI 服务模块划分

### 7.3.1 parser
支持：
- PDF  
- DOCX  
- PPTX  
- TXT  
- Markdown  

### 7.3.2 chunking
职责：
- 文本清洗  
- 章节切分  
- 页面/段落切分  
- 片段编号生成  

### 7.3.3 embeddings
职责：
- 文本向量化  
- 向量更新  
- 向量索引构建  

### 7.3.4 retrieval
职责：
- 基于课程/章节/审核状态过滤  
- 相似度检索  
- TopK 召回  

### 7.3.5 citations
职责：
- 生成结构化引用  
- 返回文档标题/页码/片段号/引用文本  

### 7.3.6 scope_guard
职责：
- 越界问题初判  
- 无依据判定  
- 检索阈值策略  
- 提示词边界约束  

### 7.3.7 providers
职责：
- DeepSeek Provider  
- Proxy 支持  
- 错误重试与超时控制  

### 7.3.8 tasks
职责：
- 上传后文档预处理  
- 资源重处理  
- 向量重建  

---

# 8. 领域模型设计

## 8.1 建模原则

1. 所有核心实体必须支持审计与扩展  
2. 实体字段遵循统一命名风格  
3. 多对多关系通过关系表显式建模  
4. 匿名问卷不以“删除 user_id”方式实现，而采用“受控隐藏”策略  
5. 问答与引用分表存储，避免回答正文与证据耦合  
6. 资源本体与资源元数据分离：元数据在数据库，原文件在本地存储  
7. 数据库对象名统一英文，避免中文表名/列名带来的兼容与脚本风险  

## 8.2 核心实体清单

1. User  
2. Role  
3. UserRole  
4. Course  
5. ClassGroup  
6. CourseSection  
7. IdeologyTheme  
8. KnowledgeTag  
9. KnowledgeDocument  
10. KnowledgeChunk  
11. DocumentThemeRelation  
12. DocumentTagRelation  
13. Survey  
14. SurveyQuestion  
15. SurveySubmission  
16. SurveyAnswer  
17. ChatSession  
18. ChatMessage  
19. CitationRecord  
20. LearningRecord  
21. FeedbackReport  
22. AuditLog  
23. ReviewRecord  
24. TeacherCourseClassRelation  
25. StudentClassRelation  

## 8.3 实体字段设计（核心表）

以下字段设计延续基础版，保留不变；本版新增硬性约束说明。

### 8.3.1 User
| 字段 | 类型 | 必填 | 说明 |
|---|---|---:|---|
| id | bigint | 是 | 主键 |
| username | varchar(50) | 是 | 登录名，唯一 |
| password_hash | varchar(255) | 是 | 密码哈希 |
| real_name | nvarchar(50) | 是 | 真实姓名 |
| email | varchar(100) | 否 | 邮箱 |
| phone | varchar(30) | 否 | 手机号 |
| student_no | varchar(50) | 否 | 学号 |
| teacher_no | varchar(50) | 否 | 工号 |
| status | varchar(20) | 是 | ACTIVE / DISABLED |
| created_at | datetime2 | 是 | 创建时间 |
| updated_at | datetime2 | 是 | 更新时间 |
| last_login_at | datetime2 | 否 | 最后登录时间 |

约束：
- `username` 唯一索引  
- `student_no`、`teacher_no` 可建立普通索引  

### 8.3.2 Course
| 字段 | 类型 | 必填 | 说明 |
|---|---|---:|---|
| id | bigint | 是 | 主键 |
| course_code | varchar(50) | 是 | 课程编码 |
| course_name | nvarchar(100) | 是 | 课程名称 |
| description | nvarchar(max) | 否 | 课程说明 |
| status | varchar(20) | 是 | ACTIVE / INACTIVE |
| created_at | datetime2 | 是 | 创建时间 |
| updated_at | datetime2 | 是 | 更新时间 |

### 8.3.3 KnowledgeDocument
| 字段 | 类型 | 必填 | 说明 |
|---|---|---:|---|
| id | bigint | 是 | 主键 |
| course_id | bigint | 是 | 所属课程 |
| section_id | bigint | 是 | 所属章节 |
| title | nvarchar(255) | 是 | 文档标题 |
| source_info | nvarchar(500) | 否 | 来源/出处 |
| uploader_id | bigint | 是 | 上传者 |
| file_name | nvarchar(255) | 是 | 原文件名 |
| file_ext | varchar(20) | 是 | 文件扩展名 |
| file_size | bigint | 是 | 文件大小 |
| storage_path | varchar(500) | 是 | 存储路径 |
| version_no | varchar(50) | 是 | 版本号 |
| review_status | varchar(20) | 是 | PENDING / APPROVED / REJECTED |
| processing_status | varchar(20) | 是 | NOT_PROCESSED / PROCESSING / SUCCESS / FAILED |
| allow_download | bit | 是 | 是否允许下载 |
| preview_text | nvarchar(max) | 否 | 文本摘要/预览 |
| created_at | datetime2 | 是 | 创建时间 |
| updated_at | datetime2 | 是 | 更新时间 |

建议索引：
- `course_id`  
- `section_id`  
- `review_status`  
- `processing_status`  
- `uploader_id`  

### 8.3.4 KnowledgeChunk
| 字段 | 类型 | 必填 | 说明 |
|---|---|---:|---|
| id | bigint | 是 | 主键 |
| document_id | bigint | 是 | 所属文档 |
| course_id | bigint | 是 | 所属课程 |
| section_id | bigint | 是 | 所属章节 |
| chunk_no | int | 是 | 片段编号 |
| page_no | int | 否 | 页码 |
| chunk_text | nvarchar(max) | 是 | 片段文本 |
| chunk_summary | nvarchar(500) | 否 | 片段摘要 |
| vector_ref | varchar(255) | 否 | 向量索引引用 |
| created_at | datetime2 | 是 | 创建时间 |

### 8.3.5 Survey / SurveyQuestion / SurveySubmission / SurveyAnswer
保留基础版结构，但中文问卷标题、题目、选项、文本回答字段统一使用 `nvarchar` / `nvarchar(max)`。

### 8.3.6 ChatSession / ChatMessage / CitationRecord
保留基础版结构，但以下补充为强约束：

- `ChatMessage.message_text`：`nvarchar(max)`  
- `CitationRecord.quote_text`：`nvarchar(max)`  
- `ChatMessage.response_status` 必须枚举受控  
- `SUCCESS` 状态下必须存在至少 1 条 CitationRecord  
- `FAILED` 状态下必须写入 `error_message` 与 audit log  

## 8.4 关键关系汇总

- Course 1:N ClassGroup  
- Course 1:N CourseSection  
- CourseSection 1:N KnowledgeDocument  
- KnowledgeDocument 1:N KnowledgeChunk  
- KnowledgeDocument N:M IdeologyTheme  
- KnowledgeDocument N:M KnowledgeTag  
- KnowledgeDocument 1:N ReviewRecord  
- Survey 1:N SurveyQuestion  
- Survey 1:N SurveySubmission  
- SurveySubmission 1:N SurveyAnswer  
- User 1:N ChatSession  
- ChatSession 1:N ChatMessage  
- ChatMessage 1:N CitationRecord  
- User 1:N LearningRecord  
- Teacher N:M Course + ClassGroup（通过 TeacherCourseClassRelation）  
- Student N:M ClassGroup（通过 StudentClassRelation）  

---

# 9. 状态机设计

## 9.1 资源状态机

### 9.1.1 review_status
- PENDING：待审核  
- APPROVED：审核通过  
- REJECTED：审核驳回  

状态流：

```text
Uploaded -> PENDING
PENDING -> APPROVED
PENDING -> REJECTED
REJECTED -> Resubmitted -> PENDING
```

### 9.1.2 processing_status
- NOT_PROCESSED：未处理  
- PROCESSING：处理中  
- SUCCESS：处理成功  
- FAILED：处理失败  

状态流：

```text
Upload completed -> NOT_PROCESSED
Approved -> PROCESSING
PROCESSING -> SUCCESS
PROCESSING -> FAILED
FAILED -> Manual reprocess -> PROCESSING
```

规则：
- 只有 `review_status=APPROVED` 且 `processing_status=SUCCESS` 的资源才可参与问答检索  
- `PROCESSING` 状态资源不可对学生端可见  
- `FAILED` 资源仍可显示元数据，但不可进入检索  

## 9.2 问卷状态机

- DRAFT：草稿  
- PUBLISHED：已发布  
- CLOSED：已关闭  

状态流：

```text
Created -> DRAFT
DRAFT -> PUBLISHED
PUBLISHED -> CLOSED
```

规则：
- 仅 `PUBLISHED` 状态允许提交  
- `CLOSED` 后禁止新增提交  
- 同一用户对同一问卷的提交策略：MVP 采用“一人一份最终提交”，不支持多次覆盖提交  

## 9.3 问答响应状态机

- SUCCESS：成功回答并带引用  
- NO_EVIDENCE：知识库证据不足  
- OUT_OF_SCOPE：超出课程范围  
- FAILED：系统调用失败  

规则：
- `SUCCESS` 必须至少产生 1 条 CitationRecord  
- `NO_EVIDENCE` 不允许返回编造内容  
- `OUT_OF_SCOPE` 返回引导语  
- `FAILED` 返回通用失败提示并写错误日志  

---

# 10. 关键判定表（新增）

## 10.1 Chat responseStatus 判定表

| 场景 | 检索结果 | 范围判定 | AI 调用 | 是否允许生成内容 | 最终状态 |
|---|---|---|---|---|---|
| 命中有效片段，且能绑定引用 | 有 | In scope | 成功 | 是 | SUCCESS |
| 无有效片段 | 无/极低 | In scope | 可成功或不调用 | 否 | NO_EVIDENCE |
| 问题明显脱离课程边界 | 不重要 | Out of scope | 可不调用 | 否 | OUT_OF_SCOPE |
| 下游服务超时/异常 | 任意 | 任意 | 失败 | 否 | FAILED |

## 10.2 SUCCESS 的硬约束

满足以下全部条件才可落为 SUCCESS：

1. 至少命中 1 个合法知识片段  
2. 命中文档必须 `APPROVED + SUCCESS`  
3. 返回 answer 非空  
4. 至少返回 1 条 citation  
5. citation 中 `documentId` 与 `quoteText` 不为空  

## 10.3 NO_EVIDENCE 的硬约束

出现以下任一情况返回 NO_EVIDENCE：

- TopK 检索为空  
- TopK 均低于最低可信阈值  
- 命中内容与问题仅弱相关，无法支撑回答  
- 引用构建失败导致无法提供可追溯证据  

说明：  
即使模型“能说”，只要证据不够，也必须返回 NO_EVIDENCE，不走自由生成。

## 10.4 OUT_OF_SCOPE 的硬约束

满足以下任一情况返回 OUT_OF_SCOPE：

- 明确询问与课程内容无关的开放域知识  
- 询问学校外部公共政策、娱乐八卦、通用百科等  
- 课程关键词命中极弱，且语义边界明显越界  

说明：  
OUT_OF_SCOPE 优先于 NO_EVIDENCE。对于明显越界问题，不需要伪装成“没找到资料”。

---

# 11. 主链路 contract（新增重点）

## 11.1 资源上传—审核—处理—入库

### 时序

```text
Teacher uploads document
  -> Spring validates permission and metadata
  -> Save original file
  -> Insert KnowledgeDocument(PENDING, NOT_PROCESSED)
  -> Admin approves
  -> Update review_status=APPROVED
  -> Enqueue processing task
  -> Python parses / chunks / embeds
  -> Save KnowledgeChunk
  -> Update preview_text + processing_status=SUCCESS
```

### 约束

1. 上传接口成功仅表示“文件与元数据已落库”，不表示已进入知识库  
2. 审核通过后才触发 AI 处理  
3. 处理任务采用**异步**模式，避免审核接口长时间阻塞  
4. AI 处理失败时，`processing_status=FAILED`，必须保留失败原因  
5. 重处理必须是显式操作，不自动无限重试  
6. 相同文档不得因重复点击审核而重复创建多份 chunk 数据  

### 幂等规则

- `approve` 接口对已 APPROVED 文档再次调用时返回 `40901` 或幂等成功，但不得重复投递处理任务  
- `reprocess` 接口需带版本校验或状态校验，避免并发重建向量  

## 11.2 问卷发布—填写—脱敏—统计

### 时序

```text
Teacher creates survey draft
  -> Publish survey
  -> Student submits answers
  -> System snapshots anonymity policy
  -> Save submission + answers
  -> Teacher views aggregated statistics
  -> Identity fields are hidden if anonymous
```

### 约束

1. 匿名不是删除 `user_id`，而是**查询层脱敏**  
2. 匿名快照在提交时固化，不受后续问卷配置变更影响  
3. 教师与课程管理员查看匿名问卷时，不返回 userId / realName / studentNo  
4. 系统管理员如保留追溯能力，只能在后台审计与合规场景使用  

## 11.3 提问—检索—生成—引用—落库—返回

### 时序

```text
User sends message
  -> Spring validates session ownership and course/class scope
  -> Save user message
  -> Call Python answer API
  -> Python retrieves evidence and decides response status
  -> Return answer + citations
  -> Spring saves assistant message
  -> Spring saves citation records
  -> Spring writes learning record and audit log
  -> Return structured response to frontend
```

### 约束

1. 用户消息必须先保存，再调 AI  
2. AI 返回若为 SUCCESS，但 citations 为空，则主业务层必须拒绝落为 SUCCESS  
3. 助手消息与 CitationRecord 应在同一事务内落库  
4. 若 citation 保存失败，整个 assistant message 应回滚或降级为 FAILED  
5. 历史消息回传给 AI 时只传必要轮次，避免成本失控  
6. 前端不得直接调用 Python AI 服务，必须经 Spring 主平台  

### 超时与失败补偿

- Python answer API 超时：返回 FAILED  
- LLM 超时：返回 FAILED  
- 检索超时但系统仍健康：返回 FAILED，不转为 NO_EVIDENCE  
- assistant 落库失败：记录 error log，前端返回统一失败提示  

---

# 12. 角色权限矩阵

## 12.1 权限矩阵

| 功能 | 学生 | 教师 | 课程管理员 | 系统管理员 |
|---|---|---|---|---|
| 登录/退出 | √ | √ | √ | √ |
| 查看个人信息 | √ | √ | √ | √ |
| 查看课程首页 | √ | √ | √ | √ |
| 查看章节资源 | √ | √ | √ | √ |
| 下载资源 | 条件允许 | √ | √ | √ |
| 上传资源 | × | √ | √ | √ |
| 编辑资源元数据 | × | 自己上传的资源 | √ | √ |
| 删除未审核资源 | × | 自己上传且未审核 | √ | √ |
| 审核资源 | × | × | √ | √ |
| 创建问卷 | × | √ | √ | √ |
| 编辑草稿问卷 | × | 自己创建的问卷 | √ | √ |
| 发布/关闭问卷 | × | √ | √ | √ |
| 填写问卷 | √ | 可选 | 可选 | 可选 |
| 查看问卷统计 | × | 授课班级范围内 | 当前课程范围内 | 全局 |
| 查看匿名问卷身份 | × | × | × | 默认可追溯 |
| 发起问答 | √ | √ | √ | √ |
| 查看自己的问答会话 | √ | √ | √ | √ |
| 查看学生问答统计 | × | 授课班级范围内 | 当前课程范围内 | 全局 |
| 查看资源下载统计 | × | 授课班级范围内 | 当前课程范围内 | 全局 |
| 用户管理 | × | × | × | √ |
| API 状态查看 | × | × | 可选 | √ |
| 系统日志查看 | × | × | 部分 | √ |

## 12.2 访问控制原则

1. **先角色，后范围**：先校验是否有权限，再校验是否属于课程/班级范围。  
2. **范围默认收敛**：教师与学生所有查询默认自动注入课程/班级过滤条件。  
3. **匿名问卷脱敏**：教师端 DTO 不返回 `user_id` 与学生姓名学号。  
4. **资源下载双重控制**：既要满足角色权限，也要满足 `allow_download=true`。  
5. **学生不可越班**：即使同课程下存在多个班级，学生只看自己班级范围数据。  

---

# 13. API 设计草案（增强版）

## 13.1 API 统一约定

### 13.1.1 路径前缀
- `/api/v1/...`

### 13.1.2 统一响应结构

```json
{
  "code": 0,
  "message": "success",
  "data": {},
  "requestId": "req_20260319_xxx"
}
```

### 13.1.3 统一分页结构

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "items": [],
    "page": 1,
    "pageSize": 10,
    "total": 100
  },
  "requestId": "req_20260319_xxx"
}
```

### 13.1.4 统一错误码建议
- `0`：Success  
- `40001`：Invalid parameter  
- `40101`：Unauthorized  
- `40301`：Forbidden  
- `40401`：Resource not found  
- `40901`：State conflict  
- `42201`：Business validation failed  
- `42901`：Too many requests  
- `50001`：Internal server error  
- `50021`：AI service unavailable  
- `50022`：Model invocation failed  
- `50023`：Citation persistence failed  
- `50024`：Document processing failed  

### 13.1.5 幂等要求
以下接口建议支持 `Idempotency-Key` 请求头：

- 文档上传  
- 问卷提交  
- 聊天发送消息  
- 资源重处理  

MVP 若不完整实现幂等仓储，也至少要在服务层保证“重复提交不重复落关键副作用”。

## 13.2 Auth

### `POST /api/v1/auth/login`
请求：
```json
{
  "username": "teacher01",
  "password": "******"
}
```

响应：
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "token": "jwt-token",
    "user": {
      "id": 1,
      "username": "teacher01",
      "realName": "张老师",
      "roles": ["TEACHER"]
    }
  },
  "requestId": "req_xxx"
}
```

### `POST /api/v1/auth/logout`
说明：前端清本地 Token，后端记审计日志。

### `GET /api/v1/auth/me`
说明：返回当前用户基础信息、角色、课程/班级范围摘要。

## 13.3 Resource / Knowledge

### `POST /api/v1/documents/upload`
说明：
- `multipart/form-data`
- 上传后写入 `KnowledgeDocument(PENDING + NOT_PROCESSED)`
- 不同步等待 AI 处理完成  

字段建议：
- file  
- title  
- sourceInfo  
- sectionId  
- themeIds[]  
- allowDownload  
- versionNo  

校验规则：
- 文件大小上限：MVP 建议 50MB  
- 文件类型白名单：pdf / docx / pptx / txt / md  
- `sectionId` 必须属于当前课程  
- 教师只能上传到自己绑定范围内  

### `POST /api/v1/reviews/{documentId}/approve`
效果：
- 写 ReviewRecord(APPROVED)  
- 更新 document.review_status  
- 异步触发处理任务  

失败规则：
- 若已 APPROVED，不得重复触发处理  

### `POST /api/v1/documents/{id}/reprocess`
说明：管理员或课程管理员触发重处理。  
规则：仅 `APPROVED` 文档可重处理。

## 13.4 Survey

### `POST /api/v1/surveys/{id}/submit`
规则：
- 仅 PUBLISHED  
- 用户必须在问卷目标范围内  
- 同一用户重复提交时默认拦截  
- 提交时写匿名快照字段  

## 13.5 Chat / Citation

### `POST /api/v1/chat/sessions`
创建聊天会话。

### `POST /api/v1/chat/sessions/{id}/messages`
请求：
```json
{
  "message": "软件测试为什么也涉及责任伦理？"
}
```

处理流程：
1. Validate session ownership and access scope  
2. Save user message  
3. Call Python AI service  
4. Validate AI response contract  
5. Save assistant message  
6. Save CitationRecord  
7. Write LearningRecord and AuditLog  
8. Return structured response  

返回示例：
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "assistantMessageId": 1001,
    "responseStatus": "SUCCESS",
    "answer": "...",
    "citations": [
      {
        "documentTitle": "软件测试与工程伦理",
        "sectionTitle": "第5章 软件测试",
        "pageNo": 3,
        "chunkNo": 8,
        "quoteText": "..."
      }
    ]
  },
  "requestId": "req_xxx"
}
```

### Chat 返回 contract

#### SUCCESS
- `assistantMessageId` 非空  
- `answer` 非空  
- `citations.length >= 1`  

#### NO_EVIDENCE / OUT_OF_SCOPE
- `assistantMessageId` 非空  
- `answer` 为受控提示文本  
- `citations` 允许为空  

#### FAILED
- `assistantMessageId` 可为空或写 system message  
- `answer` 为统一失败提示  
- 必须有 requestId 便于排查  

---

# 14. AI 服务接口设计

## 14.1 文档预处理接口

### `POST /internal/rag/documents/process`
请求：
```json
{
  "documentId": 1,
  "courseId": 1,
  "sectionId": 3,
  "filePath": "storage/uploads/doc1.pdf",
  "fileType": "pdf",
  "title": "软件测试与工程伦理"
}
```

响应：
```json
{
  "success": true,
  "processingStatus": "SUCCESS",
  "previewText": "...",
  "chunks": [
    {
      "chunkNo": 1,
      "pageNo": 1,
      "chunkText": "...",
      "vectorRef": "vec_001"
    }
  ]
}
```

### 处理 contract
- 只处理已审核通过文档  
- 对同一 `documentId + versionNo` 不重复写入重复 chunk  
- 失败时返回 machine-readable reason，例如 `parse_failed` / `embedding_timeout` / `empty_content`

## 14.2 问答接口

### `POST /internal/rag/chat/answer`
请求：
```json
{
  "courseId": 1,
  "sectionId": null,
  "classGroupId": 1,
  "question": "软件测试为什么也涉及责任伦理？",
  "history": [
    {"role": "user", "content": "..."},
    {"role": "assistant", "content": "..."}
  ],
  "requestId": "req_xxx"
}
```

响应：
```json
{
  "responseStatus": "SUCCESS",
  "isOutOfScope": false,
  "hasSufficientEvidence": true,
  "answer": "...",
  "modelName": "deepseek-chat",
  "citations": [
    {
      "documentId": 10,
      "chunkId": 100,
      "documentTitle": "软件测试与工程伦理",
      "sectionTitle": "第5章 软件测试",
      "pageNo": 3,
      "chunkNo": 8,
      "quoteText": "..."
    }
  ]
}
```

## 14.3 问答策略

### 成功回答条件
- 检索命中达阈值  
- 至少命中 1 个合法知识片段  
- 回答可绑定至少 1 条引用  

### 无依据条件
- 检索结果为空  
- 检索分数低于阈值  
- 命中片段不足以回答问题  

### 越界条件
- 明显脱离课程内容  
- 开放域泛问  
- 与课程知识库语义距离过远  

### 强制要求
- AI 服务不得在证据不足时自由补全事实  
- AI 返回的 citation 必须全部来自当前课程可用文档  
- citation 内禁止出现未审核文档与失败处理文档  

---

# 15. 页面结构与信息架构

## 15.1 学生端信息架构

### `/login`
- 账号密码登录  
- 登录错误提示  

### `/student/home`
- 课程介绍  
- 章节导航  
- 最新资源  
- 未完成问卷  
- 最近问答  

### `/student/sections/:id`
- 章节简介  
- 章节资源列表  
- 关联思政主题标签  
- 进入问答按钮  

### `/student/resources/:id`
- 资源标题  
- 来源信息  
- 文本摘要/章节预览  
- 下载按钮（受权限控制）  

### `/student/chat`
- 会话列表  
- 提问输入框  
- 回答正文  
- 引用依据区  
- 来源位置区  
- 无依据/越界/失败的状态提示区  

## 15.2 教师端信息架构

### `/teacher/dashboard`
- 资源总数  
- 待审核提醒  
- 问卷提交率  
- 问答使用趋势  

### `/teacher/resources/upload`
- 文件上传  
- 元数据表单  
- 章节/主题选择  
- 下载权限设置  

### `/teacher/analytics`
- 资源热度  
- 高频问题  
- 未命中问题  
- 章节薄弱点  
- 思政主题薄弱点  

### `/teacher/chat-logs`
- 班级问答记录  
- 常见问题  
- 引用查看  

## 15.3 管理员端信息架构

### `/admin/reviews`
- 待审核资源  
- 审核操作  
- 审核历史  

### `/admin/api-status`
- AI 服务状态  
- DeepSeek 访问状态  
- 数据库状态  
- 代理连通性摘要  

### `/admin/system-health`
- 服务健康检查  
- 最近处理失败任务  
- 初始化状态  

---

# 16. 项目目录结构（Phase 1 确认版）

```text
course-ideology-platform/
├── README.md
├── .env.example
├── .gitattributes
├── docker-compose.yml
├── docs/
│   ├── requirements/
│   ├── architecture/
│   ├── api/
│   ├── deployment/
│   ├── coding-guidelines/
│   └── import_templates/
├── scripts/
│   ├── init/
│   │   ├── init-sqlserver.sql
│   │   ├── create-admin.ps1
│   │   ├── import-demo-data.ps1
│   │   └── check-env.ps1
│   ├── dev/
│   └── backup/
├── sample_data/
│   ├── sql/
│   ├── csv/
│   ├── excel/
│   ├── documents/
│   └── surveys/
├── infra/
│   ├── nginx/
│   ├── sqlserver/
│   ├── docker/
│   └── proxy/
├── apps/
│   ├── frontend/
│   ├── backend-java/
│   │   └── src/main/resources/i18n/
│   └── ai-service-python/
├── storage/
│   ├── uploads/
│   ├── previews/
│   ├── processed/
│   ├── exports/
│   └── vector_index/
└── tests/
    ├── api/
    ├── integration/
    └── e2e/
```

说明：
- `apps/backend-java/`：Spring Boot 主业务工程  
- `apps/ai-service-python/`：AI / RAG 服务  
- `src/main/resources/i18n/`：后端消息资源目录  
- `docs/coding-guidelines/`：编码与防乱码规范  
- `storage/`：私有化本地存储目录  
- `scripts/init/`：Windows Server 优先使用的初始化脚本  

---

# 17. 验收标准（新增重点）

## 17.1 用户与权限模块 DoD
- 用户可正常登录、退出  
- JWT 校验生效  
- 学生不可访问教师页  
- 教师仅能看到自己绑定班级范围数据  
- 关键接口越权访问返回 40301  

## 17.2 资源模块 DoD
- 教师可上传白名单文件  
- 上传后文档为 `PENDING + NOT_PROCESSED`  
- 审核通过后异步进入处理  
- 处理成功后可预览与检索  
- 关闭下载权限后学生无法下载，只能看预览  
- 中文标题、中文文件名、中文摘要全链路不乱码  

## 17.3 问卷模块 DoD
- 可创建草稿、发布、关闭  
- 学生可提交一次有效问卷  
- 匿名问卷在教师端不显示身份  
- 统计页能正确展示汇总  
- 导出文件中的中文题目和答案不乱码  

## 17.4 问答模块 DoD
- 课程内问题可返回 SUCCESS + citation  
- 无依据问题返回 NO_EVIDENCE  
- 明显越界问题返回 OUT_OF_SCOPE  
- AI 超时或异常返回 FAILED  
- SUCCESS 时数据库中必有 CitationRecord  
- 中文问题、中文回答、中文引用文本存储与展示不乱码  

## 17.5 日志与系统模块 DoD
- 关键操作写审计日志  
- 关键失败写错误日志  
- requestId 可贯穿主后端与 AI 服务  
- 系统健康页能看到数据库、AI 服务、模型代理状态  

---

# 18. 测试建议（新增）

## 18.1 必做编码/乱码测试
1. 中文用户名登录显示正确  
2. 中文课程名、章节名、资源标题不乱码  
3. 中文问卷题目导入/导出不乱码  
4. 中文提问与中文回答不乱码  
5. 中文文件名下载在 Edge/Chrome 下显示正常  
6. PowerShell 初始化后数据库中文种子数据正常  

## 18.2 必做业务链路测试
1. 教师上传 -> 管理员审核 -> AI 成功处理 -> 学生可检索  
2. 审核通过但 AI 处理失败 -> 文档不可检索  
3. 匿名问卷统计页不泄漏学生身份  
4. 教师跨班越权访问被拒绝  
5. SUCCESS 回答中 citation 可定位到 document/chunk/page  

---

# 19. 开发计划（按迭代拆分）

## 19.1 迭代 0：仓库初始化
目标：
- 初始化 monorepo  
- 初始化前端工程  
- 初始化 Spring Boot 工程  
- 初始化 Python AI 服务  
- 建立 Docker Compose  
- 编写 `.env.example`  
- 编写总 README  
- 建立 `.gitattributes` 与 UTF-8 规范  

交付：
- 三个服务可独立启动  
- SQL Server 可连接  
- 前端可访问主后端健康接口  
- Java 工程默认 UTF-8 编码  

## 19.2 迭代 1：用户与权限
目标：
- 登录  
- JWT  
- 用户管理  
- 用户导入  
- 角色绑定  
- 教师—课程—班级绑定  
- 学生—班级绑定  

交付：
- 本地账号体系  
- 权限拦截  
- 基础范围隔离  

## 19.3 迭代 2：课程与资源管理
目标：
- 课程/班级/章节/主题管理  
- 资源上传  
- 元数据维护  
- 下载权限控制  
- 审核流  

交付：
- 资源建设闭环打通  
- 审核通过后资源进入可处理状态  

## 19.4 迭代 3：问卷与反馈
目标：
- 问卷创建  
- 题目管理  
- 匿名/实名控制  
- 发布与提交  
- 统计导出  

交付：
- 问卷闭环打通  
- 教师可查看班级反馈  

## 19.5 迭代 4：前端核心页面联调
目标：
- 学生端主页面  
- 教师端主页面  
- 管理员端主页面  
- 文件上传/问卷/日志联调  

交付：
- 基础可演示界面  
- 主业务链路可跑通  

## 19.6 迭代 5：RAG 能力接入
目标：
- 上传后触发预处理  
- 文档切片与索引建立  
- 问答返回引用  
- 越界与无依据处理  

交付：
- 课程范围问答可运行  
- 引用可追溯  

## 19.7 迭代 6：学习分析与审计
目标：
- 学习行为记录  
- 下载统计  
- 高频问题  
- 未命中问题  
- 章节薄弱点分析  
- 日志页面  

交付：
- 教师分析页  
- 管理员日志页  

## 19.8 迭代 7：测试与文档
目标：
- 单元测试  
- API 测试  
- 部署文档  
- 初始化说明  
- 演示数据说明  
- 中文链路与编码回归测试  

交付：
- README 完整  
- 部署手册完整  
- 可移交运行  

---

# 20. 风险与待确认项

## 20.1 当前已可推进的部分
当前需求与本版设计文档已足以支持进入仓库初始化、实体建模与接口骨架开发阶段，不存在阻塞第 2 阶段的关键业务问题。

## 20.2 主要实施风险

### 风险 1：Windows Server + Docker 环境差异
建议同时提供：
- Docker Compose 启动方式  
- 本地开发方式  
- PowerShell 初始化脚本  

### 风险 2：模型代理链路不稳定
建议：
- 系统健康页展示模型访问状态  
- AI 服务设置合理超时与错误日志  
- 前端展示可读失败提示  

### 风险 3：资源预览期望偏高
MVP 明确仅支持：
- 文本摘要  
- 章节内容预览  

不承诺：
- 真正的 PDF 页级高保真预览  
- Office 在线渲染  

### 风险 4：匿名问卷理解偏差
建议在 UI 明确说明：
- 匿名是对教师/课程管理员隐藏身份  
- 是否支持系统管理员追溯由平台规则决定  

### 风险 5：中文内容乱码
建议：
- Phase 2 第一时间落地 UTF-8 规范  
- Java 注释和日志统一英文  
- 专门建立中文链路回归测试  

---

# 21. 当前交付物清单

本阶段已输出：

1. 系统架构图（文字版）  
2. 模块划分  
3. 核心数据模型设计  
4. 关键状态机设计  
5. 角色权限矩阵  
6. API 设计草案  
7. 页面结构草案  
8. 项目目录结构确认版  
9. 主链路 contract  
10. 验收标准  
11. 编码与防乱码规范  
12. 风险说明  

---

# 22. 下一步计划

下一阶段进入 **第 2 阶段：仓库初始化**，应产出以下内容：

1. `README.md` 初稿  
2. `.env.example`  
3. `.gitattributes`  
4. `docker-compose.yml`  
5. Spring Boot 工程骨架  
6. Python AI 服务骨架  
7. SQL Server 初始化脚本  
8. 前端路由与布局骨架  
9. `i18n` 与 message bundle 初稿  
10. 编码规范文档落库  

---

# 23. 结论

至此，第 1 阶段正式方案设计的优化增强版已完成。该文档可直接作为后续：

- 仓库初始化依据  
- CodeAgent 开发提示输入  
- 前后端联调依据  
- 数据库建模依据  
- 测试用例设计依据  
- MVP 演示范围依据  
- 中文链路与编码治理依据  

其中最重要的新增结论如下：

1. **Java 注释统一英文**  
2. **源码与数据库对象统一英文命名**  
3. **用户可见中文与内部实现文本分层**  
4. **所有关键主链路都必须按 contract 实现**  
5. **SUCCESS 回答必须与 CitationRecord 一致落库**  
6. **Phase 2 必须同步落实 UTF-8 与乱码回归测试**
