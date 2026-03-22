# Encoding & i18n Guidelines

> This document is the **authoritative reference** for encoding and internationalization rules in this project.  
> All contributors must read and follow these rules before writing any code.

---

## 1. Global Rule: UTF-8 Everywhere

Every file in this repository — source code, configuration, SQL, CSV, Markdown, shell scripts — must be saved in **UTF-8** encoding without BOM (except where BOM is explicitly required, see CSV section).

| Layer | Encoding | Notes |
|-------|----------|-------|
| Java source files | UTF-8 | Enforced by `.editorconfig` and Maven compiler plugin |
| Python source files | UTF-8 | Enforced by `# -*- coding: utf-8 -*-` and `PYTHONUTF8=1` |
| SQL scripts | UTF-8 | Run `sqlcmd` with `-f 65001` on Windows |
| YAML / properties | UTF-8 | Spring reads with `spring.messages.encoding=UTF-8` |
| CSV templates | UTF-8 with BOM | Excel on Windows requires BOM to detect UTF-8 |
| Markdown / docs | UTF-8 | Standard |
| Log files | UTF-8 | Logback configured with `charset=UTF-8` |
| HTTP JSON | UTF-8 | `Content-Type: application/json; charset=UTF-8` |

---

## 2. Java Source Code Rules

### 2.1 Comments and Naming

- **All comments must be in English.** No Chinese comments in Java source files.
- Class, method, field, enum, DTO, VO, entity, service, repository names must be **English**.
- Log messages must use **English templates** (machine-readable, no Chinese in log keys).
- User-visible Chinese text must be in frontend i18n or backend `messages.properties` — never hardcoded in business logic.

```java
// CORRECT
log.info("User login attempt: username={}", username);
throw new BusinessException(ErrorCode.USER_NOT_FOUND);

// WRONG — do not do this
log.info("用户 {} 登录失败", username);
throw new RuntimeException("用户不存在");
```

### 2.2 Maven Encoding Configuration

`pom.xml` must include:

```xml
<properties>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
    <project.reporting.outputEncoding>UTF-8</project.reporting.outputEncoding>
</properties>
```

### 2.3 JVM Encoding

Always start JVM with:

```
-Dfile.encoding=UTF-8
-Dstdout.encoding=UTF-8
```

Set via `JAVA_TOOL_OPTIONS` environment variable or Maven plugin config.

### 2.4 Logback Configuration

`logback-spring.xml` must specify charset for all appenders:

```xml
<encoder>
    <charset>UTF-8</charset>
    <pattern>%d{yyyy-MM-dd HH:mm:ss} [%thread] %-5level %logger{36} - %msg%n</pattern>
</encoder>
```

### 2.5 Database: NVARCHAR for Chinese Content

Any field that may contain Chinese text must use `NVARCHAR` (not `VARCHAR`) in SQL Server:

```sql
-- CORRECT
realName       NVARCHAR(50)    NOT NULL,
courseName     NVARCHAR(100)   NOT NULL,
questionText   NVARCHAR(MAX)   NOT NULL,

-- WRONG for Chinese content
name           VARCHAR(50)     NOT NULL,
```

---

## 3. Python Source Code Rules

### 3.1 File Encoding Declaration

Every Python file should include:

```python
# -*- coding: utf-8 -*-
```

### 3.2 Environment Variables

Set the following in `.env` and Docker environment:

```
PYTHONUTF8=1
PYTHONIOENCODING=utf-8
LANG=en_US.UTF-8
```

### 3.3 File I/O

Always specify encoding explicitly:

```python
# CORRECT
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# WRONG — relies on system default
with open(file_path, "r") as f:
    content = f.read()
```

---

## 4. Frontend i18n Rules

### 4.1 Chinese Text Location

Chinese UI text must be in `src/i18n/zh-CN.ts`. Never hardcode Chinese strings directly in TSX components for user-visible labels.

```typescript
// src/i18n/zh-CN.ts
export const zhCN = {
  login: {
    title: '登录',
    username: '用户名',
    password: '密码',
    submit: '登录',
  },
  // ...
};
```

### 4.2 API Field Names

API request/response field names must be **English** (camelCase). Never use Chinese as JSON keys.

```typescript
// CORRECT
interface LoginRequest {
  username: string;
  password: string;
}

// WRONG
interface LoginRequest {
  用户名: string;
  密码: string;
}
```

### 4.3 File Download Names

Chinese filenames in HTTP downloads must use RFC 5987 encoding:

```
Content-Disposition: attachment; filename="report.xlsx"; filename*=UTF-8''%E6%8A%A5%E8%A1%A8.xlsx
```

---

## 5. CSV / Excel Import-Export Rules

### 5.1 CSV Export (Chinese Content)

CSV files exported for Excel on Windows must include a **UTF-8 BOM**:

```java
// Java: write BOM first
outputStream.write(new byte[]{(byte) 0xEF, (byte) 0xBB, (byte) 0xBF});
// Then write CSV content as UTF-8
```

### 5.2 CSV Import

When importing CSV files:
1. Detect BOM and strip it before parsing
2. Specify `UTF-8` charset in OpenCSV / Apache POI reader
3. Validate that the file is not Windows-1252 or GBK encoded

```java
CSVReader reader = new CSVReaderBuilder(
    new InputStreamReader(inputStream, StandardCharsets.UTF_8))
    .build();
```

### 5.3 Excel (.xlsx)

Apache POI handles XLSX natively in Unicode — no special encoding needed. However:
- Do not use `.xls` (HSSF) for Chinese content; use `.xlsx` (XSSF) only
- Cell values with Chinese content are safe in XSSF

### 5.4 Import Template Files

All import template files in `sample_data/csv/` must be UTF-8 with BOM.  
Template files must include a header row in English (not Chinese) for field names.  
Provide a `README.md` in `docs/import_templates/` explaining the field meanings in both English and Chinese.

---

## 6. SQL Server Specific Rules

### 6.1 Running SQL Scripts on Windows

```powershell
# Use code page 65001 (UTF-8) before running sqlcmd
chcp 65001
sqlcmd -S localhost,1433 -U sa -P "password" -f 65001 -i scripts\init\init-sqlserver.sql
```

### 6.2 String Literals with Chinese in SQL

Use `N'...'` prefix for all Chinese string literals in SQL:

```sql
-- CORRECT
INSERT INTO courses (course_name) VALUES (N'软件工程导论');

-- WRONG — may garble Chinese
INSERT INTO courses (course_name) VALUES ('软件工程导论');
```

### 6.3 Connection String

JDBC URL must include:

```
;sendStringParametersAsUnicode=true
```

This ensures Spring sends Java `String` values as Unicode to SQL Server.

---

## 7. Git and Editor Configuration

### 7.1 .editorconfig

The `.editorconfig` at root enforces:
- `charset = utf-8` for all text files
- `end_of_line = lf` (Unix line endings in source)
- `trim_trailing_whitespace = true`

### 7.2 .gitattributes

The `.gitattributes` at root ensures:
- Text files are normalized to LF in the repository
- `.bat`, `.cmd`, `.ps1` files are kept with CRLF for Windows compatibility
- Binary files (images, Office documents) are marked binary

### 7.3 IDE Configuration

IntelliJ IDEA: File → Settings → Editor → File Encodings → set all to **UTF-8**  
VS Code: `"files.encoding": "utf8"` in settings.json

---

## 8. Windows Server Deployment Checklist

- [ ] Set `JAVA_TOOL_OPTIONS=-Dfile.encoding=UTF-8` system environment variable
- [ ] SQL Server collation: use `Chinese_PRC_CI_AS` or `SQL_Latin1_General_CP1_CI_AS` with NVARCHAR
- [ ] PowerShell scripts: run `chcp 65001` at the start of any script that outputs Chinese
- [ ] Log directories: use English-only paths (avoid Chinese characters in paths)
- [ ] Storage directories: use English-only paths
- [ ] Nginx config: `charset utf-8;` in `http` block
