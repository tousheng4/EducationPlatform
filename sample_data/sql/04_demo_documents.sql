USE [course_ideology_platform];
GO

DECLARE @CourseId BIGINT = (SELECT TOP 1 id FROM courses WHERE course_code = 'SE101');
IF @CourseId IS NULL
BEGIN
    PRINT 'SE101 course not found';
    RETURN;
END

DECLARE @TeacherId BIGINT = (SELECT TOP 1 id FROM users WHERE username = 'teacher_demo');

-- Section 1: 第一章：软件工程概述
INSERT INTO knowledge_documents (course_id, section_id, title, source_info, uploader_id, file_name, file_ext, file_size, storage_path, file_path, file_size_bytes, review_status, processing_status, allow_download, preview_text, created_at, is_visible, mime_type)
VALUES
(@CourseId, 23, N'软件工程概述学习指南', N'课程配套讲义', @TeacherId, N'ch1_guide.docx', 'docx', 512000, N'/resources/sec1/guide.docx', N'/resources/sec1/guide.docx', 512000, 'APPROVED', 'COMPLETED', 1, N'本章介绍软件工程的定义、发展历程、主要领域和基本概念，帮助理解软件工程的基本框架。', GETDATE(), 1, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
(@CourseId, 23, N'软件工程概述习题集', N'课后练习', @TeacherId, N'ch1_exercises.docx', 'docx', 256000, N'/resources/sec1/exercises.docx', N'/resources/sec1/exercises.docx', 'APPROVED', 'COMPLETED', 1, N'包含本章重要知识点的习题和答案，帮助巩固学习内容。', GETDATE(), 1, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

-- Section 2: 第二章：软件需求分析
INSERT INTO knowledge_documents (course_id, section_id, title, source_info, uploader_id, file_name, file_ext, file_size, storage_path, file_path, file_size_bytes, review_status, processing_status, allow_download, preview_text, created_at, is_visible, mime_type)
VALUES
(@CourseId, 24, N'需求分析方法总结', N'课程配套讲义', @TeacherId, N'ch2_guide.docx', 'docx', 512000, N'/resources/sec2/guide.docx', N'/resources/sec2/guide.docx', 512000, 'APPROVED', 'COMPLETED', 1, N'介绍需求获取、需求分析、需求建模和需求规格说明的方法与技巧。', GETDATE(), 1, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
(@CourseId, 24, N'需求文档写作模板', N'实践模板', @TeacherId, N'ch2_template.docx', 'docx', 384000, N'/resources/sec2/template.docx', N'/resources/sec2/template.docx', 384000, 'APPROVED', 'COMPLETED', 1, N'软件需求规格说明书模板，可直接用于项目实践。', GETDATE(), 1, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

-- Section 3: 第三章：软件设计原则
INSERT INTO knowledge_documents (course_id, section_id, title, source_info, uploader_id, file_name, file_ext, file_size, storage_path, file_path, file_size_bytes, review_status, processing_status, allow_download, preview_text, created_at, is_visible, mime_type)
VALUES
(@CourseId, 25, N'面向对象设计原则', N'课程配套讲义', @TeacherId, N'ch3_guide.docx', 'docx', 512000, N'/resources/sec3/guide.docx', N'/resources/sec3/guide.docx', 512000, 'APPROVED', 'COMPLETED', 1, N'详细介绍SOLID原则及其在软件设计中的应用，包含实际案例分析。', GETDATE(), 1, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
(@CourseId, 25, N'设计原则练习题', N'课后练习', @TeacherId, N'ch3_exercises.docx', 'docx', 256000, N'/resources/sec3/exercises.docx', N'/resources/sec3/exercises.docx', 256000, 'APPROVED', 'COMPLETED', 1, N'设计原则相关练习题及详细解答。', GETDATE(), 1, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

-- Section 4: 第四章：软件测试方法
INSERT INTO knowledge_documents (course_id, section_id, title, source_info, uploader_id, file_name, file_ext, file_size, storage_path, file_path, file_size_bytes, review_status, processing_status, allow_download, preview_text, created_at, is_visible, mime_type)
VALUES
(@CourseId, 26, N'软件测试技术总结', N'课程配套讲义', @TeacherId, N'ch4_guide.docx', 'docx', 512000, N'/resources/sec4/guide.docx', N'/resources/sec4/guide.docx', 512000, 'APPROVED', 'COMPLETED', 1, N'涵盖单元测试、集成测试、系统测试和验收测试的理论与实践。', GETDATE(), 1, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
(@CourseId, 26, N'测试用例设计方法', N'实践指导', @TeacherId, N'ch4_cases.docx', 'docx', 384000, N'/resources/sec4/cases.docx', N'/resources/sec4/cases.docx', 384000, 'APPROVED', 'COMPLETED', 1, N'介绍等价类划分、边界值分析、判定表等测试用例设计方法。', GETDATE(), 1, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

-- Section 5: 第五章：软件项目管理
INSERT INTO knowledge_documents (course_id, section_id, title, source_info, uploader_id, file_name, file_ext, file_size, storage_path, file_path, file_size_bytes, review_status, processing_status, allow_download, preview_text, created_at, is_visible, mime_type)
VALUES
(@CourseId, 27, N'项目管理基础知识', N'课程配套讲义', @TeacherId, N'ch5_guide.docx', 'docx', 512000, N'/resources/sec5/guide.docx', N'/resources/sec5/guide.docx', 512000, 'APPROVED', 'COMPLETED', 1, N'软件项目管理的核心知识，包括范围、时间、成本、质量管理等知识领域。', GETDATE(), 1, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
(@CourseId, 27, N'敏捷开发实践指南', N'现代开发方法', @TeacherId, N'ch5_agile.docx', 'docx', 448000, N'/resources/sec5/agile.docx', N'/resources/sec5/agile.docx', 448000, 'APPROVED', 'COMPLETED', 1, N'敏捷开发方法Scrum和Kanban的实践指导。', GETDATE(), 1, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

-- Section 6: 课程思政：工程师职业道德与责任
INSERT INTO knowledge_documents (course_id, section_id, title, source_info, uploader_id, file_name, file_ext, file_size, storage_path, file_path, file_size_bytes, review_status, processing_status, allow_download, preview_text, created_at, is_visible, mime_type)
VALUES
(@CourseId, 28, N'工程师职业道德规范', N'思政教育材料', @TeacherId, N'ch6_ethics.docx', 'docx', 512000, N'/resources/sec6/ethics.docx', N'/resources/sec6/ethics.docx', 512000, 'APPROVED', 'COMPLETED', 1, N'软件工程师应当遵守的职业道德规范，包括诚实守信、隐私保护、质量优先等方面。', GETDATE(), 1, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
(@CourseId, 28, N'软件知识产权法规', N'法律知识普及', @TeacherId, N'ch6_ipr.docx', 'docx', 384000, N'/resources/sec6/ipr.docx', N'/resources/sec6/ipr.docx', 384000, 'APPROVED', 'COMPLETED', 1, N'软件知识产权相关法律法规科普，包括著作权、专利、商标等内容。', GETDATE(), 1, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

PRINT 'Word documents inserted for all 6 sections';
GO