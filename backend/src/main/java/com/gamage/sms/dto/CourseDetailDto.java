package com.gamage.sms.dto;

import com.gamage.sms.entity.Course;
import com.gamage.sms.entity.CourseStatus;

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
        String semester,
        Integer maxCapacity,
        long enrolledCount,
        CourseStatus status,
        List<EnrollmentDto> enrollments,
        Instant createdAt,
        Instant updatedAt
) {
    public static CourseDetailDto from(Course course, long enrolledCount, List<EnrollmentDto> enrollments) {
        return new CourseDetailDto(
                course.getId(),
                course.getCourseCode(),
                course.getTitle(),
                course.getDescription(),
                course.getCredits(),
                course.getDepartment(),
                course.getInstructorName(),
                course.getSemester(),
                course.getMaxCapacity(),
                enrolledCount,
                course.getStatus(),
                enrollments,
                course.getCreatedAt(),
                course.getUpdatedAt()
        );
    }
}
