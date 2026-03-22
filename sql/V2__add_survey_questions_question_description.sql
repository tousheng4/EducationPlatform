-- Align survey_questions with JPA SurveyQuestion.questionDescription (Hibernate validate).
-- Safe to run on existing databases created from an older V1 without this column.

IF OBJECT_ID('dbo.survey_questions', 'U') IS NOT NULL
   AND COL_LENGTH('dbo.survey_questions', 'question_description') IS NULL
    ALTER TABLE dbo.survey_questions ADD question_description NVARCHAR(MAX) NULL;
