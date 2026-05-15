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

-- =============================================
-- Survey 2: Course Satisfaction Survey (RATING + BOOLEAN)
-- =============================================
DECLARE @CourseId2 BIGINT = (SELECT TOP 1 id FROM courses WHERE course_code = 'SE101');
DECLARE @CreatorId2 BIGINT = (SELECT TOP 1 id FROM users WHERE username = 'course_admin_demo');
IF @CreatorId2 IS NULL
BEGIN
    SET @CreatorId2 = (SELECT TOP 1 id FROM users);
END
DECLARE @ClassId2 BIGINT = (SELECT TOP 1 id FROM class_groups WHERE course_id = @CourseId2);

DECLARE @Survey2Title NVARCHAR(255) = N'课程满意度调查：软件工程导论';

IF @CourseId2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM surveys WHERE course_id = @CourseId2 AND title = @Survey2Title)
BEGIN
    INSERT INTO surveys (course_id, class_group_id, creator_id, title, description, status, is_anonymous, published_at, created_at, updated_at)
    VALUES (
        @CourseId2,
        @ClassId2,
        @CreatorId2,
        @Survey2Title,
        N'收集学生对课程内容、教学方式的反馈，用于持续改进教学质量。',
        'PUBLISHED',
        1,
        GETDATE(),
        GETDATE(),
        GETDATE()
    );

    DECLARE @Survey2Id BIGINT = SCOPE_IDENTITY();

    -- 4) BOOLEAN
    INSERT INTO survey_questions (survey_id, question_text, question_type, options_json, is_required, sort_order)
    VALUES (
        @Survey2Id,
        N'你是否认为课程内容与实际工程实践结合紧密？',
        'BOOLEAN',
        N'[{"id":1,"optionText":"是","sortOrder":1},{"id":2,"optionText":"否","sortOrder":2}]',
        1,
        4
    );

    -- 5) RATING
    INSERT INTO survey_questions (survey_id, question_text, question_type, options_json, is_required, sort_order)
    VALUES (
        @Survey2Id,
        N'请对本周课程内容的难度进行评分（1=太简单，5=太难）',
        'RATING',
        N'[{"id":1,"optionText":"1 - 太简单","sortOrder":1},{"id":2,"optionText":"2 - 偏简单","sortOrder":2},{"id":3,"optionText":"3 - 适中","sortOrder":3},{"id":4,"optionText":"4 - 偏难","sortOrder":4},{"id":5,"optionText":"5 - 太难","sortOrder":5}]',
        1,
        5
    );

    -- 6) RATING
    INSERT INTO survey_questions (survey_id, question_text, question_type, options_json, is_required, sort_order)
    VALUES (
        @Survey2Id,
        N'你对教师授课的整体满意度（1=不满意，5=非常满意）',
        'RATING',
        N'[{"id":1,"optionText":"1 - 不满意","sortOrder":1},{"id":2,"optionText":"2 - 不太满意","sortOrder":2},{"id":3,"optionText":"3 - 一般","sortOrder":3},{"id":4,"optionText":"4 - 满意","sortOrder":4},{"id":5,"optionText":"5 - 非常满意","sortOrder":5}]',
        1,
        6
    );

    -- 7) TEXT
    INSERT INTO survey_questions (survey_id, question_text, question_type, options_json, is_required, sort_order)
    VALUES (
        @Survey2Id,
        N'你对课程改进有什么具体建议？',
        'TEXT',
        NULL,
        0,
        7
    );

    PRINT CONCAT('Course satisfaction survey seeded: surveyId=', @Survey2Id);
END

-- =============================================
-- Survey 3: Ideology Integration Feedback (思政融入反馈)
-- =============================================
DECLARE @Survey3Title NVARCHAR(255) = N'课程思政融入效果反馈';

IF @CourseId2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM surveys WHERE course_id = @CourseId2 AND title = @Survey3Title)
BEGIN
    INSERT INTO surveys (course_id, class_group_id, creator_id, title, description, status, is_anonymous, published_at, created_at, updated_at)
    VALUES (
        @CourseId2,
        @ClassId2,
        @CreatorId2,
        @Survey3Title,
        N'了解学生对课程中思政元素融入的接受程度与建议。',
        'PUBLISHED',
        1,
        GETDATE(),
        GETDATE(),
        GETDATE()
    );

    DECLARE @Survey3Id BIGINT = SCOPE_IDENTITY();

    -- 8) SINGLE_CHOICE
    INSERT INTO survey_questions (survey_id, question_text, question_type, options_json, is_required, sort_order)
    VALUES (
        @Survey3Id,
        N'你认为课程中的思政内容（如工匠精神、工程师伦理）对你触动大吗？',
        'SINGLE_CHOICE',
        N'[{"id":1,"optionText":"触动很大，帮助我树立了更好的职业观","sortOrder":1},{"id":2,"optionText":"有一些启发","sortOrder":2},{"id":3,"optionText":"一般，没有特别感觉","sortOrder":3},{"id":4,"optionText":"不太相关，感觉有些牵强","sortOrder":4}]',
        1,
        8
    );

    -- 9) MULTIPLE_CHOICE
    INSERT INTO survey_questions (survey_id, question_text, question_type, options_json, is_required, sort_order)
    VALUES (
        @Survey3Id,
        N'你希望在未来课程中融入哪些类型的思政元素？（可多选）',
        'MULTIPLE_CHOICE',
        N'[{"id":1,"optionText":"真实工程师案例（成功或失败）","sortOrder":1},{"id":2,"optionText":"行业伦理规范与法律法规","sortOrder":2},{"id":3,"optionText":"中国软件工程发展史与成就","sortOrder":3},{"id":4,"optionText":"团队协作与沟通技巧","sortOrder":4},{"id":5,"optionText":"开源精神与社会责任","sortOrder":5}]',
        0,
        9
    );

    -- 10) RATING
    INSERT INTO survey_questions (survey_id, question_text, question_type, options_json, is_required, sort_order)
    VALUES (
        @Survey3Id,
        N'请对课程思政内容与专业知识融合的自然程度评分（1=很生硬，5=很自然）',
        'RATING',
        N'[{"id":1,"optionText":"1 - 很生硬","sortOrder":1},{"id":2,"optionText":"2 - 较生硬","sortOrder":2},{"id":3,"optionText":"3 - 一般","sortOrder":3},{"id":4,"optionText":"4 - 较自然","sortOrder":4},{"id":5,"optionText":"5 - 很自然","sortOrder":5}]',
        1,
        10
    );

    -- 11) TEXT
    INSERT INTO survey_questions (survey_id, question_text, question_type, options_json, is_required, sort_order)
    VALUES (
        @Survey3Id,
        N'请举例说明：在本课程中，哪一个思政元素或案例最让你印象深刻？',
        'TEXT',
        NULL,
        0,
        11
    );

    PRINT CONCAT('Ideology feedback survey seeded: surveyId=', @Survey3Id);
END

-- =============================================
-- Survey 4: Team Project Mid-term Feedback (团队项目中期反馈)
-- =============================================
DECLARE @Survey4Title NVARCHAR(255) = N'团队项目中期协作反馈';

IF @CourseId2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM surveys WHERE course_id = @CourseId2 AND title = @Survey4Title)
BEGIN
    INSERT INTO surveys (course_id, class_group_id, creator_id, title, description, status, is_anonymous, published_at, created_at, updated_at)
    VALUES (
        @CourseId2,
        @ClassId2,
        @CreatorId2,
        @Survey4Title,
        N'匿名收集团队项目协作中的问题，帮助教师及时介入辅导。',
        'PUBLISHED',
        1,
        GETDATE(),
        GETDATE(),
        GETDATE()
    );

    DECLARE @Survey4Id BIGINT = SCOPE_IDENTITY();

    -- 12) BOOLEAN
    INSERT INTO survey_questions (survey_id, question_text, question_type, options_json, is_required, sort_order)
    VALUES (
        @Survey4Id,
        N'你认为目前团队分工是否公平合理？',
        'BOOLEAN',
        N'[{"id":1,"optionText":"是，公平合理","sortOrder":1},{"id":2,"optionText":"否，需要调整","sortOrder":2}]',
        1,
        12
    );

    -- 13) SINGLE_CHOICE
    INSERT INTO survey_questions (survey_id, question_text, question_type, options_json, is_required, sort_order)
    VALUES (
        @Survey4Id,
        N'当前团队沟通效率如何？',
        'SINGLE_CHOICE',
        N'[{"id":1,"optionText":"高效，协作顺畅","sortOrder":1},{"id":2,"optionText":"一般，有待改进","sortOrder":2},{"id":3,"optionText":"效率较低，沟通不畅","sortOrder":3}]',
        1,
        13
    );

    -- 14) MULTIPLE_CHOICE
    INSERT INTO survey_questions (survey_id, question_text, question_type, options_json, is_required, sort_order)
    VALUES (
        @Survey4Id,
        N'你认为团队目前面临的最大困难是什么？（可多选）',
        'MULTIPLE_CHOICE',
        N'[{"id":1,"optionText":"需求不明确，方向不确定","sortOrder":1},{"id":2,"optionText":"技术能力不足","sortOrder":2},{"id":3,"optionText":"团队成员参与度不均","sortOrder":3},{"id":4,"optionText":"时间管理问题","sortOrder":4},{"id":5,"optionText":"沟通协作问题","sortOrder":5}]',
        1,
        14
    );

    -- 15) TEXT
    INSERT INTO survey_questions (survey_id, question_text, question_type, options_json, is_required, sort_order)
    VALUES (
        @Survey4Id,
        N'如果需要教师介入帮助，你希望教师以什么方式参与？（请描述）',
        'TEXT',
        NULL,
        0,
        15
    );

    PRINT CONCAT('Team project feedback survey seeded: surveyId=', @Survey4Id);
END

GO

