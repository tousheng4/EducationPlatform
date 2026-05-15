-- Demo chat sessions and messages (智能问答会话数据)
-- Encoding: UTF-8. Run with: sqlcmd -f 65001
-- Run AFTER 01_demo_users.sql / 02_demo_courses.sql

USE [course_ideology_platform];
GO

DECLARE @CourseId BIGINT = (SELECT TOP 1 id FROM courses WHERE course_code = 'SE101');
IF @CourseId IS NULL
BEGIN
    PRINT 'SE101 course not found. Skip chat session seed.';
    RETURN;
END

DECLARE @ClassId BIGINT = (SELECT TOP 1 id FROM class_groups WHERE course_id = @CourseId);
DECLARE @StudentId BIGINT = (SELECT TOP 1 id FROM users WHERE username = 'student_demo');
DECLARE @TeacherId BIGINT = (SELECT TOP 1 id FROM users WHERE username = 'teacher_demo');

IF @StudentId IS NULL
BEGIN
    SET @StudentId = (SELECT TOP 1 id FROM users WHERE role = 'STUDENT');
END
IF @TeacherId IS NULL
BEGIN
    SET @TeacherId = (SELECT TOP 1 id FROM users WHERE role = 'TEACHER');
END

-- =============================================
-- Session 1: 学生咨询需求分析方法
-- =============================================
DECLARE @Session1Title NVARCHAR(255) = N'需求分析方法咨询';

IF NOT EXISTS (SELECT 1 FROM chat_sessions WHERE user_id = @StudentId AND course_id = @CourseId AND session_title = @Session1Title)
BEGIN
    INSERT INTO chat_sessions (user_id, course_id, class_group_id, session_title, created_at, updated_at)
    VALUES (@StudentId, @CourseId, @ClassId, @Session1Title, GETDATE(), GETDATE());

    DECLARE @Sid1 BIGINT = SCOPE_IDENTITY();

    INSERT INTO chat_messages (session_id, role, message_text, response_status, model_name, created_at)
    VALUES
    (@Sid1, N'user', N'老师，需求分析阶段有哪些常用的建模方法？', 'SUCCESS', N'gpt-4o-mini', DATEADD(MINUTE, -25, GETDATE())),
    (@Sid1, N'assistant', N'在软件工程中，需求分析阶段常用的建模方法包括：\n\n1. **用例图（Use Case Diagram）**：描述系统功能需求和用户交互，适用于业务场景梳理。\n2. **活动图（Activity Diagram）**：描述业务流程和并行活动，适合复杂流程的可视化。\n3. **类图（Class Diagram）**：描述系统中实体及其关系，适用于面向对象分析。\n4. **状态图（State Diagram）**：描述对象状态变化，适用于具有明显状态转换的实体。\n\n每种建模方法都有其适用场景，建议根据具体需求选择合适的建模工具。', 'SUCCESS', N'gpt-4o-mini', DATEADD(MINUTE, -24, GETDATE())),
    (@Sid1, N'user', N'那面向对象分析和面向过程分析有什么区别？', 'SUCCESS', N'gpt-4o-mini', DATEADD(MINUTE, -20, GETDATE())),
    (@Sid1, N'assistant', N'**面向对象分析（OOA）** vs **面向过程分析（OPA）** 的主要区别：\n\n| 维度 | 面向对象 | 面向过程 |\n|------|---------|---------|\n| 基本单元 | 对象（属性+方法） | 函数/过程 |\n| 思维方式 | 关注"什么是对象" | 关注"做什么操作" |\n| 复用机制 | 继承、多态、封装 | 函数调用 |\n| 适用场景 | 复杂业务系统、GUI应用 | 嵌入式、实时系统 |\n| 维护成本 | 较低（模块内聚性强） | 较高（函数耦合） |\n\n现代软件开发中，面向对象方法更为流行，因为它更符合人类认知习惯，也便于后续维护和扩展。', 'SUCCESS', N'gpt-4o-mini', DATEADD(MINUTE, -19, GETDATE()));

    PRINT CONCAT('Chat session 1 seeded: sessionId=', @Sid1);
END

-- =============================================
-- Session 2: 学生咨询软件测试
-- =============================================
DECLARE @Session2Title NVARCHAR(255) = N'软件测试方法咨询';

IF NOT EXISTS (SELECT 1 FROM chat_sessions WHERE user_id = @StudentId AND course_id = @CourseId AND session_title = @Session2Title)
BEGIN
    INSERT INTO chat_sessions (user_id, course_id, class_group_id, session_title, created_at, updated_at)
    VALUES (@StudentId, @CourseId, @ClassId, @Session2Title, DATEADD(HOUR, -2, GETDATE()), DATEADD(HOUR, -2, GETDATE()));

    DECLARE @Sid2 BIGINT = SCOPE_IDENTITY();

    INSERT INTO chat_messages (session_id, role, message_text, response_status, model_name, created_at)
    VALUES
    (@Sid2, N'user', N'单元测试和集成测试有什么区别？什么时候应该用哪种？', 'SUCCESS', N'gpt-4o-mini', DATEADD(HOUR, -2, GETDATE())),
    (@Sid2, N'assistant', N'**单元测试（Unit Testing）** vs **集成测试（Integration Testing）**：\n\n**单元测试**：\n- 测试范围：针对最小的可测试单元（如函数、方法）\n- 依赖：通常使用 mock 隔离外部依赖\n- 目的：验证每个单元的正确性\n- 工具：JUnit、pytest、Google Test 等\n\n**集成测试**：\n- 测试范围：多个单元协作形成的模块或子系统\n- 依赖：通常连接真实数据库、外部服务\n- 目的：验证模块间接口与交互正确性\n- 工具：TestNG、Postman、Spring Test 等\n\n**选择建议**：\n- 开发阶段优先编写单元测试，确保每个函数逻辑正确\n- 当模块开发完成，需要验证模块间协作时，编写集成测试\n- 实际项目中，单元测试数量应远多于集成测试（推荐比例 70:20:10）', 'SUCCESS', N'gpt-4o-mini', DATEADD(MINUTE, -119, GETDATE())),
    (@Sid2, N'user', N'那什么是 TDD？测试驱动开发真的好用吗？', 'SUCCESS', N'gpt-4o-mini', DATEADD(HOUR, -1, GETDATE())),
    (@Sid2, N'assistant', N'**测试驱动开发（TDD）** 是一种开发方法论，核心步骤是"红-绿-重构"：\n\n1. **红（Red）**：先写一个失败的测试，明确要实现的功能\n2. **绿（Green）**：快速实现代码让测试通过，不追求完美\n3. **重构（Refactor）**：改善代码质量，保持测试通过\n\n**TDD 的优点**：\n- 代码质量高，测试覆盖率高\n- 减少 debug 时间，定位问题快\n- 强制思考设计，推动低耦合设计\n\n**TDD 的缺点**：\n- 学习曲线陡峭，团队需要磨合\n- 对 GUI、数据库等不易测试的代码不友好\n- 初期会感觉进度慢，但长期收益大\n\n**实践建议**：对于核心业务逻辑和算法模块，非常适合 TDD。建议从简单模块开始练习。', 'SUCCESS', N'gpt-4o-mini', DATEADD(MINUTE, -59, GETDATE()));

    PRINT CONCAT('Chat session 2 seeded: sessionId=', @Sid2);
END

-- =============================================
-- Session 3: 学生咨询课程思政相关
-- =============================================
DECLARE @Session3Title NVARCHAR(255) = N'工程师职业道德咨询';

IF NOT EXISTS (SELECT 1 FROM chat_sessions WHERE user_id = @StudentId AND course_id = @CourseId AND session_title = @Session3Title)
BEGIN
    INSERT INTO chat_sessions (user_id, course_id, class_group_id, session_title, created_at, updated_at)
    VALUES (@StudentId, @CourseId, @ClassId, @Session3Title, DATEADD(DAY, -1, GETDATE()), DATEADD(DAY, -1, GETDATE()));

    DECLARE @Sid3 BIGINT = SCOPE_IDENTITY();

    INSERT INTO chat_messages (session_id, role, message_text, response_status, model_name, created_at)
    VALUES
    (@Sid3, N'user', N'软件工程师有哪些职业道德规范？', 'SUCCESS', N'gpt-4o-mini', DATEADD(DAY, -1, GETDATE())),
    (@Sid3, N'assistant', N'软件工程师的职业道德规范主要包括以下方面：\n\n**1. 专业能力**\n- 不断学习，保持技术竞争力\n- 只承担自己能力范围内的技术工作\n- 对不确定性保持诚实，不盲目承诺\n\n**2. 用户利益**\n- 优先保障用户数据隐私和安全\n- 不故意开发有恶意功能的软件\n- 客观评估技术方案的优缺点\n\n**3. 诚实守信**\n- 如实报告项目进度和风险\n- 不伪造测试数据或结果\n- 遵守合同约定的责任范围\n\n**4. 社会责任**\n- 关注技术对社会的影响\n- 拒绝参与损害公众利益的项目\n- 推动行业健康发展\n\n国内外均有专门的工程师伦理规范，如 IEEE/ACM 道德准则，我国也有相关行业协会标准。', 'SUCCESS', N'gpt-4o-mini', DATEADD(DAY, -1, GETDATE())),
    (@Sid3, N'user', N'如果遇到公司要求开发违背伦理的系统，应该怎么办？', 'SUCCESS', N'gpt-4o-mini', DATEADD(DAY, -1, GETDATE())),
    (@Sid3, N'assistant', N'这是一个非常重要的职业伦理问题。建议的处理方式：\n\n**1. 明确问题性质**\n- 首先判断是否存在违法要求（如窃取用户数据、诈骗功能）\n- 区分"有道德争议"和"明确违法"两种情况\n\n**2. 内部沟通**\n- 正式向直接上级提出书面顾虑\n- 寻求技术负责人或合规部门的意见\n- 保留所有沟通记录作为证据\n\n**3. 寻求外部支持**\n- 向行业协会或伦理委员会咨询\n- 联系律师了解法律风险\n- 必要时向劳动监察部门举报\n\n**4. 决策考虑**\n- 如果问题涉及违法，坚决拒绝，参与其中可能承担刑事责任\n- 如果仅是道德争议，可以寻求折中方案\n- 做好最坏准备，包括离职保护自己\n\n**记住**：任何工作的价值都不能凌驾于法律和道德底线之上。', 'SUCCESS', N'gpt-4o-mini', DATEADD(DAY, -1, GETDATE()));

    PRINT CONCAT('Chat session 3 seeded: sessionId=', @Sid3);
END

-- =============================================
-- Session 4: 教师查看学生提问（预留）
-- =============================================
DECLARE @Session4Title NVARCHAR(255) = N'学生问题汇总分析';

IF @TeacherId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM chat_sessions WHERE user_id = @TeacherId AND course_id = @CourseId AND session_title = @Session4Title)
BEGIN
    INSERT INTO chat_sessions (user_id, course_id, class_group_id, session_title, created_at, updated_at)
    VALUES (@TeacherId, @CourseId, @ClassId, @Session4Title, GETDATE(), GETDATE());

    DECLARE @Sid4 BIGINT = SCOPE_IDENTITY();

    INSERT INTO chat_messages (session_id, role, message_text, response_status, model_name, created_at)
    VALUES
    (@Sid4, N'user', N'帮我分析一下最近学生提问的热点问题有哪些？', 'SUCCESS', N'gpt-4o-mini', GETDATE()),
    (@Sid4, N'assistant', N'根据最近的聊天记录分析，学生提问主要集中在以下几个主题：\n\n**高热度主题**：\n1. **需求分析方法**（占比最高）\n   - 用例建模、面向对象分析是高频问题\n   - 学生对理论概念与实践应用结合很感兴趣\n\n2. **软件测试**（热度较高）\n   - 单元测试 vs 集成测试的区别\n   - TDD 实践方法\n\n3. **工程师伦理**（持续关注）\n   - 职业道德边界讨论较为活跃\n   - 学生对真实案例分析反应积极\n\n**教学建议**：\n- 可以增加需求分析的实战练习\n- 在下次课程中安排测试工具演示环节\n- 适当引入更多行业真实伦理案例\n\n这些数据可以帮助教师调整教学重点，实现精准教学。', 'SUCCESS', N'gpt-4o-mini', GETDATE());

    PRINT CONCAT('Chat session 4 (teacher) seeded: sessionId=', @Sid4);
END

GO

PRINT '=== Demo chat sessions setup complete ===';
GO