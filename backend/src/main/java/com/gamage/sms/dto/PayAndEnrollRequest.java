package com.gamage.sms.dto;

import com.gamage.sms.entity.PaymentMethod;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record PayAndEnrollRequest(
        @NotNull(message = "Course ID is required")
        Long courseId,

        Long studentId,

        @NotNull(message = "Payment method is required")
        PaymentMethod paymentMethod,

        @Size(max = 120, message = "Card holder name must not exceed 120 characters")
        String cardHolderName,

        @Size(max = 32, message = "Card number must not exceed 32 characters")
        String cardNumber
) {
}
