package com.gamage.sms.dto;

import com.gamage.sms.entity.StudentStatus;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

public record StudentRequest(
        @NotBlank(message = "Student code is required")
        @Size(max = 30, message = "Student code must not exceed 30 characters")
        String studentCode,

        @NotBlank(message = "First name is required")
        @Size(max = 80, message = "First name must not exceed 80 characters")
        String firstName,

        @NotBlank(message = "Last name is required")
        @Size(max = 80, message = "Last name must not exceed 80 characters")
        String lastName,

        @NotBlank(message = "Email is required")
        @Email(message = "must be a well-formed email address")
        @Size(max = 160, message = "Email must not exceed 160 characters")
        String email,

        @Size(max = 30, message = "Phone must not exceed 30 characters")
        String phone,

        LocalDate dateOfBirth,

        @Size(max = 255, message = "Address must not exceed 255 characters")
        String address,

        LocalDate enrollmentDate,

        StudentStatus status,

        @DecimalMin(value = "0.00", message = "GPA must be at least 0.00")
        @DecimalMax(value = "4.00", message = "GPA must not exceed 4.00")
        @Digits(integer = 1, fraction = 2, message = "GPA must have at most 2 decimal places")
        BigDecimal gpa
) {
}
