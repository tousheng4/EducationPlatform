package com.course.ideology.educationplatform.module.survey.enums;

/**
 * Survey question types supported in MVP.
 */
public enum QuestionType {
    SINGLE_CHOICE,
    MULTIPLE_CHOICE,
    TEXT,
    RATING,
    /** 是 / 否，答案以选项 id 存储（与单选相同） */
    BOOLEAN
}
