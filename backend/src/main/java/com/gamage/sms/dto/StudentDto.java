package com.gamage.sms.dto;

import com.gamage.sms.entity.Student;
import com.gamage.sms.entity.StudentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record StudentDto(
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
        Instant createdAt,
        Instant updatedAt
) {
    public static StudentDto from(Student student, long enrolledCoursesCount) {
        return new StudentDto(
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
                student.getCreatedAt(),
                student.getUpdatedAt()
        );
    }
}
