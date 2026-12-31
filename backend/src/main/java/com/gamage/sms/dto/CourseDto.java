package com.gamage.sms.dto;

import com.gamage.sms.entity.Course;
import com.gamage.sms.entity.CourseStatus;

import java.time.Instant;

public record CourseDto(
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
        Instant createdAt,
        Instant updatedAt
) {
    public static CourseDto from(Course course, long enrolledCount) {
        return new CourseDto(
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
                course.getCreatedAt(),
                course.getUpdatedAt()
        );
    }
}
