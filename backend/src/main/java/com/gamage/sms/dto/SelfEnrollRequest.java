package com.gamage.sms.dto;

import jakarta.validation.constraints.NotNull;

public record SelfEnrollRequest(
        @NotNull(message = "Course ID is required")
        Long courseId
) {
}
