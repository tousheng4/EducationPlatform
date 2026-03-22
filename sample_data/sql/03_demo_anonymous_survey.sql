-- Demo anonymous survey (Phase 6)
-- Encoding: UTF-8. Run with: sqlcmd -f 65001
-- Run AFTER scripts/init/init-sqlserver.sql and AFTER 01_demo_users.sql / 02_demo_courses.sql

USE [course_ideology_platform];
GO

DECLARE @CourseId BIGINT = (SELECT TOP 1 id FROM courses WHERE course_code = 'SE101');
IF @CourseId IS NULL
BEGIN
    PRINT 'SE101 course not found. Skip anonymous survey seed.';
    RETURN;
END

DECLARE @CreatorId BIGINT = (SELECT TOP 1 id FROM users WHERE username = 'course_admin_demo');
IF @CreatorId IS NULL
BEGIN
    SET @CreatorId = (SELECT TOP 1 id FROM users);
END

DECLARE @ClassId BIGINT = (SELECT TOP 1 id FROM class_groups WHERE course_id = @CourseId);

DECLARE @SurveyTitle NVARCHAR(255) = N'匿名问卷演示：需求分析课堂反馈';

IF NOT EXISTS (SELECT 1 FROM surveys WHERE course_id = @CourseId AND title = @SurveyTitle)
BEGIN
    INSERT INTO surveys (course_id, class_group_id, creator_id, title, description, status, is_anonymous, published_at, created_at, updated_at)
    VALUES (
        @CourseId,
        @ClassId,
        @CreatorId,
        @SurveyTitle,
        N'用于 Phase 6 演示：匿名提交与教师统计不泄露身份。',
        'PUBLISHED',
        1,
        GETDATE(),
        GETDATE(),
        GETDATE()
    );

    DECLARE @SurveyId BIGINT = SCOPE_IDENTITY();

    -- 1) SINGLE_CHOICE
    INSERT INTO survey_questions (survey_id, question_text, question_type, options_json, is_required, sort_order)
    VALUES (
        @SurveyId,
        N'单选题：你认为需求分析最核心的产出是什么？',
        'SINGLE_CHOICE',
        N'[{"id":1,"optionText":"用户需求清晰定义","sortOrder":1},{"id":2,"optionText":"系统边界与约束说明","sortOrder":2},{"id":3,"optionText":"可验证的需求规格","sortOrder":3}]',
        1,
        1
    );

    -- 2) MULTIPLE_CHOICE
    INSERT INTO survey_questions (survey_id, question_text, question_type, options_json, is_required, sort_order)
    VALUES (
        @SurveyId,
        N'多选题：软件需求分析通常包括哪些活动？（可多选）',
        'MULTIPLE_CHOICE',
        N'[{"id":1,"optionText":"需求获取与访谈","sortOrder":1},{"id":2,"optionText":"需求建模与规格说明","sortOrder":2},{"id":3,"optionText":"需求验证与一致性检查","sortOrder":3},{"id":4,"optionText":"需求变更管理","sortOrder":4}]',
        1,
        2
    );

    -- 3) TEXT
    INSERT INTO survey_questions (survey_id, question_text, question_type, options_json, is_required, sort_order)
    VALUES (
        @SurveyId,
        N'文本题：请简述一次你认为有效的需求分析实践。用 2-3 句话说明。',
        'TEXT',
        NULL,
        1,
        3
    );

    PRINT CONCAT('Anonymous survey seeded: surveyId=', @SurveyId);
END
ELSE
BEGIN
    PRINT 'Anonymous survey already exists. Skipping.';
END

GO

