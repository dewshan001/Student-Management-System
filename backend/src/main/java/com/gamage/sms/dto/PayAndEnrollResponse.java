package com.gamage.sms.dto;

public record PayAndEnrollResponse(
        PaymentDto payment,
        EnrollmentDto enrollment
) {
}
