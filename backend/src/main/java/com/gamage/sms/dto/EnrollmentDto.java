package com.gamage.sms.dto;

import com.gamage.sms.entity.Enrollment;
import com.gamage.sms.entity.EnrollmentPaymentStatus;
import com.gamage.sms.entity.EnrollmentStatus;
import com.gamage.sms.entity.Payment;

import java.math.BigDecimal;
import java.time.Instant;

public record EnrollmentDto(
        Long id,
        Long studentId,
        String studentCode,
        String studentName,
        Long courseId,
        String courseCode,
        String courseTitle,
        String instructorName,
        Integer credits,
        String semester,
        BigDecimal courseFee,
        String grade,
        EnrollmentStatus status,
        EnrollmentPaymentStatus paymentStatus,
        Long paymentId,
        String transactionReference,
        BigDecimal paidAmount,
        Instant enrolledAt
) {
    public static EnrollmentDto from(Enrollment enrollment) {
        String fullName = (enrollment.getStudent().getFirstName() + " " + enrollment.getStudent().getLastName()).trim();
        Payment payment = enrollment.getPayment();
        return new EnrollmentDto(
                enrollment.getId(),
                enrollment.getStudent().getId(),
                enrollment.getStudent().getStudentCode(),
                fullName,
                enrollment.getCourse().getId(),
                enrollment.getCourse().getCourseCode(),
                enrollment.getCourse().getTitle(),
                enrollment.getCourse().getInstructorName(),
                enrollment.getCourse().getCredits(),
                enrollment.getCourse().getSemester(),
                enrollment.getCourse().getFee(),
                enrollment.getGrade(),
                enrollment.getStatus(),
                enrollment.getPaymentStatus(),
                payment != null ? payment.getId() : null,
                payment != null ? payment.getTransactionReference() : null,
                payment != null ? payment.getAmount() : null,
                enrollment.getEnrolledAt()
        );
    }
}
