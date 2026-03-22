package com.course.ideology.educationplatform.module.system.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApiStatusDto {
    private String endpoint;
    private String status;
    private Long latencyMs;
    private LocalDateTime lastChecked;
    private String errorMessage;
}