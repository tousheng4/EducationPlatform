# 《软件工程导论》课程思政智能教学辅助平台
## 第 2 阶段开发文档：仓库初始化与工程骨架落地

> 文档阶段：Phase 2 / Repository Initialization & Engineering Bootstrap  
> 适用范围：MVP 首版，直接承接 Phase 1 正式方案设计  
> 目标：把 Phase 1 的设计约束转化为“可创建仓库、可启动工程、可初始化数据库、可联通服务、可继续开发”的工程基线

---

# 1. 本阶段目标

Phase 2 不进入完整业务实现，而是完成“可开发环境”的一次性搭建，保证后续 Phase 3 可以直接进入后端核心能力开发，不再反复返工基础设施。

本阶段只做 7 类交付物：

1. 前端工程骨架
2. Java 主后端工程骨架
3. Python AI 服务骨架
4. Docker Compose 与运行时依赖编排
5. `.env.example` 与配置分层
6. 初始化脚本与演示数据结构
7. 总 README 与编码/部署基线

本阶段完成后，至少应满足：

- 仓库目录稳定，不再大改
- 三个服务都能单独启动
- SQL Server 能被后端与 AI 服务正确连接
- 前端可以访问后端健康接口
- 后端可以访问 AI 服务健康接口
- 初始化脚本可创建基础库表、默认管理员、样例课程结构
- UTF-8、防乱码、Windows Server 兼容策略已经落地到仓库层

---

# 2. 执行级约束继承（Phase 2 必须落实）

以下不是重新复述需求，而是本阶段必须落地的工程约束：

## 2.1 架构约束

采用 **单前端 + 单 Java 主后端 + 单 Python AI 服务 + 单 SQL Server + 本地文件存储** 的结构，不拆微服务，不引入消息队列，不在 Phase 2 做过度分布式设计。

## 2.2 技术约束

- Frontend：React + TypeScript + Vite + Ant Design
- Backend：Java 17 + Spring Boot 3.x
- AI Service：Python 3.9+ + FastAPI
- Database：SQL Server
- Deployment target：Windows Server
- API style：RESTful

## 2.3 编码与乱码约束

- 所有源码、脚本、Markdown、YAML、SQL、CSV 模板统一 UTF-8
- Java 注释必须全部为英文
- Java 日志与内部 key 使用英文
- 用户可见中文不直接散落在 Java 业务代码中
- 涉及中文正文的数据库字段优先使用 `NVARCHAR`
- CSV/Excel 导入导出从 Phase 2 开始设计编码策略
- PowerShell 脚本默认按 UTF-8 编写，并在脚本中显式处理控制台编码

## 2.4 主链路约束

Phase 2 虽不完成业务功能，但必须预留好以下链路的工程入口：

- 文档上传 -> 审核 -> AI 处理 -> 入检索库
- 问卷发布 -> 提交 -> 匿名脱敏 -> 统计
- 提问 -> 检索 -> 生成 -> 引用 -> 落库

## 2.5 状态机约束

需要在代码骨架中预留以下稳定枚举：

- `review_status`: `PENDING | APPROVED | REJECTED`
- `processing_status`: `NOT_PROCESSED | PROCESSING | SUCCESS | FAILED`
- `survey_status`: `DRAFT | PUBLISHED | CLOSED`
- `chat_response_status`: `SUCCESS | NO_EVIDENCE | OUT_OF_SCOPE | FAILED`

## 2.6 权限约束

角色固定为：

- `STUDENT`
- `TEACHER`
- `COURSE_ADMIN`
- `SYS_ADMIN`

并且从骨架层开始就采用“**先角色、后范围**”的访问控制模型。

---

# 3. 本阶段默认技术决策

## 3.1 仓库组织

采用 **monorepo**，原因：

1. 当前是单课程平台，规模尚不足以支撑多仓维护成本。
2. Java、Python、前端、部署脚本、样例数据、文档需要高频联动。
3. Windows Server 私有化部署下，单仓更利于交付和移交。
4. Phase 2 的核心目标是“快速起盘并稳定边界”，而不是仓库治理复杂化。

## 3.2 Java 数据访问层方案

默认选择 **MyBatis-Plus**，不选 JPA。

原因：

1. SQL Server 兼容性与 SQL 可控性更强。
2. 后续匿名问卷、统计分析、范围过滤、审计日志更容易写出可控 SQL。
3. 便于在 MVP 阶段快速完成 CRUD + 自定义查询混合开发。
4. 与国内企业级 Java 项目交接习惯更一致。

## 3.3 后端鉴权方案

默认选择：

- Spring Security
- JWT access token
- 自定义 RBAC + course/class scope interceptor

Phase 2 只完成安全骨架和 token 校验基建，不做复杂单点登录。

## 3.4 文件存储方案

默认使用 **本地文件系统存储**，目录挂载到 `storage/`：

- `uploads/`
- `previews/`
- `processed/`
- `exports/`
- `vector_index/`

不在 Phase 2 引入 MinIO、OSS 或对象存储。

## 3.5 AI 服务通信方案

Java 与 Python 之间使用 **HTTP Internal API** 通信，不直连数据库模型层，不共享 ORM。

## 3.6 任务处理方案

Phase 2 默认使用 **数据库状态 + 后端主动触发 + AI 服务同步受理 / 异步执行预留** 的轻量模式：

- 先不引入 Kafka / RabbitMQ
- 文档处理任务先由 Java 记录任务状态，再通过内部接口调用 Python
- 后续如压力增大，再在不改接口的前提下增加任务队列

---

# 4. 交付物清单（本阶段 DoD）

## 4.1 必须创建的文件/目录

```text
course-ideology-platform/
├── README.md
├── .env.example
├── .editorconfig
├── .gitattributes
├── docker-compose.yml
├── docs/
│   ├── phase1/
│   ├── phase2/
│   ├── architecture/
│   ├── api/
│   ├── deployment/
│   ├── coding-guidelines/
│   └── import_templates/
├── infra/
│   ├── nginx/
│   ├── sqlserver/
│   └── docker/
├── scripts/
│   ├── init/
│   ├── dev/
│   ├── windows/
│   └── backup/
├── sample_data/
│   ├── sql/
│   ├── csv/
│   ├── excel/
│   ├── documents/
│   └── surveys/
├── apps/
│   ├── frontend/
│   ├── backend-java/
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

## 4.2 必须可运行的服务

- `frontend`
- `backend-java`
- `ai-service-python`
- `sqlserver`

## 4.3 必须可验证的能力

- 前端首页能打开
- 后端 `/actuator/health` 返回 UP
- AI 服务 `/health` 返回 ok
- Java 后端可连接 SQL Server
- Java 后端可请求 AI 服务健康接口
- 初始化脚本可导入基础数据

---

# 5. 仓库结构设计（落地版）

## 5.1 根目录说明

### `README.md`
项目入口文档，必须包含：

- 项目简介
- 技术栈
- 目录说明
- 环境准备
- 本地启动
- Docker Compose 启动
- Windows Server 说明
- 编码说明
- 初始化说明
- 常见问题

### `.env.example`
统一列出所有服务的环境变量，不放真实密钥。

### `.editorconfig`
统一 IDE 的换行、缩进、charset、末尾换行。

### `.gitattributes`
统一文本文件行尾与编码策略，减少 Windows/Git 乱码与 CRLF 冲突。

## 5.2 `apps/frontend/`

建议采用：

- React 18
- TypeScript
- Vite
- Ant Design
- React Router
- Axios
- Zustand
- ESLint + Prettier

目录建议：

```text
apps/frontend/
├── public/
├── src/
│   ├── api/
│   ├── assets/
│   ├── components/
│   ├── constants/
│   ├── hooks/
│   ├── i18n/
│   ├── layouts/
│   ├── pages/
│   │   ├── auth/
│   │   ├── student/
│   │   ├── teacher/
│   │   └── admin/
│   ├── router/
│   ├── store/
│   ├── styles/
│   ├── types/
│   ├── utils/
│   ├── App.tsx
│   └── main.tsx
├── .env.development
├── .env.production
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 5.3 `apps/backend-java/`

建议采用单体模块化结构，不做多模块 Maven 拆分。

```text
apps/backend-java/
├── pom.xml
├── src/main/java/com/courseideology/platform/
│   ├── PlatformApplication.java
│   ├── common/
│   │   ├── api/
│   │   ├── constants/
│   │   ├── enums/
│   │   ├── exception/
│   │   ├── model/
│   │   └── util/
│   ├── config/
│   ├── security/
│   ├── modules/
│   │   ├── auth/
│   │   ├── user/
│   │   ├── role/
│   │   ├── course/
│   │   ├── classgroup/
│   │   ├── section/
│   │   ├── ideology/
│   │   ├── resource/
│   │   ├── review/
│   │   ├── survey/
│   │   ├── chat/
│   │   ├── citation/
│   │   ├── learning/
│   │   ├── analytics/
│   │   ├── audit/
│   │   ├── system/
│   │   └── importexport/
│   └── integration/
│       └── aiservice/
├── src/main/resources/
│   ├── application.yml
│   ├── application-dev.yml
│   ├── application-test.yml
│   ├── application-prod.yml
│   ├── db/
│   │   └── migration/
│   ├── mapper/
│   ├── i18n/
│   └── logback-spring.xml
└── src/test/java/
```

## 5.4 `apps/ai-service-python/`

建议采用：

- FastAPI
- Uvicorn
- Pydantic v2
- httpx
- pytest

目录建议：

```text
apps/ai-service-python/
├── app/
│   ├── main.py
│   ├── api/
│   │   ├── health.py
│   │   ├── documents.py
│   │   └── chat.py
│   ├── core/
│   │   ├── config.py
│   │   ├── logging.py
│   │   └── exceptions.py
│   ├── models/
│   │   ├── request_models.py
│   │   └── response_models.py
│   ├── services/
│   │   ├── parser_service.py
│   │   ├── chunk_service.py
│   │   ├── embedding_service.py
│   │   ├── retrieval_service.py
│   │   ├── citation_service.py
│   │   ├── scope_guard_service.py
│   │   └── chat_service.py
│   ├── providers/
│   │   ├── deepseek_provider.py
│   │   └── embedding_provider.py
│   └── utils/
├── requirements.txt
├── .env.example
└── tests/
```

## 5.5 `scripts/`

```text
scripts/
├── init/
│   ├── init-sqlserver.sql
│   ├── create-admin.ps1
│   ├── import-demo-data.ps1
│   ├── check-env.ps1
│   └── create-storage-dirs.ps1
├── dev/
│   ├── start-backend.ps1
│   ├── start-frontend.ps1
│   ├── start-ai-service.ps1
│   └── stop-local-dev.ps1
├── windows/
│   ├── install-prerequisites.ps1
│   ├── deploy-compose.ps1
│   └── backup-storage.ps1
└── backup/
```

---

# 6. 配置分层设计

## 6.1 环境分层

统一使用三套配置：

- `dev`
- `test`
- `prod`

## 6.2 配置来源原则

### 后端 Java

优先级：

1. Environment variables
2. `application-{profile}.yml`
3. 默认值

### Python AI

优先级：

1. Environment variables
2. `.env`
3. 默认值

### 前端

优先级：

1. `VITE_*` 环境变量
2. `.env.development` / `.env.production`

## 6.3 `.env.example` 建议字段

```dotenv
# Global
APP_NAME=course-ideology-platform
APP_ENV=dev
TZ=Asia/Shanghai

# SQL Server
SQLSERVER_HOST=localhost
SQLSERVER_PORT=1433
SQLSERVER_DB=course_ideology_platform
SQLSERVER_USERNAME=sa
SQLSERVER_PASSWORD=ChangeThisStrongPassword123!
SQLSERVER_ENCRYPT=false
SQLSERVER_TRUST_SERVER_CERTIFICATE=true

# Backend Java
BACKEND_PORT=8080
SPRING_PROFILES_ACTIVE=dev
JWT_SECRET=ReplaceWithLongRandomSecret
JWT_EXPIRE_MINUTES=120
FILE_STORAGE_ROOT=./storage
JAVA_TOOL_OPTIONS=-Dfile.encoding=UTF-8

# Frontend
FRONTEND_PORT=5173
VITE_API_BASE_URL=http://localhost:8080/api/v1
VITE_APP_TITLE=课程思政智能教学辅助平台

# AI Service
AI_SERVICE_HOST=localhost
AI_SERVICE_PORT=8000
AI_SERVICE_BASE_URL=http://localhost:8000
PYTHONUTF8=1

# DeepSeek / Model Proxy
DEEPSEEK_API_BASE_URL=
DEEPSEEK_API_KEY=
DEEPSEEK_MODEL=deepseek-chat
HTTP_PROXY=
HTTPS_PROXY=

# RAG Storage
VECTOR_INDEX_DIR=./storage/vector_index
UPLOAD_ROOT_DIR=./storage/uploads
PREVIEW_ROOT_DIR=./storage/previews
PROCESSED_ROOT_DIR=./storage/processed
EXPORT_ROOT_DIR=./storage/exports

# Timeouts
AI_HTTP_CONNECT_TIMEOUT_MS=3000
AI_HTTP_READ_TIMEOUT_MS=30000
MODEL_HTTP_TIMEOUT_MS=60000
```

## 6.4 配置安全规则

- `.env` 不提交
- `.env.example` 必须可读且完整
- `prod` 真实密钥只通过环境变量注入
- 前端不得暴露后端私钥类配置
- DeepSeek key 只能给后端/AI 服务使用

---

# 7. Docker Compose 设计

## 7.1 本阶段 Compose 目标

`docker-compose.yml` 只负责把基础依赖和三个服务组织起来，不追求一键生产部署，但必须可用于开发联调和演示环境初始化。

## 7.2 服务清单

- `sqlserver`
- `backend-java`
- `ai-service-python`
- `frontend`
- `nginx`（可选，Phase 2 允许预留但不强制启用）

## 7.3 Volume 挂载

- SQL Server 数据卷
- `storage/` 本地文件目录
- 日志目录

## 7.4 推荐 Compose 骨架

```yaml
version: "3.9"

services:
  sqlserver:
    image: mcr.microsoft.com/mssql/server:2022-latest
    container_name: cip-sqlserver
    environment:
      ACCEPT_EULA: "Y"
      MSSQL_SA_PASSWORD: ${SQLSERVER_PASSWORD}
      MSSQL_PID: "Developer"
    ports:
      - "1433:1433"
    volumes:
      - sqlserver-data:/var/opt/mssql
    healthcheck:
      test: ["CMD-SHELL", "/opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P ${SQLSERVER_PASSWORD} -C -Q 'SELECT 1' || exit 1"]
      interval: 20s
      timeout: 10s
      retries: 10

  backend-java:
    build:
      context: ./apps/backend-java
    container_name: cip-backend
    env_file:
      - .env
    environment:
      SPRING_PROFILES_ACTIVE: ${SPRING_PROFILES_ACTIVE}
      SQLSERVER_HOST: sqlserver
      AI_SERVICE_BASE_URL: http://ai-service-python:${AI_SERVICE_PORT}
    depends_on:
      sqlserver:
        condition: service_healthy
    ports:
      - "8080:8080"
    volumes:
      - ./storage:/app/storage

  ai-service-python:
    build:
      context: ./apps/ai-service-python
    container_name: cip-ai
    env_file:
      - .env
    environment:
      SQLSERVER_HOST: sqlserver
    depends_on:
      sqlserver:
        condition: service_healthy
    ports:
      - "8000:8000"
    volumes:
      - ./storage:/app/storage

  frontend:
    build:
      context: ./apps/frontend
    container_name: cip-frontend
    env_file:
      - .env
    ports:
      - "5173:5173"
    depends_on:
      - backend-java

volumes:
  sqlserver-data:
```

## 7.5 Windows Server 注意事项

- `storage/` 路径挂载避免中文目录名
- 避免把项目放在带空格或中文的深层路径中
- 首次部署前执行 PowerShell 创建目录
- Compose 启动前先复制 `.env.example` 为 `.env`

---

# 8. 前端工程初始化要求

## 8.1 首批页面骨架

本阶段只生成路由和占位页，不进入完整交互开发。

必须具备：

- `/login`
- `/student/home`
- `/student/chat`
- `/teacher/dashboard`
- `/teacher/resources/upload`
- `/admin/reviews`
- `/admin/system-health`
- `403`
- `404`

## 8.2 前端基础模块

必须初始化：

- Axios instance
- Request interceptor
- Response interceptor
- Auth store
- Route guard
- Layout shell
- Global error boundary
- i18n resource entry

## 8.3 中文与编码要求

- 中文文案允许放在 `src/i18n/zh-CN.ts`
- 禁止把接口字段写成中文 key
- 下载文件名展示必须预留 RFC 5987 兼容方案

---

# 9. Java 后端工程初始化要求

## 9.1 Phase 2 依赖建议

推荐最小依赖集：

- spring-boot-starter-web
- spring-boot-starter-security
- spring-boot-starter-validation
- spring-boot-starter-actuator
- mybatis-plus-boot-starter
- mssql-jdbc
- lombok
- jjwt or java-jwt
- hutool（可选，控制使用范围）
- springdoc-openapi（可选）
- logback

## 9.2 必须初始化的公共能力

- Unified response wrapper
- Global exception handler
- RequestId filter
- Security config
- JWT utility
- Base entity
- Enum package
- MyBatis-Plus config
- OpenAPI config（可选）
- Health controller / actuator
- AI service client

## 9.3 首批后端模块骨架

本阶段要求先创建空模块与基础 DTO/VO/Mapper/Service/Controller，不要求全部实现业务：

- `auth`
- `user`
- `course`
- `classgroup`
- `resource`
- `review`
- `survey`
- `chat`
- `citation`
- `audit`
- `system`

## 9.4 首批接口占位

必须能跑通或返回占位结果的接口：

- `GET /actuator/health`
- `GET /api/v1/system/health`
- `GET /api/v1/system/config-status`
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`
- `POST /api/v1/chat/sessions`
- `POST /api/v1/documents/upload`
- `POST /api/v1/reviews/{id}/approve`

其中：

- 非健康类接口可先返回 mock / not implemented 结构
- 但统一响应结构、错误码、鉴权骨架必须已经固定

## 9.5 Java 代码规范落地

从 Phase 2 起直接启用：

- JavaDoc and comments in English only
- UTF-8 source encoding
- Logback UTF-8
- `application.yml` 明确 `spring.messages.encoding=UTF-8`
- 统一时间格式与时区配置

---

# 10. Python AI 服务初始化要求

## 10.1 首批 API

必须创建以下接口：

- `GET /health`
- `POST /internal/rag/documents/process`
- `POST /internal/rag/chat/answer`

## 10.2 服务职责边界

Phase 2 只建立边界，不完成完整算法：

### `documents/process`
负责：

- 接收文档处理请求
- 校验参数
- 读取文件
- 预留解析、切片、向量化流程
- 返回结构化处理结果或失败原因

### `chat/answer`
负责：

- 接收课程范围内提问请求
- 预留 scope guard
- 预留 retrieval
- 预留 citation builder
- 返回标准回答结构

## 10.3 返回 contract（Phase 2 固定）

### 文档处理响应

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
  ],
  "errorCode": null,
  "errorMessage": null,
  "requestId": "req_xxx"
}
```

### 问答响应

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
      "documentTitle": "...",
      "sectionTitle": "...",
      "pageNo": 3,
      "chunkNo": 8,
      "quoteText": "..."
    }
  ],
  "errorCode": null,
  "errorMessage": null,
  "requestId": "req_xxx"
}
```

## 10.4 失败语义

- 参数错误：HTTP 400
- 内部处理失败：HTTP 500
- 下游模型失败：HTTP 502/500
- 业务语义失败不等于 HTTP 失败，例如 `NO_EVIDENCE` 与 `OUT_OF_SCOPE` 仍返回 HTTP 200

---

# 11. 数据库初始化范围（Phase 2）

## 11.1 本阶段数据库目标

Phase 2 不必把全量表一次建完，但至少要完成：

1. 核心用户权限表
2. 课程/班级/章节骨架表
3. 资源与审核表
4. 聊天与引用表
5. 问卷骨架表
6. 审计日志表
7. 初始化种子数据

## 11.2 首批必建表

- `sys_user`
- `sys_role`
- `sys_user_role`
- `course`
- `class_group`
- `course_section`
- `teacher_course_class_rel`
- `student_class_rel`
- `knowledge_document`
- `knowledge_chunk`
- `review_record`
- `survey`
- `survey_question`
- `survey_submission`
- `survey_answer`
- `chat_session`
- `chat_message`
- `citation_record`
- `audit_log`

## 11.3 统一字段规范

所有核心表建议带：

- `id BIGINT IDENTITY(1,1)`
- `created_at DATETIME2`
- `created_by BIGINT NULL`
- `updated_at DATETIME2`
- `updated_by BIGINT NULL`
- `is_deleted BIT DEFAULT 0`（日志表除外）

## 11.4 Unicode 字段规则

以下字段必须优先使用 `NVARCHAR`：

- 用户真实姓名
- 课程名称
- 章节名称
- 文档标题
- 文档来源说明
- 预览文本
- 问卷标题
- 题干与选项
- 聊天消息正文
- 引用原文
- 审计明细中可能包含中文的展示信息

## 11.5 初始化脚本分层

建议不把所有内容塞进一个 SQL 文件，而是拆成：

```text
sample_data/sql/
├── 001_schema.sql
├── 002_indexes.sql
├── 003_seed_roles.sql
├── 004_seed_admin.sql
├── 005_seed_course.sql
├── 006_seed_class_section.sql
└── 007_seed_demo_users.sql
```

---

# 12. 初始化脚本设计

## 12.1 `scripts/init/check-env.ps1`

职责：

- 校验 Java 17
- 校验 Python 3.9+
- 校验 Node.js
- 校验 Docker / Docker Compose
- 校验 `.env` 是否存在
- 校验必要目录是否可写

## 12.2 `scripts/init/create-storage-dirs.ps1`

职责：

- 创建 `storage/uploads`
- 创建 `storage/previews`
- 创建 `storage/processed`
- 创建 `storage/exports`
- 创建 `storage/vector_index`
- 若目录已存在则幂等通过

脚本中建议先执行：

```powershell
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 > $null
```

## 12.3 `scripts/init/init-sqlserver.sql`

职责：

- 创建数据库（如不存在）
- 切换数据库
- 创建核心表
- 创建索引
- 插入角色种子数据

## 12.4 `scripts/init/create-admin.ps1`

职责：

- 创建默认系统管理员
- 对密码做 BCrypt hash
- 若管理员已存在则跳过

默认账号建议：

- username: `admin`
- password: 仅示例，不写死到 README，改为脚本参数传入

## 12.5 `scripts/init/import-demo-data.ps1`

职责：

- 导入样例课程
- 导入样例班级
- 导入样例章节
- 导入样例教师/学生
- 复制样例文档到 `storage/uploads`

---

# 13. 演示数据结构设计

## 13.1 样例课程数据

建议只准备 1 门课程：

- `SEI-INTRO-2026`
- `软件工程导论`

## 13.2 样例班级

- `SE2023-1`
- `SE2023-2`

## 13.3 样例章节

建议首批 5 个：

1. 软件工程概论
2. 需求分析
3. 软件设计
4. 软件测试
5. 工程伦理与课程思政

## 13.4 样例账号

### 系统管理员
- `admin`

### 课程管理员
- `course_admin_01`

### 教师
- `teacher_zhang`

### 学生
- `student_001`
- `student_002`
- `student_003`

## 13.5 样例文档

放在：

- `sample_data/documents/`

建议准备：

- `software-testing-and-ethics.md`
- `requirement-analysis-overview.md`
- `course-ideology-sample.pdf`

## 13.6 样例问卷

- 课程理解反馈问卷
- 软件测试与责任伦理认知调查

---

# 14. README 结构要求

根 README 必须包含以下章节：

1. 项目简介
2. 技术栈
3. 仓库结构
4. 快速开始
5. 本地开发启动顺序
6. Docker Compose 启动方式
7. Windows Server 部署说明
8. 环境变量说明
9. 初始化数据库说明
10. 导入演示数据说明
11. 编码与防乱码说明
12. 常见问题
13. 后续开发顺序

README 中必须显式写明：

- 使用 UTF-8
- Java comments must be written in English
- SQL Server 中文字段采用 Unicode 类型
- CSV 优先导出 UTF-8 BOM 或 `.xlsx`
- PowerShell 建议启用 UTF-8 控制台

---

# 15. 本阶段建议生成的代码骨架列表

## 15.1 前端

- 登录页
- 三套布局：Student / Teacher / Admin
- Health 页面
- Upload 页面骨架
- Chat 页面骨架
- Axios 基础封装
- Auth Store
- Route Guard

## 15.2 Java 后端

- `PlatformApplication`
- `ApiResponse<T>`
- `GlobalExceptionHandler`
- `SecurityConfig`
- `JwtTokenProvider`
- `RequestIdFilter`
- `BaseEntity`
- `ReviewStatusEnum`
- `ProcessingStatusEnum`
- `SurveyStatusEnum`
- `ChatResponseStatusEnum`
- `HealthController`
- `AiServiceClient`
- `AuthController`
- `SystemController`

## 15.3 Python AI 服务

- `main.py`
- `health router`
- `documents router`
- `chat router`
- `request/response models`
- `config.py`
- `logging.py`
- `deepseek_provider.py` 占位

## 15.4 SQL

- schema 脚本
- index 脚本
- role seed 脚本
- admin seed 脚本
- demo course seed 脚本

---

# 16. Phase 2 验收标准

## 16.1 工程验收

- [ ] 目录树已创建
- [ ] `.env.example` 完整
- [ ] `.editorconfig` 已创建
- [ ] `.gitattributes` 已创建
- [ ] README 可指导新开发者启动项目

## 16.2 运行验收

- [ ] SQL Server 能启动
- [ ] Java 后端能启动并连接数据库
- [ ] Python AI 服务能启动
- [ ] 前端能启动
- [ ] Compose 能编排四个服务

## 16.3 联通验收

- [ ] 前端可请求后端 health
- [ ] 后端可请求 AI health
- [ ] 后端配置读取正常
- [ ] 初始化脚本可执行

## 16.4 编码与乱码验收

- [ ] Java 源码注释为英文
- [ ] 中文课程名入库后不乱码
- [ ] 中文问卷标题入库后不乱码
- [ ] 中文文件名在存储与响应头策略中有明确设计
- [ ] README 明确说明 UTF-8 规范

---

# 17. 风险与规避

## 17.1 Windows 与容器路径差异

规避：

- 所有挂载目录集中到项目根目录 `storage/`
- 不使用中文路径
- 不依赖硬编码盘符

## 17.2 SQL Server 首次启动慢

规避：

- Compose 加 healthcheck
- 后端依赖 `service_healthy`

## 17.3 PowerShell 乱码

规避：

- 所有脚本开头设置 UTF-8 输出
- README 明确建议 `chcp 65001`

## 17.4 环境变量缺失导致联调失败

规避：

- `check-env.ps1` 先校验
- 后端与 AI 启动时输出缺失变量清单

## 17.5 前后端联调口径不一致

规避：

- Phase 2 即固定统一响应结构
- 固定 `requestId`
- 固定状态枚举与错误码

---

# 18. Phase 2 完成后的直接进入点

Phase 2 完成后，下一步应直接进入 Phase 3 的后端核心能力开发，顺序固定如下：

1. 用户与权限
2. 课程与班级绑定
3. 资源上传与审核
4. 文档处理任务联通
5. 聊天与引用链路
6. 问卷提交链路
7. 审计与统计

不建议在 Phase 2 之后先去重构目录、重写 Compose、改大类命名，这些都应在本阶段一次性定住。

---

# 19. 结论

第 2 阶段的核心不是“写几个启动脚手架”，而是**固定工程边界**。只要本文件中的目录、配置、脚本、环境变量、Compose、初始化数据和编码规范一次性落稳，后续业务开发就可以沿着稳定骨架推进，而不会在 Windows Server、SQL Server、乱码、路径、服务通信和仓库结构上反复返工。

本阶段的落地标准只有一句话：

**新开发者拿到仓库后，可以在最短路径内把工程跑起来，并具备继续开发第 3 阶段核心能力的全部基础。**
