package com.gamage.sms.dto;

import com.gamage.sms.entity.Course;
import com.gamage.sms.entity.CourseStatus;
import com.gamage.sms.entity.EnrollmentPaymentStatus;
import com.gamage.sms.entity.EnrollmentStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record CourseDto(
        Long id,
        String courseCode,
        String title,
        String description,
        Integer credits,
        String department,
        String instructorName,
        Long instructorUserId,
        String semester,
        Integer maxCapacity,
        BigDecimal fee,
        long enrolledCount,
        CourseStatus status,
        boolean enrolledByCurrentUser,
        EnrollmentStatus currentUserEnrollmentStatus,
        EnrollmentPaymentStatus currentUserPaymentStatus,
        boolean taughtByCurrentUser,
        Instant createdAt,
        Instant updatedAt
) {
    public static CourseDto from(Course course, long enrolledCount) {
        return from(course, enrolledCount, false, null, null, false);
    }

    public static CourseDto from(
            Course course,
            long enrolledCount,
            boolean enrolledByCurrentUser,
            EnrollmentStatus currentUserEnrollmentStatus,
            EnrollmentPaymentStatus currentUserPaymentStatus,
            boolean taughtByCurrentUser
    ) {
        Long instructorUserId = course.getInstructorUser() != null ? course.getInstructorUser().getId() : null;
        return new CourseDto(
                course.getId(),
                course.getCourseCode(),
                course.getTitle(),
                course.getDescription(),
                course.getCredits(),
                course.getDepartment(),
                course.getInstructorName(),
                instructorUserId,
                course.getSemester(),
                course.getMaxCapacity(),
                course.getFee(),
                enrolledCount,
                course.getStatus(),
                enrolledByCurrentUser,
                currentUserEnrollmentStatus,
                currentUserPaymentStatus,
                taughtByCurrentUser,
                course.getCreatedAt(),
                course.getUpdatedAt()
        );
    }
}
