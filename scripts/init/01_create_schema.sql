-- =============================================================================
-- EducationPlatform - SQL Server DDL Schema
-- SAVE THIS FILE AS UTF-8 (sqlcmd run with -f 65001 for UTF-8 codepage)
-- Run: sqlcmd -S localhost -U sa -P "..." -d education_platform -i 01_create_schema.sql -f 65001
-- =============================================================================

USE education_platform;
GO

-- ============================================================
-- Users and Roles
-- ============================================================

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='users' AND xtype='U')
CREATE TABLE users (
    id             BIGINT IDENTITY(1,1) PRIMARY KEY,
    username       VARCHAR(50)      NOT NULL,
    password_hash  VARCHAR(255)     NOT NULL,
    real_name      NVARCHAR(50)     NOT NULL,
    email          VARCHAR(100)     NULL,
    phone          VARCHAR(30)      NULL,
    student_no     VARCHAR(50)      NULL,
    teacher_no     VARCHAR(50)      NULL,
    status         VARCHAR(20)      NOT NULL DEFAULT 'ACTIVE',
    created_at     DATETIME2        NOT NULL DEFAULT GETDATE(),
    updated_at     DATETIME2        NOT NULL DEFAULT GETDATE(),
    last_login_at  DATETIME2        NULL,
    CONSTRAINT uq_users_username UNIQUE (username)
);
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='user_roles' AND xtype='U')
CREATE TABLE user_roles (
    id          BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id     BIGINT      NOT NULL,
    role_type   VARCHAR(30) NOT NULL,
    created_at  DATETIME2   NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users(id)
);
GO

CREATE INDEX idx_users_student_no ON users(student_no);
CREATE INDEX idx_users_teacher_no ON users(teacher_no);
CREATE INDEX idx_user_roles_user_id ON user_roles(user_id);
GO

-- ============================================================
-- Course Structure
-- ============================================================

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='courses' AND xtype='U')
CREATE TABLE courses (
    id           BIGINT IDENTITY(1,1) PRIMARY KEY,
    course_code  VARCHAR(50)      NOT NULL,
    course_name  NVARCHAR(100)    NOT NULL,
    description  NVARCHAR(MAX)    NULL,
    status       VARCHAR(20)      NOT NULL DEFAULT 'ACTIVE',
    created_at   DATETIME2        NOT NULL DEFAULT GETDATE(),
    updated_at   DATETIME2        NOT NULL DEFAULT GETDATE(),
    CONSTRAINT uq_courses_code UNIQUE (course_code)
);
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='class_groups' AND xtype='U')
CREATE TABLE class_groups (
    id            BIGINT IDENTITY(1,1) PRIMARY KEY,
    course_id     BIGINT          NOT NULL,
    class_name    NVARCHAR(100)   NOT NULL,
    class_code    VARCHAR(50)     NULL,
    academic_year VARCHAR(20)     NULL,
    semester      VARCHAR(20)     NULL,
    created_at    DATETIME2       NOT NULL DEFAULT GETDATE(),
    updated_at    DATETIME2       NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_class_groups_course FOREIGN KEY (course_id) REFERENCES courses(id)
);
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='course_sections' AND xtype='U')
CREATE TABLE course_sections (
    id             BIGINT IDENTITY(1,1) PRIMARY KEY,
    course_id      BIGINT          NOT NULL,
    parent_id      BIGINT          NULL,
    section_title  NVARCHAR(255)   NOT NULL,
    section_no     VARCHAR(20)     NULL,
    sort_order     INT             NOT NULL DEFAULT 0,
    description    NVARCHAR(MAX)   NULL,
    created_at     DATETIME2       NOT NULL DEFAULT GETDATE(),
    updated_at     DATETIME2       NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_sections_course FOREIGN KEY (course_id) REFERENCES courses(id)
);
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='ideology_themes' AND xtype='U')
CREATE TABLE ideology_themes (
    id          BIGINT IDENTITY(1,1) PRIMARY KEY,
    course_id   BIGINT         NOT NULL,
    theme_name  NVARCHAR(100)  NOT NULL,
    description NVARCHAR(500)  NULL,
    created_at  DATETIME2      NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_ideology_course FOREIGN KEY (course_id) REFERENCES courses(id)
);
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='teacher_course_class_relations' AND xtype='U')
CREATE TABLE teacher_course_class_relations (
    id             BIGINT IDENTITY(1,1) PRIMARY KEY,
    teacher_id     BIGINT    NOT NULL,
    course_id      BIGINT    NOT NULL,
    class_group_id BIGINT    NOT NULL,
    created_at     DATETIME2 NOT NULL DEFAULT GETDATE()
);
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='student_class_relations' AND xtype='U')
CREATE TABLE student_class_relations (
    id             BIGINT IDENTITY(1,1) PRIMARY KEY,
    student_id     BIGINT    NOT NULL,
    class_group_id BIGINT    NOT NULL,
    course_id      BIGINT    NOT NULL,
    created_at     DATETIME2 NOT NULL DEFAULT GETDATE()
);
GO

-- ============================================================
-- Knowledge Resources
-- ============================================================

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='knowledge_documents' AND xtype='U')
CREATE TABLE knowledge_documents (
    id                 BIGINT IDENTITY(1,1) PRIMARY KEY,
    course_id          BIGINT         NOT NULL,
    section_id         BIGINT         NOT NULL,
    title              NVARCHAR(255)  NOT NULL,
    source_info        NVARCHAR(500)  NULL,
    uploader_id        BIGINT         NOT NULL,
    file_name          NVARCHAR(255)  NOT NULL,
    file_ext           VARCHAR(20)    NOT NULL,
    file_size          BIGINT         NOT NULL,
    storage_path       VARCHAR(500)   NOT NULL,
    version_no         VARCHAR(50)    NOT NULL DEFAULT '1.0',
    review_status      VARCHAR(20)    NOT NULL DEFAULT 'PENDING',
    processing_status  VARCHAR(20)    NOT NULL DEFAULT 'NOT_PROCESSED',
    allow_download     BIT            NOT NULL DEFAULT 1,
    preview_text       NVARCHAR(MAX)  NULL,
    processing_error   NVARCHAR(MAX)  NULL,
    reviewer_id        BIGINT         NULL,
    reviewed_at        DATETIME2      NULL,
    created_at         DATETIME2      NOT NULL DEFAULT GETDATE(),
    updated_at         DATETIME2      NOT NULL DEFAULT GETDATE()
);
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='knowledge_chunks' AND xtype='U')
CREATE TABLE knowledge_chunks (
    id             BIGINT IDENTITY(1,1) PRIMARY KEY,
    document_id    BIGINT         NOT NULL,
    course_id      BIGINT         NOT NULL,
    section_id     BIGINT         NOT NULL,
    chunk_no       INT            NOT NULL,
    page_no        INT            NULL,
    chunk_text     NVARCHAR(MAX)  NOT NULL,
    chunk_summary  NVARCHAR(500)  NULL,
    vector_ref     VARCHAR(255)   NULL,
    created_at     DATETIME2      NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_chunks_document FOREIGN KEY (document_id) REFERENCES knowledge_documents(id)
);
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='review_records' AND xtype='U')
CREATE TABLE review_records (
    id           BIGINT IDENTITY(1,1) PRIMARY KEY,
    document_id  BIGINT          NOT NULL,
    reviewer_id  BIGINT          NOT NULL,
    decision     VARCHAR(20)     NOT NULL,
    comment      NVARCHAR(1000)  NULL,
    created_at   DATETIME2       NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_review_document FOREIGN KEY (document_id) REFERENCES knowledge_documents(id)
);
GO

-- ============================================================
-- Survey
-- ============================================================

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='surveys' AND xtype='U')
CREATE TABLE surveys (
    id            BIGINT IDENTITY(1,1) PRIMARY KEY,
    course_id     BIGINT         NOT NULL,
    class_group_id BIGINT        NULL,
    creator_id    BIGINT         NOT NULL,
    title         NVARCHAR(255)  NOT NULL,
    description   NVARCHAR(MAX)  NULL,
    status        VARCHAR(20)    NOT NULL DEFAULT 'DRAFT',
    is_anonymous  BIT            NOT NULL DEFAULT 0,
    published_at  DATETIME2      NULL,
    closed_at     DATETIME2      NULL,
    created_at    DATETIME2      NOT NULL DEFAULT GETDATE(),
    updated_at    DATETIME2      NOT NULL DEFAULT GETDATE()
);
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='survey_questions' AND xtype='U')
CREATE TABLE survey_questions (
    id                   BIGINT IDENTITY(1,1) PRIMARY KEY,
    survey_id            BIGINT         NOT NULL,
    question_text        NVARCHAR(MAX)  NOT NULL,
    question_description NVARCHAR(MAX)  NULL,
    question_type        VARCHAR(30)    NOT NULL,
    options_json         NVARCHAR(MAX)  NULL,
    is_required          BIT            NOT NULL DEFAULT 1,
    sort_order           INT            NOT NULL DEFAULT 0,
    CONSTRAINT fk_sq_survey FOREIGN KEY (survey_id) REFERENCES surveys(id)
);
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='survey_submissions' AND xtype='U')
CREATE TABLE survey_submissions (
    id                       BIGINT IDENTITY(1,1) PRIMARY KEY,
    survey_id                BIGINT    NOT NULL,
    submitter_id             BIGINT    NOT NULL,
    anonymous_at_submission  BIT       NOT NULL DEFAULT 0,
    submitted_at             DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_ss_survey FOREIGN KEY (survey_id) REFERENCES surveys(id)
);
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='survey_answers' AND xtype='U')
CREATE TABLE survey_answers (
    id            BIGINT IDENTITY(1,1) PRIMARY KEY,
    submission_id BIGINT         NOT NULL,
    question_id   BIGINT         NOT NULL,
    answer_text   NVARCHAR(MAX)  NULL,
    CONSTRAINT fk_sa_submission FOREIGN KEY (submission_id) REFERENCES survey_submissions(id)
);
GO

-- ============================================================
-- Chat and Citations
-- ============================================================

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='chat_sessions' AND xtype='U')
CREATE TABLE chat_sessions (
    id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id         BIGINT         NOT NULL,
    course_id       BIGINT         NOT NULL,
    class_group_id  BIGINT         NULL,
    session_title   NVARCHAR(255)  NULL,
    created_at      DATETIME2      NOT NULL DEFAULT GETDATE(),
    updated_at      DATETIME2      NOT NULL DEFAULT GETDATE()
);
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='chat_messages' AND xtype='U')
CREATE TABLE chat_messages (
    id               BIGINT IDENTITY(1,1) PRIMARY KEY,
    session_id       BIGINT         NOT NULL,
    role             VARCHAR(20)    NOT NULL,
    message_text     NVARCHAR(MAX)  NOT NULL,
    response_status  VARCHAR(20)    NULL,
    error_message    NVARCHAR(500)  NULL,
    model_name       VARCHAR(100)   NULL,
    created_at       DATETIME2      NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_cm_session FOREIGN KEY (session_id) REFERENCES chat_sessions(id)
);
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='citation_records' AND xtype='U')
CREATE TABLE citation_records (
    id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    message_id      BIGINT         NOT NULL,
    document_id     BIGINT         NOT NULL,
    chunk_id        BIGINT         NULL,
    document_title  NVARCHAR(255)  NULL,
    section_title   NVARCHAR(255)  NULL,
    page_no         INT            NULL,
    chunk_no        INT            NULL,
    quote_text      NVARCHAR(MAX)  NULL,
    created_at      DATETIME2      NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_citation_message FOREIGN KEY (message_id) REFERENCES chat_messages(id)
);
GO

-- ============================================================
-- Learning and Audit
-- ============================================================

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='learning_records' AND xtype='U')
CREATE TABLE learning_records (
    id             BIGINT IDENTITY(1,1) PRIMARY KEY,
    student_id     BIGINT    NOT NULL,
    course_id      BIGINT    NOT NULL,
    class_group_id BIGINT    NULL,
    action_type    VARCHAR(30) NOT NULL,
    target_type    VARCHAR(30) NULL,
    target_id      BIGINT    NULL,
    created_at     DATETIME2 NOT NULL DEFAULT GETDATE()
);
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='audit_logs' AND xtype='U')
CREATE TABLE audit_logs (
                          id           BIGINT IDENTITY(1,1) PRIMARY KEY,
                          user_id      BIGINT         NULL,
                          action       VARCHAR(100)   NOT NULL,
                          module       VARCHAR(50)    NOT NULL CONSTRAINT DF_audit_logs_module DEFAULT 'AUTH',
                          target_type  VARCHAR(50)    NULL,
                          target_id    BIGINT         NULL,
                          request_id   VARCHAR(100)   NULL,
                          ip_address   VARCHAR(50)    NULL,
                          detail_json  NVARCHAR(MAX)  NULL,
                          result       VARCHAR(20)    NULL,
                          created_at   DATETIME2      NOT NULL DEFAULT GETDATE()
);
GO

-- ============================================================
-- Indexes for performance
-- ============================================================

CREATE INDEX idx_kd_course_id         ON knowledge_documents(course_id);
CREATE INDEX idx_kd_section_id        ON knowledge_documents(section_id);
CREATE INDEX idx_kd_uploader_id       ON knowledge_documents(uploader_id);
CREATE INDEX idx_kd_review_status     ON knowledge_documents(review_status);
CREATE INDEX idx_kd_processing_status ON knowledge_documents(processing_status);

CREATE INDEX idx_chunk_document_id ON knowledge_chunks(document_id);
CREATE INDEX idx_chunk_course_id   ON knowledge_chunks(course_id);

CREATE INDEX idx_survey_course_id  ON surveys(course_id);
CREATE INDEX idx_survey_status     ON surveys(status);

CREATE INDEX idx_ss_survey_id      ON survey_submissions(survey_id);
CREATE INDEX idx_ss_submitter_id   ON survey_submissions(submitter_id);

CREATE INDEX idx_cs_user_id        ON chat_sessions(user_id);
CREATE INDEX idx_cs_course_id      ON chat_sessions(course_id);

CREATE INDEX idx_cm_session_id     ON chat_messages(session_id);

CREATE INDEX idx_citation_message_id  ON citation_records(message_id);
CREATE INDEX idx_citation_document_id ON citation_records(document_id);

CREATE INDEX idx_lr_student_id    ON learning_records(student_id);
CREATE INDEX idx_lr_course_id     ON learning_records(course_id);

CREATE INDEX idx_audit_user_id    ON audit_logs(user_id);
CREATE INDEX idx_audit_action     ON audit_logs(action);
CREATE INDEX idx_audit_created_at ON audit_logs(created_at);
GO

PRINT 'Schema created successfully.';
GO
