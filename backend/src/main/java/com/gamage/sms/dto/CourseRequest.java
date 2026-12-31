package com.gamage.sms.dto;

import com.gamage.sms.entity.CourseStatus;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record CourseRequest(
        @NotBlank(message = "Course code is required")
        @Size(max = 30, message = "Course code must not exceed 30 characters")
        String courseCode,

        @NotBlank(message = "Course title is required")
        @Size(max = 150, message = "Course title must not exceed 150 characters")
        String title,

        String description,

        @NotNull(message = "Credits are required")
        @Min(value = 1, message = "Credits must be at least 1")
        @Max(value = 12, message = "Credits must not exceed 12")
        Integer credits,

        @NotBlank(message = "Department is required")
        @Size(max = 100, message = "Department must not exceed 100 characters")
        String department,

        @NotBlank(message = "Instructor name is required")
        @Size(max = 120, message = "Instructor name must not exceed 120 characters")
        String instructorName,

        Long instructorUserId,

        @NotBlank(message = "Semester is required")
        @Size(max = 40, message = "Semester must not exceed 40 characters")
        String semester,

        @NotNull(message = "Max capacity is required")
        @Min(value = 1, message = "Max capacity must be at least 1")
        @Max(value = 500, message = "Max capacity must not exceed 500")
        Integer maxCapacity,

        @DecimalMin(value = "0.00", message = "Course fee must be non-negative")
        @Digits(integer = 8, fraction = 2, message = "Course fee must be a valid monetary amount")
        BigDecimal fee,

        CourseStatus status
) {
}
