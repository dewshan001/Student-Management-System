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
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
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

        long enrolledCoursesCount = 0L;
        long completedCoursesCount = 0L;
        long totalCredits = 0L;
        for (Enrollment e : enrollments) {
            if (e.getStatus() == EnrollmentStatus.ENROLLED) {
                enrolledCoursesCount++;
            } else if (e.getStatus() == EnrollmentStatus.COMPLETED) {
                completedCoursesCount++;
            }
            if (e.getStatus() != EnrollmentStatus.DROPPED) {
                totalCredits += e.getCourse().getCredits();
            }
        }

        BigDecimal totalPaid = BigDecimal.ZERO;
        long paymentsCount = 0L;
        for (Payment p : payments) {
            if (p.getStatus() == PaymentStatus.PAID) {
                totalPaid = totalPaid.add(p.getAmount());
                paymentsCount++;
            }
        }
        totalPaid = totalPaid.setScale(2, RoundingMode.HALF_UP);

        Set<Long> enrolledCourseIds = enrollments.stream()
                .map(e -> e.getCourse().getId())
                .collect(Collectors.toSet());

        List<Object[]> openCourseRows = courseRepository.findByStatusWithInstructorAndActiveCount(
                CourseStatus.OPEN,
                EnrollmentStatus.DROPPED
        );
        List<CourseDto> availableCourses = new ArrayList<>(openCourseRows.size());
        for (Object[] row : openCourseRows) {
            Course course = (Course) row[0];
            if (!enrolledCourseIds.contains(course.getId())) {
                long activeCount = ((Number) row[1]).longValue();
                availableCourses.add(CourseDto.from(course, activeCount));
            }
        }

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
        Map<String, Long> studentsByStatus = new LinkedHashMap<>();
        for (StudentStatus status : StudentStatus.values()) {
            studentsByStatus.put(status.name(), 0L);
        }

        long totalStudents = 0L;
        BigDecimal totalGpaSum = BigDecimal.ZERO;
        long totalGpaCount = 0L;
        for (Object[] row : studentRepository.summarizeByStatus()) {
            StudentStatus status = (StudentStatus) row[0];
            long count = ((Number) row[1]).longValue();
            BigDecimal gpaSum = toBigDecimal(row[2]);
            long gpaCount = ((Number) row[3]).longValue();
            if (status != null) {
                studentsByStatus.put(status.name(), count);
            }
            totalStudents += count;
            if (gpaSum != null) {
                totalGpaSum = totalGpaSum.add(gpaSum);
            }
            totalGpaCount += gpaCount;
        }
        long activeStudents = studentsByStatus.getOrDefault(StudentStatus.ACTIVE.name(), 0L);
        double averageGpa = totalGpaCount == 0L
                ? 0.0
                : totalGpaSum.divide(BigDecimal.valueOf(totalGpaCount), 2, RoundingMode.HALF_UP).doubleValue();

        BigDecimal totalRevenue = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        long totalPayments = 0L;
        List<Object[]> paymentSummary = paymentRepository.summarizeByStatus(PaymentStatus.PAID);
        if (!paymentSummary.isEmpty()) {
            Object[] row = paymentSummary.get(0);
            totalRevenue = scaleMoney(toBigDecimal(row[0]));
            totalPayments = ((Number) row[1]).longValue();
        }

        List<Object[]> courseRows = courseRepository.summarizeCourseEnrollments(EnrollmentStatus.DROPPED);
        long totalCourses = courseRows.size();
        long openCourses = 0L;
        long totalEnrollments = 0L;
        List<DashboardStatsDto.TopCourseDto> allCourseDtos = new ArrayList<>(courseRows.size());
        for (Object[] row : courseRows) {
            Long id = ((Number) row[0]).longValue();
            String courseCode = (String) row[1];
            String title = (String) row[2];
            String department = (String) row[3];
            Integer maxCapacity = (Integer) row[4];
            CourseStatus status = (CourseStatus) row[5];
            long activeEnrolled = ((Number) row[6]).longValue();
            long totalCourseEnrollments = ((Number) row[7]).longValue();

            if (status == CourseStatus.OPEN) {
                openCourses++;
            }
            totalEnrollments += totalCourseEnrollments;
            allCourseDtos.add(new DashboardStatsDto.TopCourseDto(
                    id,
                    courseCode,
                    title,
                    department,
                    activeEnrolled,
                    maxCapacity
            ));
        }

        List<DashboardStatsDto.TopCourseDto> topCourses = allCourseDtos.stream()
                .sorted(Comparator.comparingLong(DashboardStatsDto.TopCourseDto::enrolledCount).reversed()
                        .thenComparing(DashboardStatsDto.TopCourseDto::id))
                .limit(5)
                .toList();

        List<DashboardStatsDto.RecentStudentDto> recentStudents = totalStudents == 0L
                ? List.of()
                : studentRepository.findRecentWithActiveEnrollmentCount(EnrollmentStatus.DROPPED, PageRequest.of(0, 5));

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

        List<Enrollment> myEnrollments = enrollmentRepository.findByCourseIdInWithStudent(courseIds);
        Map<Long, Student> distinctStudentsById = new LinkedHashMap<>();
        Map<Long, Long> courseCounts = new HashMap<>();
        Map<Long, Long> studentCounts = new HashMap<>();

        for (Enrollment e : myEnrollments) {
            Student student = e.getStudent();
            distinctStudentsById.putIfAbsent(student.getId(), student);
            if (e.getStatus() != EnrollmentStatus.DROPPED) {
                courseCounts.merge(e.getCourse().getId(), 1L, Long::sum);
                studentCounts.merge(student.getId(), 1L, Long::sum);
            }
        }

        List<Student> myStudents = distinctStudentsById.values().stream()
                .sorted(Comparator.comparing(Student::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder()))
                        .thenComparing(Student::getId, Comparator.reverseOrder()))
                .toList();

        BigDecimal gpaSum = BigDecimal.ZERO;
        long gpaCount = 0L;
        for (Student s : myStudents) {
            studentsByStatus.merge(s.getStatus().name(), 1L, Long::sum);
            if (s.getGpa() != null) {
                gpaSum = gpaSum.add(s.getGpa());
                gpaCount++;
            }
        }
        long activeStudents = studentsByStatus.getOrDefault(StudentStatus.ACTIVE.name(), 0L);
        double averageGpa = gpaCount == 0L
                ? 0.0
                : gpaSum.divide(BigDecimal.valueOf(gpaCount), 2, RoundingMode.HALF_UP).doubleValue();

        long openCourses = myCourses.stream().filter(c -> c.getStatus() == CourseStatus.OPEN).count();

        BigDecimal totalRevenue = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        long totalPayments = 0L;
        List<Object[]> paymentSummary = paymentRepository.summarizeByStatusAndCourseIdIn(PaymentStatus.PAID, courseIds);
        if (!paymentSummary.isEmpty()) {
            Object[] row = paymentSummary.get(0);
            totalRevenue = scaleMoney(toBigDecimal(row[0]));
            totalPayments = ((Number) row[1]).longValue();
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

    private BigDecimal toBigDecimal(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof BigDecimal bd) {
            return bd;
        }
        if (value instanceof Number num) {
            return BigDecimal.valueOf(num.doubleValue());
        }
        return new BigDecimal(value.toString());
    }

    private BigDecimal scaleMoney(BigDecimal value) {
        if (value == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return value.setScale(2, RoundingMode.HALF_UP);
    }
}
