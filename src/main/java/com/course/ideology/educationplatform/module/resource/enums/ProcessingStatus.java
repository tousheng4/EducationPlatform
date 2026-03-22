package com.course.ideology.educationplatform.module.resource.enums;

/**
 * AI processing status state machine.
 * Transitions: NOT_PROCESSED -> PROCESSING -> SUCCESS | FAILED; FAILED -> PROCESSING (reprocess).
 */
public enum ProcessingStatus {
    NOT_PROCESSED,
    PROCESSING,
    SUCCESS,
    FAILED
}
