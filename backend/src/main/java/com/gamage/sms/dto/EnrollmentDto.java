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
        String instructorName,
        Integer credits,
        String semester,
        String grade,
        EnrollmentStatus status,
        Instant enrolledAt
) {
    public static EnrollmentDto from(Enrollment enrollment) {
        String fullName = (enrollment.getStudent().getFirstName() + " " + enrollment.getStudent().getLastName()).trim();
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
                enrollment.getGrade(),
                enrollment.getStatus(),
                enrollment.getEnrolledAt()
        );
    }
}
