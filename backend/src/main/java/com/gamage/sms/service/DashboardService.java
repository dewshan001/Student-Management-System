package com.gamage.sms.service;

import com.gamage.sms.dto.DashboardStatsDto;
import com.gamage.sms.entity.Course;
import com.gamage.sms.entity.CourseStatus;
import com.gamage.sms.entity.EnrollmentStatus;
import com.gamage.sms.entity.Student;
import com.gamage.sms.entity.StudentStatus;
import com.gamage.sms.repository.CourseRepository;
import com.gamage.sms.repository.EnrollmentRepository;
import com.gamage.sms.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;

    public DashboardService(
            StudentRepository studentRepository,
            CourseRepository courseRepository,
            EnrollmentRepository enrollmentRepository
    ) {
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    @Transactional(readOnly = true)
    public DashboardStatsDto getStats() {
        long totalStudents = studentRepository.count();
        long totalCourses = courseRepository.count();
        long openCourses = courseRepository.countByStatus(CourseStatus.OPEN);
        long totalEnrollments = enrollmentRepository.count();

        Double rawAvgGpa = studentRepository.findAverageGpa();
        double averageGpa = rawAvgGpa == null
                ? 0.0
                : BigDecimal.valueOf(rawAvgGpa).setScale(2, RoundingMode.HALF_UP).doubleValue();

        Map<String, Long> studentsByStatus = new LinkedHashMap<>();
        for (StudentStatus status : StudentStatus.values()) {
            studentsByStatus.put(status.name(), studentRepository.countByStatus(status));
        }
        long activeStudents = studentsByStatus.getOrDefault(StudentStatus.ACTIVE.name(), 0L);

        Map<Long, Long> courseCounts = new HashMap<>();
        for (Object[] row : enrollmentRepository.countActiveGroupedByCourse(EnrollmentStatus.DROPPED)) {
            courseCounts.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
        }

        List<Course> allCourses = courseRepository.findAll();
        List<DashboardStatsDto.TopCourseDto> topCourses = allCourses.stream()
                .map(c -> new DashboardStatsDto.TopCourseDto(
                        c.getId(),
                        c.getCourseCode(),
                        c.getTitle(),
                        c.getDepartment(),
                        courseCounts.getOrDefault(c.getId(), 0L),
                        c.getMaxCapacity()
                ))
                .sorted(Comparator.comparingLong(DashboardStatsDto.TopCourseDto::enrolledCount).reversed()
                        .thenComparing(DashboardStatsDto.TopCourseDto::id))
                .limit(5)
                .toList();

        List<Student> recent = studentRepository.findTop5ByOrderByCreatedAtDescIdDesc();
        Map<Long, Long> recentStudentCounts = new HashMap<>();
        if (!recent.isEmpty()) {
            List<Long> recentIds = recent.stream().map(Student::getId).toList();
            for (Object[] row : enrollmentRepository.countActiveByStudentIds(recentIds, EnrollmentStatus.DROPPED)) {
                recentStudentCounts.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
            }
        }

        List<DashboardStatsDto.RecentStudentDto> recentStudents = recent.stream()
                .map(s -> new DashboardStatsDto.RecentStudentDto(
                        s.getId(),
                        s.getStudentCode(),
                        s.getFirstName(),
                        s.getLastName(),
                        s.getEmail(),
                        s.getStatus(),
                        s.getGpa(),
                        s.getEnrollmentDate(),
                        recentStudentCounts.getOrDefault(s.getId(), 0L)
                ))
                .toList();

        return new DashboardStatsDto(
                totalStudents,
                activeStudents,
                totalCourses,
                openCourses,
                totalEnrollments,
                averageGpa,
                studentsByStatus,
                topCourses,
                recentStudents
        );
    }
}
