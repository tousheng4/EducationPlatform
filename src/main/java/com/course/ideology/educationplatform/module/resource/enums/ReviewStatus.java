package com.course.ideology.educationplatform.module.resource.enums;

/**
 * Resource review status state machine.
 * Transitions: PENDING -> APPROVED | REJECTED; REJECTED -> PENDING (resubmit).
 */
public enum ReviewStatus {
    PENDING,
    APPROVED,
    REJECTED
}
