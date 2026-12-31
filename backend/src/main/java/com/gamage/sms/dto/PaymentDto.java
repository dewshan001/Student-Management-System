package com.gamage.sms.dto;

import com.gamage.sms.entity.Payment;
import com.gamage.sms.entity.PaymentMethod;
import com.gamage.sms.entity.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record PaymentDto(
        Long id,
        Long studentId,
        String studentCode,
        String studentName,
        Long courseId,
        String courseCode,
        String courseTitle,
        BigDecimal amount,
        String currency,
        PaymentMethod paymentMethod,
        String cardLast4,
        String cardHolderName,
        String transactionReference,
        PaymentStatus status,
        Instant paidAt
) {
    public static PaymentDto from(Payment payment) {
        String studentFullName = (payment.getStudent().getFirstName() + " " + payment.getStudent().getLastName()).trim();
        return new PaymentDto(
                payment.getId(),
                payment.getStudent().getId(),
                payment.getStudent().getStudentCode(),
                studentFullName,
                payment.getCourse().getId(),
                payment.getCourse().getCourseCode(),
                payment.getCourse().getTitle(),
                payment.getAmount(),
                payment.getCurrency(),
                payment.getPaymentMethod(),
                payment.getCardLast4(),
                payment.getCardHolderName(),
                payment.getTransactionReference(),
                payment.getStatus(),
                payment.getPaidAt()
        );
    }
}
