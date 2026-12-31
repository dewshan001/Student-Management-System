package com.gamage.sms.dto;

import com.gamage.sms.entity.Student;
import com.gamage.sms.entity.StudentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record StudentDetailDto(
        Long id,
        String studentCode,
        String firstName,
        String lastName,
        String email,
        String phone,
        LocalDate dateOfBirth,
        String address,
        LocalDate enrollmentDate,
        StudentStatus status,
        BigDecimal gpa,
        long enrolledCoursesCount,
        List<EnrollmentDto> enrollments,
        List<PaymentDto> payments,
        Instant createdAt,
        Instant updatedAt
) {
    public static StudentDetailDto from(
            Student student,
            long enrolledCoursesCount,
            List<EnrollmentDto> enrollments,
            List<PaymentDto> payments
    ) {
        return new StudentDetailDto(
                student.getId(),
                student.getStudentCode(),
                student.getFirstName(),
                student.getLastName(),
                student.getEmail(),
                student.getPhone(),
                student.getDateOfBirth(),
                student.getAddress(),
                student.getEnrollmentDate(),
                student.getStatus(),
                student.getGpa(),
                enrolledCoursesCount,
                enrollments,
                payments,
                student.getCreatedAt(),
                student.getUpdatedAt()
        );
    }
}
