package com.gamage.sms.dto;

import com.gamage.sms.entity.StudentStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public record DashboardStatsDto(
        String scope,
        long totalStudents,
        long activeStudents,
        long totalCourses,
        long openCourses,
        long totalEnrollments,
        double averageGpa,
        BigDecimal totalRevenue,
        long totalPayments,
        Map<String, Long> studentsByStatus,
        List<TopCourseDto> topCourses,
        List<RecentStudentDto> recentStudents
) {
    public record TopCourseDto(
            Long id,
            String courseCode,
            String title,
            String department,
            long enrolledCount,
            Integer maxCapacity
    ) {
    }

    public record RecentStudentDto(
            Long id,
            String studentCode,
            String firstName,
            String lastName,
            String email,
            StudentStatus status,
            BigDecimal gpa,
            LocalDate enrollmentDate,
            long enrolledCoursesCount
    ) {
    }
}
