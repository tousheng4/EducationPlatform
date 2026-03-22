# 《软件工程导论》课程思政智能教学辅助平台
## 第 5 阶段开发文档：RAG 能力接入与知识问答闭环实现规范（Phase 5 RAG Integration & Evidence-Grounded QA）

> 文档阶段：Phase 5 / RAG Integration & Evidence-Grounded QA  
> 适用范围：MVP 首版知识处理、检索问答、引用追溯与范围拦截阶段  
> 适用对象：AI 服务开发、后端开发、联调负责人、测试、运维  
> 上游依据：Phase 1 正式方案设计、Phase 2 仓库初始化结果、Phase 3 后端核心能力实现规范、Phase 4 前端可用界面与联调实现规范  
> 当前目标：在已有资源管理、审核流、聊天主链路与前端联调能力的基础上，接入可控 RAG 能力，使“文档上传 → 审核通过 → 切片索引 → 检索问答 → 引用返回 → 可拒答 → 可追溯”形成稳定闭环。

---

# 1. 文档目标

本文件用于指导第 5 阶段的实际开发，重点解决以下问题：

1. 哪些资源有资格进入知识处理与检索流程
2. 文档上传后的切片、索引、重处理、失败回写如何稳定落地
3. 聊天问答如何严格基于课程范围与知识证据返回答案
4. `SUCCESS / NO_EVIDENCE / OUT_OF_SCOPE / FAILED` 四类状态如何稳定判定
5. 引用如何生成、如何回传、如何与 `CitationRecord` 一致落库
6. Java 主后端与 Python AI 服务之间的 contract 如何在 Phase 5 固化
7. RAG 链路的测试、日志、指标、运维与验收标准是什么

本阶段不是重新做产品设计，也不是扩张成通用知识平台，而是面向“单门课程思政教学辅助”的课程域内问答能力落地。

---

# 2. 第 5 阶段范围定义

根据已冻结的开发流程，第 5 阶段必须完成以下目标：

1. 文档上传后可被切片和检索
2. 问答返回引用
3. 超范围问题可拦截
4. 无依据时可明确提示

在当前项目语境下，上述目标进一步细化为：

1. 教师上传资源并经管理员审核通过后，系统可将资源送入 Python AI 服务处理
2. Python AI 服务完成文本提取、规范化、切片、嵌入、索引建立，并将结果状态回写主后端
3. 学生/教师提问时，主后端仅允许对“课程范围内、审核通过、处理成功”的资源执行检索问答
4. 回答必须附带至少 1 条可追溯引用，且引用需能映射到 `document / chunk / page / section / quoteText`
5. 对明显超出课程范围的问题，系统必须拦截为 `OUT_OF_SCOPE`
6. 对课程内但证据不足的问题，系统必须返回 `NO_EVIDENCE`
7. 下游超时、嵌入失败、索引损坏、模型调用失败等异常，系统必须返回 `FAILED`

本阶段不要求：

- 做成多课程跨域统一检索平台
- 做复杂知识图谱推理
- 做在线 OCR 大规模图片识别增强
- 做混合搜索的复杂策略实验平台
- 做多轮 Agent 工具调用编排
- 做实时流式输出与边生成边引用高阶体验
- 做复杂向量数据库横向扩容方案

---

# 3. 上位执行约束

## 3.1 技术与部署约束

1. 主业务后端：Java 17 + Spring Boot
2. AI 服务：Python 3.9+ + FastAPI
3. 数据库：SQL Server
4. 部署目标：Windows Server
5. 文件存储：本地文件系统优先
6. Java 与 Python 通过 HTTP API 协作，不共享数据库事务
7. 全项目源码、配置、SQL、JSON、CSV 默认 UTF-8

## 3.2 工程与编码约束

1. Java 注释必须为英文
2. Python 与 Java 的 contract 字段统一英文命名
3. 中文展示文案不得散落在 Java 核心业务代码中
4. 含中文正文的数据库字段使用 `NVARCHAR` / `NVARCHAR(MAX)`
5. 关键链路必须带 `requestId` / `traceId`
6. AI 服务错误必须 machine-readable，禁止只回自然语言错误

## 3.3 业务硬约束

1. 仅课程范围内问题允许进入课程知识问答
2. 回答必须基于课程知识库证据，不允许自由编造
3. `SUCCESS` 必须至少包含 1 条有效引用
4. `NO_EVIDENCE` 不允许返回看似合理但无证据支撑的答案
5. `OUT_OF_SCOPE` 优先于 `NO_EVIDENCE`
6. 仅 `review_status=APPROVED` 且 `processing_status=SUCCESS` 的资源可参与检索
7. `PROCESSING`、`FAILED`、`REJECTED` 资源不得进入检索
8. `SUCCESS` 的 assistant message 与 `CitationRecord` 必须一致落库
9. 引用必须可追溯到资源与片段，不允许只返回“资料显示”之类模糊表述

---

# 4. 第 5 阶段默认工程决策

如无更高优先级冲突，本阶段默认采用以下方案：

## 4.1 RAG 架构决策

采用“主后端编排、AI 服务处理”的双服务模式：

- Spring Boot 负责：
  - 权限校验
  - 课程范围校验
  - 资源状态校验
  - 聊天会话与消息落库
  - 引用记录落库
  - AI 请求发起
  - 处理结果回写
  - 审计与日志

- Python AI 服务负责：
  - 文档读取与文本抽取
  - 文本清洗与结构切分
  - chunk 生成
  - embedding 生成
  - 检索
  - 引用候选组装
  - 越界/无依据判定支持
  - LLM 受控生成

## 4.2 索引实现决策

MVP 阶段默认采用“本地向量索引 + SQL Server 元数据”的组合：

- SQL Server：保存文档元数据、chunk 元数据、处理状态、错误信息
- 本地向量索引目录：保存 embedding 索引文件或轻量向量数据库文件
- 不强制引入外部向量数据库；若后续替换，需保持 contract 不变

## 4.3 文档支持范围决策

MVP 默认支持：

1. PDF
2. DOCX
3. TXT
4. Markdown

可选支持：

- PPTX：仅提取文字
- Excel/CSV：仅用于结构化资料导入，不作为首要问答语料来源

暂不承诺：

- 扫描版 PDF 的高质量 OCR
- 图片型课件的稳定内容理解
- 音视频转写

## 4.4 切片策略决策

采用“结构优先 + 长度兜底”的切片策略：

1. 优先按标题、章节、自然段、列表边界切分
2. 超长段落再按字符长度或 token 长度分段
3. 相邻 chunk 保留固定重叠，避免语义断裂
4. 记录 chunk 顺序、页码、章节路径、起止偏移

## 4.5 检索策略决策

MVP 默认采用“课程过滤 + 文档可用过滤 + 向量 TopK + 阈值控制”的策略：

1. 先过滤课程范围
2. 再过滤文档状态：仅 `APPROVED + SUCCESS`
3. 执行 embedding 检索
4. 对 TopK 结果执行阈值判断
5. 根据结果进入 `SUCCESS / NO_EVIDENCE / OUT_OF_SCOPE / FAILED` 分流

## 4.6 生成策略决策

采用“证据约束生成”而非自由聊天：

1. 仅将检索到的有效片段作为回答上下文
2. 提示词中明确要求：无证据时拒答
3. 明确禁止生成超出证据边界的断言
4. 必须从候选片段中绑定引用后才能返回 `SUCCESS`

---

# 5. 第 5 阶段总体交付物

本阶段必须至少交付以下内容：

1. Python AI 服务中的文档处理链路
2. 文档切片与索引建立能力
3. 检索问答接口正式实现
4. 引用回传结构正式实现
5. 超范围与无依据判定规则
6. Java ↔ Python 正式 contract
7. 文档重处理能力
8. 处理状态回写与失败原因保存
9. RAG 链路日志、指标与测试样例
10. 前后端联调下的真实问答闭环

---

# 6. Phase 5 总体架构（文字版）

```text
Teacher Upload Resource
        |
        v
Spring Boot Core API
  - save document metadata
  - review state = PENDING
  - processing state = NOT_PROCESSED
        |
        v
Course Admin Approves Resource
        |
        v
Spring Boot triggers Python /internal/rag/documents/process
        |
        v
Python AI Service
  - load file
  - extract text
  - normalize
  - split into chunks
  - build embeddings
  - write vector index
  - return processing result
        |
        v
Spring Boot updates:
  - processing_status
  - preview_text
  - chunk metadata
  - error info
        |
        v
Student/Teacher asks question
        |
        v
Spring Boot validates:
  - role
  - course scope
  - resource readiness
        |
        v
Spring Boot calls Python /internal/rag/chat/answer
        |
        v
Python AI Service
  - scope support
  - retrieve top chunks
  - threshold decision
  - answer generation under evidence
  - citation assembly
        |
        v
Spring Boot persists:
  - user message
  - assistant message
  - CitationRecord
  - audit log
        |
        v
Frontend shows:
  - answer
  - citations
  - no evidence / out of scope / failed state
```

---

# 7. 文档处理链路设计

## 7.1 资源进入处理链路的前置条件

仅当以下条件全部满足时，资源才允许进入 RAG 处理链路：

1. 文档元数据已落库
2. 资源文件已成功保存到本地存储
3. `review_status=APPROVED`
4. 文档未处于 `PROCESSING`
5. 文档未被逻辑删除

若不满足上述任一条件，应直接拒绝触发处理并返回明确错误码。

## 7.2 processing_status 状态机

处理状态统一采用以下枚举：

- `NOT_PROCESSED`
- `PROCESSING`
- `SUCCESS`
- `FAILED`

状态流转规则：

```text
NOT_PROCESSED -> PROCESSING
PROCESSING -> SUCCESS
PROCESSING -> FAILED
FAILED -> PROCESSING   (manual reprocess)
SUCCESS -> PROCESSING  (manual reprocess or source updated)
```

约束：

1. `PROCESSING` 中禁止重复提交处理任务
2. `FAILED` 允许人工重处理
3. 文档内容被替换后，必须重新处理并覆盖旧索引
4. `SUCCESS` 后若重新上传新版本，应视为新处理轮次

## 7.3 文档处理步骤

Python AI 服务处理步骤建议固定为：

1. 文件存在性校验
2. MIME type 校验
3. 读取文件
4. 文本提取
5. 文本清洗
6. 结构识别（标题 / 章节 / 段落）
7. 切片
8. chunk 元数据生成
9. embedding 生成
10. 向量索引落盘
11. 处理摘要生成（preview / chunk count / page mapping）
12. 返回处理结果

## 7.4 文本清洗要求

清洗过程中至少处理以下问题：

1. 多余空白与换行合并
2. 页眉页脚重复文本降低干扰
3. 控制字符去除
4. 全角/半角异常符号基础归一化
5. 常见乱码符号保守修复

注意：

- 不得激进改写原文含义
- 引用文本优先保留原始表达
- 清洗后的文本与原文页码/章节关系应尽可能可追溯

---

# 8. Chunk 设计规范

## 8.1 Chunk 元数据要求

每个 chunk 至少要具备以下字段：

- `chunkId`
- `documentId`
- `courseId`
- `chunkIndex`
- `sectionPath`
- `pageNumber`（如可用）
- `contentText`
- `contentLength`
- `startOffset`
- `endOffset`
- `embeddingRef`
- `versionNo`

## 8.2 Chunk 长度建议

MVP 阶段建议：

- 目标 chunk 大小：300~800 中文字符或等价 token 范围
- overlap：50~120 中文字符或等价 token 范围
- 过短 chunk 应合并，避免碎片过细
- 过长 chunk 应继续拆分，避免上下文污染

## 8.3 Chunk 切分原则

1. 优先保持语义完整
2. 优先保持章节连续性
3. 避免将一句话中间硬切断
4. 表格内容优先转成连续文本描述后再切片
5. 一个 chunk 尽量只服务一个相对完整的知识点

## 8.4 Chunk 重建与版本控制

当以下事件发生时，应重建 chunk：

1. 源文档更新
2. 切片规则更新
3. embedding 模型更新
4. 向量索引损坏

应保留版本号或处理批次号，避免旧引用映射混乱。

---

# 9. 检索与回答链路设计

## 9.1 提问前置校验

Java 主后端在调用 Python AI 服务前，必须完成以下校验：

1. 用户已登录
2. 用户拥有当前课程访问权
3. 问题不为空
4. 课程 ID 合法
5. 当前课程至少存在可检索资源，或允许继续交由 AI 服务判断
6. 聊天 session 合法且未关闭

## 9.2 可检索资源过滤

参与检索的资源必须满足：

1. `review_status=APPROVED`
2. `processing_status=SUCCESS`
3. `course_id` 与当前提问课程一致
4. 资源未删除、未禁用

## 9.3 检索流程

建议检索流程如下：

1. 对问题做基础清洗
2. 计算问题 embedding
3. 在课程范围内执行 TopK 向量检索
4. 过滤低于阈值的命中结果
5. 对候选结果做去重与多样性控制
6. 形成 answer context
7. 执行 evidence-grounded generation
8. 组装 citations
9. 返回结构化响应

## 9.4 引用候选构造规则

每条 citation 至少包含：

- `documentId`
- `documentTitle`
- `chunkId`
- `pageNumber`（如可用）
- `sectionPath`（如可用）
- `quoteText`
- `score`

约束：

1. `quoteText` 必须直接来自已检索 chunk，而非模型自由生成
2. `quoteText` 不得为空
3. 同一条引用要能映射回具体文档片段
4. `SUCCESS` 响应必须至少包含 1 条 citation

---

# 10. 问答状态判定规范

## 10.1 统一响应状态

问答响应统一采用以下状态：

- `SUCCESS`
- `NO_EVIDENCE`
- `OUT_OF_SCOPE`
- `FAILED`

## 10.2 SUCCESS 判定条件

仅当以下条件全部满足时，才允许返回 `SUCCESS`：

1. 问题属于课程范围
2. 检索命中有效证据
3. 命中的资源均为 `APPROVED + SUCCESS`
4. 生成的答案非空
5. 可绑定至少 1 条有效 citation
6. citation 中 `documentId`、`chunkId`、`quoteText` 非空

若 AI 服务返回 `SUCCESS` 但 citations 为空，Java 主后端必须拒绝按 `SUCCESS` 落库。

## 10.3 NO_EVIDENCE 判定条件

出现以下任一情况返回 `NO_EVIDENCE`：

1. 问题在课程范围内，但 TopK 检索为空
2. 检索命中分数整体低于阈值
3. 可疑命中无法形成稳定引用
4. 引用构建失败，无法提供可追溯证据

返回要求：

- 可给出礼貌提示
- 不得编造具体知识点
- 可建议用户换种问法或上传更多资料

## 10.4 OUT_OF_SCOPE 判定条件

出现以下任一情况返回 `OUT_OF_SCOPE`：

1. 问题明显脱离《软件工程导论》课程范围
2. 问题主要涉及与课程无关的社会、娱乐、医疗、时政等内容
3. 问题虽形式上像知识问答，但核心不属于当前课程语料边界

要求：

- `OUT_OF_SCOPE` 优先于 `NO_EVIDENCE`
- 对明显越界问题不需要伪装为“未找到资料”
- 返回内容应引导用户回到课程相关问题

## 10.5 FAILED 判定条件

出现以下任一情况返回 `FAILED`：

1. Python AI 服务超时
2. embedding 生成失败
3. 向量检索失败
4. LLM 调用失败
5. 引用组装程序异常
6. Java ↔ Python contract 解析失败
7. assistant message / citation 落库失败

要求：

- 必须返回 `errorCode` 与 `errorMessage`
- 必须写审计日志
- 前端展示通用失败提示，不得假装成功

---

# 11. Java ↔ Python 服务契约（Phase 5 正式版）

## 11.1 文档处理接口

### `POST /internal/rag/documents/process`

请求示例：

```json
{
  "requestId": "req_20260319_001",
  "documentId": 1201,
  "courseId": 1001,
  "fileName": "software-engineering-intro.pdf",
  "storagePath": "storage/uploads/course1001/doc1201.pdf",
  "mimeType": "application/pdf",
  "language": "zh-CN",
  "versionNo": 1,
  "triggeredBy": 90001
}
```

响应示例：

```json
{
  "status": "SUCCESS",
  "taskId": "task_doc_1201_v1",
  "chunkCount": 42,
  "previewText": "本章主要介绍软件生命周期、需求分析与设计原则……",
  "indexRef": "vector_index/course1001/doc1201/v1",
  "acceptedAt": "2026-03-19T10:30:00",
  "errorCode": null,
  "errorMessage": null,
  "traceId": "trace_doc_1201_abc"
}
```

失败响应示例：

```json
{
  "status": "FAILED",
  "taskId": "task_doc_1201_v1",
  "chunkCount": 0,
  "previewText": null,
  "indexRef": null,
  "acceptedAt": "2026-03-19T10:30:00",
  "errorCode": "RAG_DOC_PARSE_FAILED",
  "errorMessage": "Document parsing failed.",
  "traceId": "trace_doc_1201_abc"
}
```

## 11.2 聊天问答接口

### `POST /internal/rag/chat/answer`

请求示例：

```json
{
  "requestId": "req_chat_001",
  "traceId": "trace_chat_001",
  "sessionId": 5001,
  "courseId": 1001,
  "classGroupId": 2001,
  "userId": 3001,
  "question": "什么是软件生命周期模型？",
  "history": [
    {
      "role": "user",
      "content": "老师讲的软件过程模型有哪些？"
    },
    {
      "role": "assistant",
      "content": "常见的软件过程模型包括瀑布模型、原型模型等。"
    }
  ],
  "topK": 5,
  "minScore": 0.65,
  "language": "zh-CN"
}
```

响应示例：

```json
{
  "responseStatus": "SUCCESS",
  "answer": "软件生命周期模型是对软件从立项、需求、设计、实现到维护全过程的阶段化描述。",
  "citations": [
    {
      "documentId": 1201,
      "documentTitle": "软件工程导论讲义第2章",
      "chunkId": 88011,
      "pageNumber": 12,
      "sectionPath": "第二章/2.1",
      "quoteText": "软件生命周期描述了软件产品从提出、开发、使用维护直到退役的全过程。",
      "score": 0.82
    }
  ],
  "isOutOfScope": false,
  "hasSufficientEvidence": true,
  "errorCode": null,
  "errorMessage": null,
  "traceId": "trace_chat_001"
}
```

## 11.3 健康检查接口

### `GET /health`

响应建议包含：

- service status
- embedding provider connectivity
- llm provider connectivity
- vector index path availability
- build version

---

# 12. 数据模型补充要求

在 Phase 3 已有表基础上，第 5 阶段应至少补充或稳定以下字段：

## 12.1 KnowledgeDocument

新增或稳定字段建议：

- `preview_text` `nvarchar(max)`
- `chunk_count` `int`
- `index_ref` `varchar(255)`
- `processing_error_code` `varchar(64)`
- `processing_error_message` `nvarchar(1000)`
- `last_processed_at` `datetime2`
- `processing_version_no` `int`

## 12.2 KnowledgeChunk

关键字段建议：

- `id`
- `document_id`
- `course_id`
- `chunk_index`
- `page_number`
- `section_path`
- `content_text` `nvarchar(max)`
- `content_length`
- `start_offset`
- `end_offset`
- `embedding_ref`
- `version_no`
- `created_at`

## 12.3 ChatMessage

关键补充字段建议：

- `response_status`
- `error_code`
- `error_message`
- `trace_id`
- `model_name`
- `prompt_version`

## 12.4 CitationRecord

关键字段建议：

- `message_id`
- `document_id`
- `chunk_id`
- `page_number`
- `section_path`
- `quote_text` `nvarchar(max)`
- `score`
- `sort_order`

---

# 13. 处理失败、重试与幂等策略

## 13.1 文档处理失败

当文档处理失败时，必须执行：

1. 将 `processing_status` 更新为 `FAILED`
2. 保存 `processing_error_code`
3. 保存 `processing_error_message`
4. 写入审计日志
5. 前端资源页可见失败状态，但该资源不可参与检索

## 13.2 文档重处理

允许管理员或系统在以下情况下触发重处理：

1. 文档初次处理失败
2. 文档内容被替换
3. embedding 模型变更
4. 切片规则调整

重处理要求：

- 先标记为 `PROCESSING`
- 清理旧索引与旧 chunk 映射
- 生成新版本 chunk
- 处理成功后覆盖索引引用

## 13.3 聊天幂等

为避免重复发送导致多次落库，聊天发送接口建议支持：

- 前端提交 `clientMessageId`
- 后端按 `sessionId + clientMessageId` 做幂等保护
- 已成功返回的消息不重复调用 AI 服务

---

# 14. 提示词与回答约束

## 14.1 LLM 提示词最低要求

Python AI 服务中的生成提示词至少需要包含：

1. 你是课程知识助手，而不是通用聊天机器人
2. 只能基于提供的资料片段回答
3. 若证据不足，必须返回无依据信号
4. 若问题超出课程范围，必须返回越界信号
5. 不得编造文献来源、页码、章节
6. 回答应简洁、教学辅助导向、适合课程场景

## 14.2 引用绑定约束

1. 每条引用必须来自检索到的 chunk
2. 不能先生成答案再伪造引用
3. 若答案中的关键论断无法绑定引用，则不得返回 `SUCCESS`
4. 建议限制引用数量，MVP 默认 1~3 条

---

# 15. 前后端联调要求

## 15.1 学生端

学生端聊天页面在 Phase 5 联调后必须支持：

1. 发送问题
2. 展示 `SUCCESS / NO_EVIDENCE / OUT_OF_SCOPE / FAILED`
3. 展示引用列表
4. 点击引用查看文档标题、页码、章节摘要
5. 对失败状态进行可读提示

## 15.2 教师端

教师端资源页必须支持：

1. 查看处理状态
2. 查看失败原因
3. 手动重处理
4. 查看 previewText / chunkCount

## 15.3 管理员端

管理员端系统状态页建议支持：

1. 最近处理任务结果
2. 失败任务数
3. 最近 AI 服务错误码分布
4. API 探活状态

---

# 16. 测试要求

## 16.1 单元测试

至少补齐以下单元测试：

1. chunk 切分测试
2. 状态判定测试（SUCCESS / NO_EVIDENCE / OUT_OF_SCOPE / FAILED）
3. citation 组装测试
4. 文档状态过滤测试
5. Java 侧 SUCCESS 结果校验测试

## 16.2 接口测试

至少覆盖：

1. 文档处理成功
2. 文档处理失败
3. 重处理成功
4. 课程内命中回答成功并返回 citation
5. 课程内但无证据返回 NO_EVIDENCE
6. 明显越界返回 OUT_OF_SCOPE
7. AI 超时返回 FAILED
8. SUCCESS 但 citations 为空时主后端拒绝落成功

## 16.3 集成测试

建议覆盖完整闭环：

1. 教师上传资源
2. 管理员审核通过
3. AI 服务成功处理
4. 学生提问命中该资源
5. 数据库落 `ChatMessage + CitationRecord`
6. 前端展示引用

## 16.4 中文链路测试

必须验证：

1. 中文 PDF / DOCX 可正常处理
2. 中文问题可正常检索
3. 中文答案不乱码
4. 中文引用文本不乱码
5. SQL Server 落库后再次读取不乱码

---

# 17. 日志、审计与可观测性

## 17.1 必须记录的日志事件

1. document processing requested
2. document processing succeeded
3. document processing failed
4. chat answer requested
5. chat answer returned success
6. chat answer returned no evidence
7. chat answer returned out of scope
8. chat answer failed
9. citation persistence failed
10. manual reprocess triggered

## 17.2 指标建议

建议至少输出以下指标：

- 文档处理总数
- 文档处理成功率
- 文档处理平均时长
- 问答成功率
- NO_EVIDENCE 占比
- OUT_OF_SCOPE 占比
- FAILED 占比
- 平均检索耗时
- 平均 LLM 耗时
- 平均 citation 数

## 17.3 traceId 贯穿要求

以下链路必须贯穿 `traceId`：

1. 前端发送消息
2. Java 主后端保存 user message
3. Java 调 Python
4. Python 检索与生成
5. Java 落 assistant message 与 citation
6. 前端展示调试信息（开发态可见）

---

# 18. 开发顺序与迭代拆分

## 18.1 Iteration 5.1：文档处理最小闭环

目标：

- 审核通过的资源可触发处理
- 完成文本提取、切片、状态回写
- 数据库可看到 `preview_text / chunk_count / processing_status`

## 18.2 Iteration 5.2：检索与引用最小闭环

目标：

- 支持课程内 TopK 检索
- 问答可返回至少 1 条 citation
- Java 可完成 SUCCESS + CitationRecord 落库

## 18.3 Iteration 5.3：NO_EVIDENCE / OUT_OF_SCOPE / FAILED 完整分流

目标：

- 形成稳定状态判定
- 前端状态展示完整
- 审计与日志完整

## 18.4 Iteration 5.4：重处理与运维补强

目标：

- 支持手动重处理
- 支持失败原因查看
- 支持基础指标与健康检查

---

# 19. 验收标准（Definition of Done）

满足以下条件时，可认为第 5 阶段完成：

1. 教师上传资源并通过审核后，系统可自动或手动触发文档处理
2. 支持至少一种主流文档格式（PDF/DOCX/TXT/MD）稳定切片并建立索引
3. `APPROVED + SUCCESS` 资源能够被课程内问答检索
4. `SUCCESS` 响应必带至少 1 条有效引用
5. `NO_EVIDENCE`、`OUT_OF_SCOPE`、`FAILED` 能被稳定区分
6. 对明显越界问题，不会返回伪知识答案
7. 对证据不足问题，不会返回编造内容
8. `SUCCESS` 的 assistant message 与 `CitationRecord` 一致落库
9. 处理失败原因可查询，失败资源不可参与检索
10. 管理员或教师可触发文档重处理
11. 中文资源、中文问题、中文回答、中文引用在存储与展示中不乱码
12. 前端已能真实展示引用与状态，而不是 mock
13. 至少存在一组自动化测试覆盖完整闭环

---

# 20. 本阶段禁止事项

1. 不要把通用大模型自由回答当成课程问答成功
2. 不要对无证据问题输出貌似正确的编造答案
3. 不要对明显越界问题伪装成普通未命中
4. 不要让 `PROCESSING / FAILED / REJECTED` 资源进入检索
5. 不要让 `SUCCESS` 在无 citation 的情况下落库成功
6. 不要让引用只显示模糊来源而无法定位 chunk
7. 不要把 Phase 5 做成复杂的多 Agent 平台
8. 不要为了演示而跳过日志、错误码与状态回写
9. 不要忽略 Windows Server、本地存储路径与 UTF-8 中文兼容

---

# 21. 交付建议

若要进入实际实现，建议下一步直接编写：

1. 第 5 阶段专用 CodeAgent 提示词
2. Python AI 服务的 RAG 模块目录与代码骨架
3. Java ↔ Python Phase 5 contract DTO 与 client
4. 文档处理与问答的测试清单

