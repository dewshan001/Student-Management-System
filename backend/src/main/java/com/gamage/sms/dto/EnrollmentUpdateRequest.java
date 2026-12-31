package com.gamage.sms.dto;

import com.gamage.sms.entity.EnrollmentStatus;
import jakarta.validation.constraints.Size;

public record EnrollmentUpdateRequest(
        @Size(max = 5, message = "Grade must not exceed 5 characters")
        String grade,

        EnrollmentStatus status
) {
}
