package com.gamage.sms.dto;

import com.gamage.sms.entity.Course;
import com.gamage.sms.entity.CourseStatus;
import com.gamage.sms.entity.EnrollmentStatus;

import java.time.Instant;
import java.util.List;

public record CourseDetailDto(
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
        long enrolledCount,
        CourseStatus status,
        boolean enrolledByCurrentUser,
        EnrollmentStatus currentUserEnrollmentStatus,
        boolean taughtByCurrentUser,
        List<EnrollmentDto> enrollments,
        Instant createdAt,
        Instant updatedAt
) {
    public static CourseDetailDto from(
            Course course,
            long enrolledCount,
            boolean enrolledByCurrentUser,
            EnrollmentStatus currentUserEnrollmentStatus,
            boolean taughtByCurrentUser,
            List<EnrollmentDto> enrollments
    ) {
        Long instructorUserId = course.getInstructorUser() != null ? course.getInstructorUser().getId() : null;
        return new CourseDetailDto(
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
                enrolledCount,
                course.getStatus(),
                enrolledByCurrentUser,
                currentUserEnrollmentStatus,
                taughtByCurrentUser,
                enrollments,
                course.getCreatedAt(),
                course.getUpdatedAt()
        );
    }
}
