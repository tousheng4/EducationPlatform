-- =============================================================================
-- Education Platform - SQL Server DDL Initialization Script
-- Database: education_platform
-- Encoding: UTF-8 (all NVARCHAR fields support Chinese text)
-- Run order: execute this file once against a clean database.
-- =============================================================================

-- --------------------------------
-- Users & Roles
-- --------------------------------

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'users')
CREATE TABLE users (
    id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    username        VARCHAR(50)      NOT NULL,
    password_hash   VARCHAR(255)     NOT NULL,
    real_name       NVARCHAR(50)     NOT NULL,
    email           VARCHAR(100)     NULL,
    phone           VARCHAR(30)      NULL,
    student_no      VARCHAR(50)      NULL,
    teacher_no      VARCHAR(50)      NULL,
    status          VARCHAR(20)      NOT NULL DEFAULT 'ACTIVE',
    last_login_at   DATETIME2        NULL,
    created_at      DATETIME2        NOT NULL DEFAULT GETDATE(),
    updated_at      DATETIME2        NOT NULL DEFAULT GETDATE(),
    CONSTRAINT uq_users_username UNIQUE (username)
);

CREATE INDEX idx_users_student_no ON users (student_no);
CREATE INDEX idx_users_teacher_no ON users (teacher_no);
CREATE INDEX idx_users_status     ON users (status);

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'user_roles')
CREATE TABLE user_roles (
    id          BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id     BIGINT       NOT NULL,
    role_type   VARCHAR(30)  NOT NULL,
    created_at  DATETIME2    NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX idx_user_roles_user_id ON user_roles (user_id);

-- --------------------------------
-- Courses & Classes
-- --------------------------------

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'courses')
CREATE TABLE courses (
    id          BIGINT IDENTITY(1,1) PRIMARY KEY,
    course_code VARCHAR(50)      NOT NULL,
    course_name NVARCHAR(100)    NOT NULL,
    description NVARCHAR(MAX)    NULL,
    status      VARCHAR(20)      NOT NULL DEFAULT 'ACTIVE',
    created_at  DATETIME2        NOT NULL DEFAULT GETDATE(),
    updated_at  DATETIME2        NOT NULL DEFAULT GETDATE(),
    CONSTRAINT uq_courses_code UNIQUE (course_code)
);

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'class_groups')
CREATE TABLE class_groups (
    id            BIGINT IDENTITY(1,1) PRIMARY KEY,
    course_id     BIGINT           NOT NULL,
    class_name    NVARCHAR(100)    NOT NULL,
    class_code    VARCHAR(50)      NULL,
    academic_year VARCHAR(20)      NULL,
    semester      VARCHAR(20)      NULL,
    created_at    DATETIME2        NOT NULL DEFAULT GETDATE(),
    updated_at    DATETIME2        NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_class_groups_course FOREIGN KEY (course_id) REFERENCES courses(id)
);

CREATE INDEX idx_class_groups_course_id ON class_groups (course_id);

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'course_sections')
CREATE TABLE course_sections (
    id            BIGINT IDENTITY(1,1) PRIMARY KEY,
    course_id     BIGINT           NOT NULL,
    parent_id     BIGINT           NULL,
    section_title NVARCHAR(255)    NOT NULL,
    section_no    VARCHAR(20)      NULL,
    sort_order    INT              NOT NULL DEFAULT 0,
    description   NVARCHAR(MAX)    NULL,
    created_at    DATETIME2        NOT NULL DEFAULT GETDATE(),
    updated_at    DATETIME2        NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_sections_course FOREIGN KEY (course_id) REFERENCES courses(id)
);

CREATE INDEX idx_sections_course_id  ON course_sections (course_id);
CREATE INDEX idx_sections_parent_id  ON course_sections (parent_id);

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'ideology_themes')
CREATE TABLE ideology_themes (
    id          BIGINT IDENTITY(1,1) PRIMARY KEY,
    course_id   BIGINT          NOT NULL,
    theme_name  NVARCHAR(100)   NOT NULL,
    description NVARCHAR(500)   NULL,
    created_at  DATETIME2       NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_ideology_themes_course FOREIGN KEY (course_id) REFERENCES courses(id)
);

CREATE INDEX idx_ideology_course_id ON ideology_themes (course_id);

-- --------------------------------
-- Teacher & Student Relations
-- --------------------------------

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'teacher_course_class_relations')
CREATE TABLE teacher_course_class_relations (
    id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    teacher_id      BIGINT      NOT NULL,
    course_id       BIGINT      NOT NULL,
    class_group_id  BIGINT      NOT NULL,
    created_at      DATETIME2   NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_tccr_teacher FOREIGN KEY (teacher_id)     REFERENCES users(id),
    CONSTRAINT fk_tccr_course  FOREIGN KEY (course_id)      REFERENCES courses(id),
    CONSTRAINT fk_tccr_class   FOREIGN KEY (class_group_id) REFERENCES class_groups(id)
);

CREATE INDEX idx_tccr_teacher_id      ON teacher_course_class_relations (teacher_id);
CREATE INDEX idx_tccr_course_id       ON teacher_course_class_relations (course_id);
CREATE INDEX idx_tccr_class_group_id  ON teacher_course_class_relations (class_group_id);

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'student_class_relations')
CREATE TABLE student_class_relations (
    id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    student_id      BIGINT      NOT NULL,
    class_group_id  BIGINT      NOT NULL,
    course_id       BIGINT      NOT NULL,
    created_at      DATETIME2   NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_scr_student FOREIGN KEY (student_id)     REFERENCES users(id),
    CONSTRAINT fk_scr_class   FOREIGN KEY (class_group_id) REFERENCES class_groups(id)
);

CREATE INDEX idx_scr_student_id      ON student_class_relations (student_id);
CREATE INDEX idx_scr_class_group_id  ON student_class_relations (class_group_id);

-- --------------------------------
-- Knowledge Resources
-- --------------------------------

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'knowledge_documents')
CREATE TABLE knowledge_documents (
    id                  BIGINT IDENTITY(1,1) PRIMARY KEY,
    course_id           BIGINT           NOT NULL,
    section_id          BIGINT           NOT NULL,
    title               NVARCHAR(255)    NOT NULL,
    source_info         NVARCHAR(500)    NULL,
    uploader_id         BIGINT           NOT NULL,
    file_name           NVARCHAR(255)    NOT NULL,
    file_ext            VARCHAR(20)      NOT NULL,
    file_size           BIGINT           NOT NULL,
    storage_path        VARCHAR(500)     NOT NULL,
    version_no          VARCHAR(50)      NOT NULL DEFAULT '1.0',
    review_status       VARCHAR(20)      NOT NULL DEFAULT 'PENDING',
    processing_status   VARCHAR(20)      NOT NULL DEFAULT 'NOT_PROCESSED',
    allow_download      BIT              NOT NULL DEFAULT 1,
    preview_text        NVARCHAR(MAX)    NULL,
    processing_error    NVARCHAR(MAX)    NULL,
    reviewer_id         BIGINT           NULL,
    reviewed_at         DATETIME2        NULL,
    created_at          DATETIME2        NOT NULL DEFAULT GETDATE(),
    updated_at          DATETIME2        NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_kd_course   FOREIGN KEY (course_id)   REFERENCES courses(id),
    CONSTRAINT fk_kd_uploader FOREIGN KEY (uploader_id) REFERENCES users(id)
);

CREATE INDEX idx_kd_course_id         ON knowledge_documents (course_id);
CREATE INDEX idx_kd_section_id        ON knowledge_documents (section_id);
CREATE INDEX idx_kd_uploader_id       ON knowledge_documents (uploader_id);
CREATE INDEX idx_kd_review_status     ON knowledge_documents (review_status);
CREATE INDEX idx_kd_processing_status ON knowledge_documents (processing_status);

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'knowledge_chunks')
CREATE TABLE knowledge_chunks (
    id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    document_id     BIGINT           NOT NULL,
    course_id       BIGINT           NOT NULL,
    section_id      BIGINT           NULL,
    chunk_no        INT              NULL,
    page_no         INT              NULL,
    chunk_text      NVARCHAR(MAX)    NOT NULL,
    chunk_summary   NVARCHAR(MAX)    NULL,
    vector_ref      VARCHAR(255)     NULL,
    created_at      DATETIME2        NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_chunk_document FOREIGN KEY (document_id) REFERENCES knowledge_documents(id)
);

CREATE INDEX idx_chunk_document_id ON knowledge_chunks (document_id);
CREATE INDEX idx_chunk_course_id   ON knowledge_chunks (course_id);

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'review_records')
CREATE TABLE review_records (
    id          BIGINT IDENTITY(1,1) PRIMARY KEY,
    document_id BIGINT           NOT NULL,
    reviewer_id BIGINT           NOT NULL,
    decision    VARCHAR(20)      NOT NULL,
    comment     NVARCHAR(MAX)    NULL,
    created_at  DATETIME2        NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_review_document FOREIGN KEY (document_id) REFERENCES knowledge_documents(id),
    CONSTRAINT fk_review_reviewer FOREIGN KEY (reviewer_id) REFERENCES users(id)
);

CREATE INDEX idx_review_document_id ON review_records (document_id);
CREATE INDEX idx_review_reviewer_id ON review_records (reviewer_id);

-- --------------------------------
-- Surveys
-- --------------------------------

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'surveys')
CREATE TABLE surveys (
    id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    course_id       BIGINT           NOT NULL,
    class_group_id  BIGINT           NULL,
    creator_id      BIGINT           NOT NULL,
    title           NVARCHAR(255)    NOT NULL,
    description     NVARCHAR(MAX)    NULL,
    status          VARCHAR(20)      NOT NULL DEFAULT 'DRAFT',
    is_anonymous    BIT              NOT NULL DEFAULT 0,
    published_at    DATETIME2        NULL,
    closed_at       DATETIME2        NULL,
    created_at      DATETIME2        NOT NULL DEFAULT GETDATE(),
    updated_at      DATETIME2        NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_survey_course   FOREIGN KEY (course_id)  REFERENCES courses(id),
    CONSTRAINT fk_survey_creator  FOREIGN KEY (creator_id) REFERENCES users(id)
);

CREATE INDEX idx_surveys_course_id ON surveys (course_id);
CREATE INDEX idx_surveys_status    ON surveys (status);

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'survey_questions')
CREATE TABLE survey_questions (
    id                   BIGINT IDENTITY(1,1) PRIMARY KEY,
    survey_id            BIGINT           NOT NULL,
    question_text        NVARCHAR(MAX)    NOT NULL,
    question_description NVARCHAR(MAX)    NULL,
    question_type        VARCHAR(30)      NOT NULL,
    options_json         NVARCHAR(MAX)    NULL,
    is_required          BIT              NOT NULL DEFAULT 1,
    sort_order           INT              NOT NULL DEFAULT 0,
    CONSTRAINT fk_sq_survey FOREIGN KEY (survey_id) REFERENCES surveys(id)
);

CREATE INDEX idx_sq_survey_id ON survey_questions (survey_id);

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'survey_submissions')
CREATE TABLE survey_submissions (
    id                      BIGINT IDENTITY(1,1) PRIMARY KEY,
    survey_id               BIGINT      NOT NULL,
    submitter_id            BIGINT      NOT NULL,
    anonymous_at_submission BIT         NOT NULL DEFAULT 0,
    submitted_at            DATETIME2   NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_ss_survey    FOREIGN KEY (survey_id)    REFERENCES surveys(id),
    CONSTRAINT fk_ss_submitter FOREIGN KEY (submitter_id) REFERENCES users(id),
    CONSTRAINT uq_ss_survey_submitter UNIQUE (survey_id, submitter_id)
);

CREATE INDEX idx_ss_survey_id    ON survey_submissions (survey_id);
CREATE INDEX idx_ss_submitter_id ON survey_submissions (submitter_id);

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'survey_answers')
CREATE TABLE survey_answers (
    id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    submission_id   BIGINT           NOT NULL,
    question_id     BIGINT           NOT NULL,
    answer_text     NVARCHAR(MAX)    NULL,
    CONSTRAINT fk_sa_submission FOREIGN KEY (submission_id) REFERENCES survey_submissions(id),
    CONSTRAINT fk_sa_question   FOREIGN KEY (question_id)   REFERENCES survey_questions(id)
);

CREATE INDEX idx_sa_submission_id ON survey_answers (submission_id);
CREATE INDEX idx_sa_question_id   ON survey_answers (question_id);

-- --------------------------------
-- Chat & Citations
-- --------------------------------

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'chat_sessions')
CREATE TABLE chat_sessions (
    id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id         BIGINT           NOT NULL,
    course_id       BIGINT           NOT NULL,
    class_group_id  BIGINT           NULL,
    session_title   NVARCHAR(255)    NULL,
    created_at      DATETIME2        NOT NULL DEFAULT GETDATE(),
    updated_at      DATETIME2        NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_cs_user   FOREIGN KEY (user_id)   REFERENCES users(id),
    CONSTRAINT fk_cs_course FOREIGN KEY (course_id) REFERENCES courses(id)
);

CREATE INDEX idx_cs_user_id   ON chat_sessions (user_id);
CREATE INDEX idx_cs_course_id ON chat_sessions (course_id);

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'chat_messages')
CREATE TABLE chat_messages (
    id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    session_id      BIGINT           NOT NULL,
    role            VARCHAR(20)      NOT NULL,
    message_text    NVARCHAR(MAX)    NOT NULL,
    response_status VARCHAR(20)      NULL,
    error_code      VARCHAR(50)      NULL,
    error_message   NVARCHAR(500)    NULL,
    model_name      VARCHAR(100)     NULL,
    request_id      VARCHAR(100)     NULL,
    created_at      DATETIME2        NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_cm_session FOREIGN KEY (session_id) REFERENCES chat_sessions(id)
);

CREATE INDEX idx_cm_session_id      ON chat_messages (session_id);
CREATE INDEX idx_cm_response_status ON chat_messages (response_status);
CREATE INDEX idx_cm_request_id      ON chat_messages (request_id);

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'citation_records')
CREATE TABLE citation_records (
    id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    message_id      BIGINT           NOT NULL,
    document_id     BIGINT           NOT NULL,
    chunk_id        BIGINT           NULL,
    document_title  NVARCHAR(255)    NULL,
    section_title   NVARCHAR(255)    NULL,
    page_no         INT              NULL,
    chunk_no        INT              NULL,
    quote_text      NVARCHAR(MAX)    NOT NULL,
    created_at      DATETIME2        NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_cr_message  FOREIGN KEY (message_id)  REFERENCES chat_messages(id),
    CONSTRAINT fk_cr_document FOREIGN KEY (document_id) REFERENCES knowledge_documents(id)
);

CREATE INDEX idx_citation_message_id  ON citation_records (message_id);
CREATE INDEX idx_citation_document_id ON citation_records (document_id);

-- --------------------------------
-- Learning Records
-- --------------------------------

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'learning_records')
CREATE TABLE learning_records (
    id              BIGINT IDENTITY(1,1) PRIMARY KEY,
    student_id      BIGINT      NOT NULL,
    course_id       BIGINT      NOT NULL,
    class_group_id  BIGINT      NULL,
    action_type     VARCHAR(30) NOT NULL,
    target_type     VARCHAR(30) NULL,
    target_id       BIGINT      NULL,
    request_id      VARCHAR(100) NULL,
    created_at      DATETIME2   NOT NULL DEFAULT GETDATE(),
    CONSTRAINT fk_lr_student FOREIGN KEY (student_id) REFERENCES users(id)
);

CREATE INDEX idx_lr_student_id  ON learning_records (student_id);
CREATE INDEX idx_lr_course_id   ON learning_records (course_id);
CREATE INDEX idx_lr_action_type ON learning_records (action_type);

-- --------------------------------
-- Audit Logs
-- --------------------------------

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'audit_logs')
CREATE TABLE audit_logs (
    id          BIGINT IDENTITY(1,1) PRIMARY KEY,
    user_id     BIGINT           NULL,
    action      VARCHAR(100)     NOT NULL,
    target_type VARCHAR(50)      NULL,
    target_id   BIGINT           NULL,
    request_id  VARCHAR(100)     NULL,
    ip_address  VARCHAR(50)      NULL,
    detail_json NVARCHAR(MAX)    NULL,
    result      VARCHAR(20)      NULL,
    created_at  DATETIME2        NOT NULL DEFAULT GETDATE()
);

CREATE INDEX idx_audit_user_id    ON audit_logs (user_id);
CREATE INDEX idx_audit_action     ON audit_logs (action);
CREATE INDEX idx_audit_request_id ON audit_logs (request_id);
CREATE INDEX idx_audit_created_at ON audit_logs (created_at);
CREATE INDEX idx_audit_result     ON audit_logs (result);

-- =============================================================================
-- Seed data: one default SYS_ADMIN account
-- Password hash below is BCrypt of "Admin@123456" (change on first login)
-- =============================================================================
IF NOT EXISTS (SELECT 1 FROM users WHERE username = 'sysadmin')
BEGIN
    INSERT INTO users (username, password_hash, real_name, status, created_at, updated_at)
    VALUES ('sysadmin',
            '$2a$10$jug.9nloJm5rZiq.9JvmRuA8enrqDsjnDGymPPJ.j4xNQpjqAbuai',
            N'System Administrator',
            'ACTIVE',
            GETDATE(), GETDATE());

    INSERT INTO user_roles (user_id, role_type, created_at)
    SELECT id, 'SYS_ADMIN', GETDATE() FROM users WHERE username = 'sysadmin';
END

-- =============================================================================
-- Seed data: default course (Software Engineering Introduction)
-- =============================================================================
IF NOT EXISTS (SELECT 1 FROM courses WHERE course_code = 'SE101')
BEGIN
    INSERT INTO courses (course_code, course_name, description, status, created_at, updated_at)
    VALUES ('SE101',
            N'软件工程导论',
            N'软件工程导论课程思政智能教学辅助平台示例课程',
            'ACTIVE',
            GETDATE(), GETDATE());
END

-- =============================================================================
-- V2: Add survey_questions.question_description column
-- =============================================================================
-- Align survey_questions with JPA SurveyQuestion.questionDescription (Hibernate validate).
-- Safe to run on existing databases created from an older V1 without this column.

IF OBJECT_ID('dbo.survey_questions', 'U') IS NOT NULL
   AND COL_LENGTH('dbo.survey_questions', 'question_description') IS NULL
    ALTER TABLE dbo.survey_questions ADD question_description NVARCHAR(MAX) NULL;