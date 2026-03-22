# Course Ideology Platform (课程思政智能教学辅助平台)

> **Phase 6 — Testing, docs, scripts, and demo readiness**  
> Intelligent teaching assistance with AI Q&A, document RAG, surveys, and role-based workflows.

---

## Project summary

Monorepo: **Java (Spring Boot)** API, **Python (FastAPI)** AI/RAG service, **React (Vite + Ant Design)** frontend, **SQL Server** database. Optimized for **Windows Server** and **PowerShell** operations; all artifacts target **UTF-8**.

---

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18 + TypeScript + Vite + Ant Design 5 |
| Backend | Java 17 + Spring Boot 3.x + Spring Security + JPA |
| AI service | Python 3.9+ + FastAPI + FAISS + sentence-transformers / LLM API |
| Database | SQL Server 2019/2022 |
| Deployment | Windows Server / Docker Compose |

---

## Repository structure

```
EducationPlatform/
├── src/                          ← Spring Boot (root Maven project)
├── pom.xml, mvnw.cmd
├── frontend/                     ← React app
├── ai-service/                   ← FastAPI AI service
├── docs/
│   ├── api/                      ← Java ↔ Python contract
│   ├── architecture/
│   ├── coding-guidelines/        ← Encoding & i18n
│   ├── deployment/               ← Windows, Docker, env, health, backup
│   ├── init/                     ← init scripts usage
│   ├── sample-data/              ← Demo data & encoding notes
│   └── import_templates/
├── scripts/
│   ├── init/                     ← check-env, SQL init, admin, demo import
│   ├── dev/                      ← start-backend, start-ai, start-frontend
│   ├── smoke/                    ← api-smoke.ps1
│   └── windows/
├── sample_data/                  ← seed SQL, CSV templates, survey samples
├── storage/                      ← runtime (git-ignored)
├── tests/
│   ├── api/http/                 ← REST Client / curl-style samples
│   ├── integration/              ← How to run cross-service tests
│   └── e2e/                      ← Placeholder for browser E2E
├── .env.example
├── docker-compose.yml
└── README.md
```

---

## Prerequisites

| Tool | Version |
|------|---------|
| JDK | 17+ |
| Python | 3.9+ |
| Node.js | 18+ |
| SQL Server | 2019/2022 (dev); tests default to **H2** — see below |
| Docker Desktop | optional |

---

## 快速开始

### 1. 准备环境（只做一次）

在项目根目录（你当前路径类似）执行：

```powershell
cd <Your Path>\IdeaProjects\EducationPlatform

# 复制环境变量模板
Copy-Item .env.example .env

# 编辑环境变量文件
notepad .env

# 确保 .env 里至少有：
# - SQLSERVER_HOST
# - SQLSERVER_PORT
# - SQLSERVER_USER
# - SQLSERVER_PASSWORD
# - SQLSERVER_DATABASE
# - JWT_SECRET
# - FILE_STORAGE_ROOT
# - AI_SERVICE_BASE_URL
# - AI_INTERNAL_KEY
# - VITE_API_BASE_URL

# 创建存储目录
.\scripts\init\create-storage-dirs.ps1

# 检查环境变量
.\scripts\init\check-env.ps1
```

**详细说明：** `docs/deployment/environment-variables.md`, `docs/init/check-env.md`

---

### 2. 初始化 SQL Server（数据库建表 + schema）

如果你还没初始化过数据库：

```powershell
# 设置代码页为 UTF-8（重要！）
chcp 65001

# 初始化数据库
sqlcmd -S localhost,1433 -U sa -P "YourPassword" -f 65001 -i scripts\init\init-sqlserver.sql

# 创建管理员账号
.\scripts\init\create-admin.ps1

# 导入演示数据
.\scripts\init\import-demo-data.ps1
```

**默认账号：**
- 管理员：`admin` / `Admin@123456`（首次登录后建议立刻改密码）
- 演示账号：`teacher_demo` / `Teacher@123456`、`student_demo` / `Student@123456`

**详细说明：** `docs/init/init-sqlserver.md`, `docs/init/create-admin.md`, `docs/init/import-demo-data.md`

---

### 3. 三个终端分别启动服务（关键步骤）

#### 终端 A：Java 后端

```powershell
.\scripts\dev\start-backend.ps1
# 健康检查：http://localhost:8080/actuator/health
```

#### 终端 B：Python AI 服务

```powershell
.\scripts\dev\start-ai-service.ps1
# 健康检查：http://localhost:8000/health
```

#### 终端 C：前端

```powershell
.\scripts\dev\start-frontend.ps1
# 前端地址：http://localhost:5173
```

---

### 4. 验证是否都起来了

打开浏览器访问以下地址确认服务状态：

| 服务 | 地址 | 预期结果 |
|------|------|---------|
| Java 后端 | http://localhost:8080/actuator/health | `status: UP` |
| Java 系统健康 | http://localhost:8080/api/v1/system/health | `code: 0`, `status: UP` |
| AI 服务 | http://localhost:8000/health | `status: ok` |
| 前端 | http://localhost:5173 | 登录页面 |

---

## Docker Compose

```powershell
docker-compose up -d
```

**详细说明：** `docs/deployment/docker-compose.md`

---

## 健康检查

| 服务 | 端点 | 预期 |
|------|------|------|
| Java | `GET /actuator/health` | `status: UP` |
| Java | `GET /api/v1/system/health` | `code: 0`, 可选 `requestId` |
| AI | `GET /health` | `status: ok` 或 `degraded` |

**冒烟测试脚本（PowerShell）：**

```powershell
.\scripts\smoke\api-smoke.ps1
```

---

## 测试执行

### Java (JUnit)

```powershell
# 需要 UTF-8 JVM（在 pom.xml surefire argLine 中配置）
.\mvnw.cmd test
```

默认 **`test`** profile 使用 **H2** 内存数据库（`application-test.yml`），所以 CI 不需要 SQL Server。如需指向 SQL Server，覆盖 JDBC 属性（`docs/deployment/environment-variables.md`）。

### Python (pytest)

```powershell
cd ai-service
pip install -r requirements.txt
pytest tests/ -v
```

### Frontend (Vitest)

```powershell
cd frontend
npm install
npm run test
```

### 集成 / E2E 测试

- `tests/integration/README.md` — 约定和命令  
- `tests/e2e/README.md` — 手动检查清单 / 未来 Playwright  

---

## 编码和中文内容

规则总结：UTF-8 源码，`NVARCHAR` + `N'...'` 在 SQL 中，`sqlcmd -f 65001`，CSV UTF-8-BOM 用于 Excel，Python `PYTHONUTF8=1`。完整指南：`docs/coding-guidelines/encoding-and-i18n.md`, `docs/sample-data/chinese-encoding.md`。

---

## API 契约（Java ↔ Python）

`docs/api/java-python-contract.md` — 文档说明处理流程、聊天回答、状态（`SUCCESS`, `NO_EVIDENCE`, `OUT_OF_SCOPE`, `FAILED`）、引用。

---

## 部署文档

| 文档 | 内容 |
|----------|------|
| `docs/deployment/windows-server.md` | Windows Server 安装 |
| `docs/deployment/docker-compose.md` | Compose 使用 |
| `docs/deployment/environment-variables.md` | 环境变量参考 |
| `docs/deployment/storage-and-backup.md` | 文件 + 数据库备份 |
| `docs/deployment/health-and-troubleshooting.md` | 健康检查 + 常见错误 |
| `docs/deployment/quick-start.md` | 遗留快速参考 |

---

## Phase 6 完成范围

- [x] Java 单元/切片测试：auth、health、聊天状态、审核/处理编排器、调查匿名统计形状、课程范围、全局错误、requestId 工具  
- [x] Python 测试：health、文档契约、聊天状态机（模拟 RAG）、UTF-8 用例  
- [x] 前端测试：登录页面、路由守卫、403 页面  
- [x] 冒烟测试脚本：`scripts/smoke/api-smoke.ps1`  
- [x] 初始化脚本已文档化；`check-env.ps1` 与 `.env.example` 对齐  
- [x] README + 部署/init/sample-data 文档  
- [x] `logback-spring.xml` 修复；Maven Surefire UTF-8；test profile H2 用于可移植构建  

**正式验收清单：** [docs/PHASE6-ACCEPTANCE.md](docs/PHASE6-ACCEPTANCE.md)

---

## 常见问题

| 问题 | 解决方案 |
|-------|----------|
| `mvn test` 编码错误 | 使用仓库 `pom.xml` surefire `argLine`（UTF-8） |
| Spring context / JDBC 测试失败 | 使用默认 H2 test profile；或设置 SQL Server JDBC 环境变量 |
| `sqlcmd` 乱码 | `chcp 65001`, `-f 65001` |
| AI 401 | 匹配 `AI_INTERNAL_KEY` / Python 内部密钥 |
| CORS / 空白 API | `VITE_API_BASE_URL` 必须指向 `http://host:8080/api/v1` |
| 前端测试失败 | `cd frontend && npm install` |

---

## 许可证 / 合规

使用组织批准的许可证用于示例文档和第三方模型（LLM / embeddings）。

---

## 复现步骤总结

### 第一步：准备环境
```powershell
cd <Your Path>\IdeaProjects\EducationPlatform
Copy-Item .env.example .env
notepad .env
.\scripts\init\create-storage-dirs.ps1
.\scripts\init\check-env.ps1
```

### 第二步：初始化数据库
```powershell
chcp 65001
sqlcmd -S localhost,1433 -U sa -P "YourPassword" -f 65001 -i scripts\init\init-sqlserver.sql
.\scripts\init\create-admin.ps1
.\scripts\init\import-demo-data.ps1
```

### 第三步：启动三个服务
```powershell
# 终端 A
.\scripts\dev\start-backend.ps1

# 终端 B
.\scripts\dev\start-ai-service.ps1

# 终端 C
.\scripts\dev\start-frontend.ps1
```

### 第四步：验证服务
- Java: http://localhost:8080/actuator/health
- AI: http://localhost:8000/health
- 前端: http://localhost:5173

---

## 默认账号

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 管理员 | admin | Admin@123456 |
| 教师演示 | teacher_demo | Teacher@123456 |
| 学生演示 | student_demo | Student@123456 |

**⚠️ 重要：** 首次登录后请立即修改默认密码！
