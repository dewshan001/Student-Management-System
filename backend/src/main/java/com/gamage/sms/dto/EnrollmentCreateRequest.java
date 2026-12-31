package com.gamage.sms.dto;

import com.gamage.sms.entity.EnrollmentStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record EnrollmentCreateRequest(
        @NotNull(message = "Student ID is required")
        Long studentId,

        @NotNull(message = "Course ID is required")
        Long courseId,

        @Size(max = 5, message = "Grade must not exceed 5 characters")
        String grade,

        EnrollmentStatus status
) {
}
