package com.gamage.sms.dto;

import com.gamage.sms.entity.Student;
import com.gamage.sms.entity.StudentStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record StudentDashboardDto(
        StudentSummaryDto student,
        long enrolledCoursesCount,
        long completedCoursesCount,
        long totalCredits,
        BigDecimal totalPaid,
        long paymentsCount,
        List<EnrollmentDto> enrollments,
        List<CourseDto> availableCourses,
        List<PaymentDto> recentPayments
) {
    public record StudentSummaryDto(
            Long id,
            String studentCode,
            String firstName,
            String lastName,
            String email,
            String phone,
            LocalDate enrollmentDate,
            StudentStatus status,
            BigDecimal gpa
    ) {
        public static StudentSummaryDto from(Student student) {
            return new StudentSummaryDto(
                    student.getId(),
                    student.getStudentCode(),
                    student.getFirstName(),
                    student.getLastName(),
                    student.getEmail(),
                    student.getPhone(),
                    student.getEnrollmentDate(),
                    student.getStatus(),
                    student.getGpa()
            );
        }
    }
}
