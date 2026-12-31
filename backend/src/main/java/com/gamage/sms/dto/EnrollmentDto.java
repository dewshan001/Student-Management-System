package com.gamage.sms.dto;

import com.gamage.sms.entity.Enrollment;
import com.gamage.sms.entity.EnrollmentStatus;

import java.time.Instant;

public record EnrollmentDto(
        Long id,
        Long studentId,
        String studentCode,
        String studentName,
        Long courseId,
        String courseCode,
        String courseTitle,
        String grade,
        EnrollmentStatus status,
        Instant enrolledAt
) {
    public static EnrollmentDto from(Enrollment enrollment) {
        String fullName = enrollment.getStudent().getFirstName() + " " + enrollment.getStudent().getLastName();
        return new EnrollmentDto(
                enrollment.getId(),
                enrollment.getStudent().getId(),
                enrollment.getStudent().getStudentCode(),
                fullName.trim(),
                enrollment.getCourse().getId(),
                enrollment.getCourse().getCourseCode(),
                enrollment.getCourse().getTitle(),
                enrollment.getGrade(),
                enrollment.getStatus(),
                enrollment.getEnrolledAt()
        );
    }
}
