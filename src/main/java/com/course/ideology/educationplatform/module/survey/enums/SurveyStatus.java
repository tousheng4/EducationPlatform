package com.course.ideology.educationplatform.module.survey.enums;

/**
 * Survey lifecycle state machine.
 * DRAFT -> PUBLISHED -> CLOSED. No reverse transitions allowed.
 */
public enum SurveyStatus {
    DRAFT,
    PUBLISHED,
    CLOSED
}
