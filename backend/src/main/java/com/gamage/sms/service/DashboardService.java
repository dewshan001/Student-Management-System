package com.gamage.sms.service;

import com.gamage.sms.dto.CourseDto;
import com.gamage.sms.dto.DashboardStatsDto;
import com.gamage.sms.dto.EnrollmentDto;
import com.gamage.sms.dto.PaymentDto;
import com.gamage.sms.dto.StudentDashboardDto;
import com.gamage.sms.entity.Course;
import com.gamage.sms.entity.CourseStatus;
import com.gamage.sms.entity.Enrollment;
import com.gamage.sms.entity.EnrollmentStatus;
import com.gamage.sms.entity.Payment;
import com.gamage.sms.entity.PaymentStatus;
import com.gamage.sms.entity.Role;
import com.gamage.sms.entity.Student;
import com.gamage.sms.entity.StudentStatus;
import com.gamage.sms.entity.User;
import com.gamage.sms.repository.CourseRepository;
import com.gamage.sms.repository.EnrollmentRepository;
import com.gamage.sms.repository.PaymentRepository;
import com.gamage.sms.repository.StudentRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final PaymentRepository paymentRepository;
    private final CurrentUserService currentUserService;

    public DashboardService(
            StudentRepository studentRepository,
            CourseRepository courseRepository,
            EnrollmentRepository enrollmentRepository,
            PaymentRepository paymentRepository,
            CurrentUserService currentUserService
    ) {
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.paymentRepository = paymentRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public DashboardStatsDto getStats() {
        User currentUser = currentUserService.getCurrentUser();
        if (currentUser.getRole() == Role.STUDENT) {
            throw new AccessDeniedException("Students do not have permission to access administrative statistics");
        }
        if (currentUser.getRole() == Role.INSTRUCTOR) {
            return buildInstructorStats(currentUser);
        }
        return buildAdminStats();
    }

    @Transactional
    public StudentDashboardDto getStudentDashboard() {
        User currentUser = currentUserService.getCurrentUser();
        if (currentUser.getRole() != Role.STUDENT) {
            throw new AccessDeniedException("Only students can access the student dashboard");
        }

        Student student = currentUserService.resolveOrCreateStudentForUser(currentUser);
        List<Enrollment> enrollments = enrollmentRepository.findByStudentIdWithDetails(student.getId());
        List<Payment> payments = paymentRepository.findByStudentIdWithDetails(student.getId());

        long enrolledCoursesCount = enrollments.stream()
                .filter(e -> e.getStatus() == EnrollmentStatus.ENROLLED)
                .count();
        long completedCoursesCount = enrollments.stream()
                .filter(e -> e.getStatus() == EnrollmentStatus.COMPLETED)
                .count();
        long totalCredits = enrollments.stream()
                .filter(e -> e.getStatus() != EnrollmentStatus.DROPPED)
                .mapToLong(e -> e.getCourse().getCredits())
                .sum();

        BigDecimal totalPaid = payments.stream()
                .filter(p -> p.getStatus() == PaymentStatus.PAID)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
        long paymentsCount = payments.stream()
                .filter(p -> p.getStatus() == PaymentStatus.PAID)
                .count();

        Set<Long> enrolledCourseIds = enrollments.stream()
                .map(e -> e.getCourse().getId())
                .collect(Collectors.toSet());

        List<Course> openCourses = courseRepository.findByStatusWithInstructor(CourseStatus.OPEN).stream()
                .filter(c -> !enrolledCourseIds.contains(c.getId()))
                .toList();

        Map<Long, Long> openCourseCounts = new HashMap<>();
        if (!openCourses.isEmpty()) {
            List<Long> openIds = openCourses.stream().map(Course::getId).toList();
            for (Object[] row : enrollmentRepository.countActiveByCourseIds(openIds, EnrollmentStatus.DROPPED)) {
                openCourseCounts.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
            }
        }

        List<CourseDto> availableCourses = openCourses.stream()
                .map(c -> CourseDto.from(c, openCourseCounts.getOrDefault(c.getId(), 0L)))
                .toList();

        List<EnrollmentDto> enrollmentDtos = enrollments.stream()
                .map(EnrollmentDto::from)
                .toList();

        List<PaymentDto> paymentDtos = payments.stream()
                .map(PaymentDto::from)
                .toList();

        return new StudentDashboardDto(
                StudentDashboardDto.StudentSummaryDto.from(student),
                enrolledCoursesCount,
                completedCoursesCount,
                totalCredits,
                totalPaid,
                paymentsCount,
                enrollmentDtos,
                availableCourses,
                paymentDtos
        );
    }

    private DashboardStatsDto buildAdminStats() {
        long totalStudents = studentRepository.count();
        long totalCourses = courseRepository.count();
        long openCourses = courseRepository.countByStatus(CourseStatus.OPEN);
        long totalEnrollments = enrollmentRepository.count();

        Double rawAvgGpa = studentRepository.findAverageGpa();
        double averageGpa = rawAvgGpa == null
                ? 0.0
                : BigDecimal.valueOf(rawAvgGpa).setScale(2, RoundingMode.HALF_UP).doubleValue();

        BigDecimal totalRevenue = scaleMoney(paymentRepository.sumAmountByStatus(PaymentStatus.PAID));
        long totalPayments = paymentRepository.countByStatus(PaymentStatus.PAID);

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
                "ADMIN",
                totalStudents,
                activeStudents,
                totalCourses,
                openCourses,
                totalEnrollments,
                averageGpa,
                totalRevenue,
                totalPayments,
                studentsByStatus,
                topCourses,
                recentStudents
        );
    }

    private DashboardStatsDto buildInstructorStats(User instructor) {
        String fullName = instructor.getFullName() != null ? instructor.getFullName().trim() : "";
        List<Course> myCourses = courseRepository.findByInstructorWithDetails(instructor.getId(), fullName);
        List<Long> courseIds = myCourses.stream().map(Course::getId).toList();

        Map<String, Long> studentsByStatus = new LinkedHashMap<>();
        for (StudentStatus status : StudentStatus.values()) {
            studentsByStatus.put(status.name(), 0L);
        }

        if (courseIds.isEmpty()) {
            return new DashboardStatsDto(
                    "INSTRUCTOR",
                    0L,
                    0L,
                    0L,
                    0L,
                    0L,
                    0.0,
                    BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP),
                    0L,
                    studentsByStatus,
                    List.of(),
                    List.of()
            );
        }

        List<Enrollment> myEnrollments = enrollmentRepository.findByCourseIdInWithDetails(courseIds);
        List<Long> studentIds = myEnrollments.stream()
                .map(e -> e.getStudent().getId())
                .distinct()
                .toList();
        List<Student> myStudents = studentIds.isEmpty()
                ? List.of()
                : studentRepository.findByIdInOrderByCreatedAtDescIdDesc(studentIds);

        for (Student s : myStudents) {
            studentsByStatus.merge(s.getStatus().name(), 1L, Long::sum);
        }
        long activeStudents = studentsByStatus.getOrDefault(StudentStatus.ACTIVE.name(), 0L);

        List<BigDecimal> gpas = myStudents.stream()
                .map(Student::getGpa)
                .filter(g -> g != null)
                .toList();
        double averageGpa = 0.0;
        if (!gpas.isEmpty()) {
            BigDecimal sum = gpas.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
            averageGpa = sum.divide(BigDecimal.valueOf(gpas.size()), 2, RoundingMode.HALF_UP).doubleValue();
        }

        long openCourses = myCourses.stream().filter(c -> c.getStatus() == CourseStatus.OPEN).count();
        BigDecimal totalRevenue = scaleMoney(paymentRepository.sumAmountByStatusAndCourseIdIn(PaymentStatus.PAID, courseIds));
        long totalPayments = paymentRepository.countByStatusAndCourseIdIn(PaymentStatus.PAID, courseIds);

        Map<Long, Long> courseCounts = new HashMap<>();
        for (Enrollment e : myEnrollments) {
            if (e.getStatus() != EnrollmentStatus.DROPPED) {
                courseCounts.merge(e.getCourse().getId(), 1L, Long::sum);
            }
        }

        List<DashboardStatsDto.TopCourseDto> topCourses = myCourses.stream()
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

        Map<Long, Long> studentCounts = new HashMap<>();
        for (Enrollment e : myEnrollments) {
            if (e.getStatus() != EnrollmentStatus.DROPPED) {
                studentCounts.merge(e.getStudent().getId(), 1L, Long::sum);
            }
        }

        List<DashboardStatsDto.RecentStudentDto> recentStudents = myStudents.stream()
                .limit(5)
                .map(s -> new DashboardStatsDto.RecentStudentDto(
                        s.getId(),
                        s.getStudentCode(),
                        s.getFirstName(),
                        s.getLastName(),
                        s.getEmail(),
                        s.getStatus(),
                        s.getGpa(),
                        s.getEnrollmentDate(),
                        studentCounts.getOrDefault(s.getId(), 0L)
                ))
                .toList();

        return new DashboardStatsDto(
                "INSTRUCTOR",
                myStudents.size(),
                activeStudents,
                myCourses.size(),
                openCourses,
                myEnrollments.size(),
                averageGpa,
                totalRevenue,
                totalPayments,
                studentsByStatus,
                topCourses,
                recentStudents
        );
    }

    private BigDecimal scaleMoney(BigDecimal value) {
        if (value == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return value.setScale(2, RoundingMode.HALF_UP);
    }
}
