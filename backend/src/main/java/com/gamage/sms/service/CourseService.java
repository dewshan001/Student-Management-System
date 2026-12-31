package com.gamage.sms.service;

import com.gamage.sms.dto.CourseDetailDto;
import com.gamage.sms.dto.CourseDto;
import com.gamage.sms.dto.CourseRequest;
import com.gamage.sms.dto.EnrollmentDto;
import com.gamage.sms.dto.PageResponse;
import com.gamage.sms.entity.Course;
import com.gamage.sms.entity.CourseStatus;
import com.gamage.sms.entity.Enrollment;
import com.gamage.sms.entity.EnrollmentPaymentStatus;
import com.gamage.sms.entity.EnrollmentStatus;
import com.gamage.sms.entity.Role;
import com.gamage.sms.entity.Student;
import com.gamage.sms.entity.User;
import com.gamage.sms.exception.BadRequestException;
import com.gamage.sms.exception.ConflictException;
import com.gamage.sms.exception.ResourceNotFoundException;
import com.gamage.sms.repository.CourseRepository;
import com.gamage.sms.repository.EnrollmentRepository;
import com.gamage.sms.repository.PaymentRepository;
import com.gamage.sms.repository.UserRepository;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class CourseService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "id", "courseCode", "title", "credits", "department", "instructorName", "semester", "maxCapacity", "fee", "status", "createdAt", "updatedAt"
    );

    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;

    public CourseService(
            CourseRepository courseRepository,
            EnrollmentRepository enrollmentRepository,
            PaymentRepository paymentRepository,
            UserRepository userRepository,
            CurrentUserService currentUserService
    ) {
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public PageResponse<CourseDto> findAll(
            String search,
            CourseStatus status,
            String department,
            Boolean mineOnly,
            int page,
            int size,
            String sortBy,
            String sortDir
    ) {
        User currentUser = currentUserService.getCurrentUser();

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        String safeSortBy = (sortBy != null && ALLOWED_SORT_FIELDS.contains(sortBy)) ? sortBy : "id";
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(direction, safeSortBy));

        Map<Long, StudentCourseEnrollmentState> studentEnrollmentByCourseId = new HashMap<>();
        Collection<Long> restrictCourseIds = null;
        User instructorFilter = null;

        if (currentUser.getRole() == Role.STUDENT) {
            Student self = currentUserService.resolveOrCreateStudentForUser(currentUser);
            for (Object[] row : enrollmentRepository.findStudentCourseStatuses(self.getId())) {
                Long enrolledCourseId = ((Number) row[0]).longValue();
                EnrollmentStatus enrollmentStatus = (EnrollmentStatus) row[1];
                EnrollmentPaymentStatus paymentStatus = (EnrollmentPaymentStatus) row[2];
                studentEnrollmentByCourseId.put(
                        enrolledCourseId,
                        new StudentCourseEnrollmentState(enrollmentStatus, paymentStatus)
                );
            }
            if (Boolean.TRUE.equals(mineOnly)) {
                if (studentEnrollmentByCourseId.isEmpty()) {
                    return PageResponse.from(new PageImpl<>(List.of(), pageable, 0));
                }
                restrictCourseIds = studentEnrollmentByCourseId.keySet();
            }
        } else if (currentUser.getRole() == Role.INSTRUCTOR && Boolean.TRUE.equals(mineOnly)) {
            instructorFilter = currentUser;
        }

        Specification<Course> spec = buildSpec(search, status, department, restrictCourseIds, instructorFilter);
        Page<Course> coursePage = courseRepository.findAll(spec, pageable);

        Map<Long, Long> countsByCourseId = loadEnrollmentCounts(coursePage.getContent());
        Page<CourseDto> dtoPage = coursePage.map(c -> {
            long count = countsByCourseId.getOrDefault(c.getId(), 0L);
            if (currentUser.getRole() == Role.STUDENT) {
                StudentCourseEnrollmentState myEnrollment = studentEnrollmentByCourseId.get(c.getId());
                return CourseDto.from(
                        c,
                        count,
                        myEnrollment != null,
                        myEnrollment != null ? myEnrollment.status() : null,
                        myEnrollment != null ? myEnrollment.paymentStatus() : null,
                        false
                );
            }
            if (currentUser.getRole() == Role.INSTRUCTOR) {
                return CourseDto.from(c, count, false, null, null, currentUserService.isCourseTaughtBy(c, currentUser));
            }
            return CourseDto.from(c, count);
        });
        return PageResponse.from(dtoPage);
    }

    @Transactional
    public CourseDetailDto findById(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        Course course = courseRepository.findByIdWithInstructor(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));

        long activeCount;
        boolean enrolledByCurrentUser = false;
        EnrollmentStatus currentUserEnrollmentStatus = null;
        EnrollmentPaymentStatus currentUserPaymentStatus = null;
        boolean taughtByCurrentUser = false;
        List<Enrollment> visibleEnrollments;

        if (currentUser.getRole() == Role.ADMIN) {
            List<Enrollment> allEnrollments = enrollmentRepository.findByCourseIdWithDetails(id);
            activeCount = countActive(allEnrollments);
            visibleEnrollments = allEnrollments;
        } else if (currentUser.getRole() == Role.INSTRUCTOR) {
            taughtByCurrentUser = currentUserService.isCourseTaughtBy(course, currentUser);
            if (taughtByCurrentUser) {
                List<Enrollment> allEnrollments = enrollmentRepository.findByCourseIdWithDetails(id);
                activeCount = countActive(allEnrollments);
                visibleEnrollments = allEnrollments;
            } else {
                activeCount = enrollmentRepository.countByCourseIdAndStatusNot(id, EnrollmentStatus.DROPPED);
                visibleEnrollments = List.of();
            }
        } else {
            List<Enrollment> allEnrollments = enrollmentRepository.findByCourseIdWithDetails(id);
            activeCount = countActive(allEnrollments);
            Student self = currentUserService.resolveOrCreateStudentForUser(currentUser);
            Enrollment mine = allEnrollments.stream()
                    .filter(e -> e.getStudent().getId().equals(self.getId()))
                    .findFirst()
                    .orElse(null);
            if (mine != null) {
                enrolledByCurrentUser = true;
                currentUserEnrollmentStatus = mine.getStatus();
                currentUserPaymentStatus = mine.getPaymentStatus();
                visibleEnrollments = List.of(mine);
            } else {
                visibleEnrollments = List.of();
            }
        }

        List<EnrollmentDto> enrollmentDtos = visibleEnrollments.stream()
                .map(EnrollmentDto::from)
                .toList();

        return CourseDetailDto.from(
                course,
                activeCount,
                enrolledByCurrentUser,
                currentUserEnrollmentStatus,
                currentUserPaymentStatus,
                taughtByCurrentUser,
                enrollmentDtos
        );
    }

    @Transactional
    public CourseDto create(CourseRequest request) {
        String code = request.courseCode().trim().toUpperCase(Locale.ROOT);
        if (courseRepository.existsByCourseCodeIgnoreCase(code)) {
            throw new ConflictException("Course with code '" + code + "' already exists");
        }

        Course course = new Course();
        applyRequest(course, request, code);
        Course saved = courseRepository.saveAndFlush(course);
        return CourseDto.from(saved, 0L);
    }

    @Transactional
    public CourseDto update(Long id, CourseRequest request) {
        Course course = courseRepository.findByIdWithInstructor(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));

        String code = request.courseCode().trim().toUpperCase(Locale.ROOT);
        if (courseRepository.existsByCourseCodeIgnoreCaseAndIdNot(code, id)) {
            throw new ConflictException("Course with code '" + code + "' already exists");
        }

        applyRequest(course, request, code);
        Course saved = courseRepository.saveAndFlush(course);
        long enrolledCount = enrollmentRepository.countByCourseIdAndStatusNot(id, EnrollmentStatus.DROPPED);
        return CourseDto.from(saved, enrolledCount);
    }

    @Transactional
    public void delete(Long id) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));
        enrollmentRepository.deleteByCourseId(id);
        enrollmentRepository.flush();
        paymentRepository.deleteByCourseId(id);
        paymentRepository.flush();
        courseRepository.delete(course);
    }

    private void applyRequest(Course course, CourseRequest request, String code) {
        course.setCourseCode(code);
        course.setTitle(request.title().trim());
        course.setDescription(trimToNull(request.description()));
        course.setCredits(request.credits());
        course.setDepartment(request.department().trim());
        course.setInstructorName(request.instructorName().trim());

        if (request.instructorUserId() != null) {
            User instructor = userRepository.findById(request.instructorUserId())
                    .orElseThrow(() -> new BadRequestException("Instructor user not found with id: " + request.instructorUserId()));
            if (instructor.getRole() != Role.INSTRUCTOR) {
                throw new BadRequestException("Assigned instructorUserId must belong to a user with INSTRUCTOR role");
            }
            course.setInstructorUser(instructor);
        } else {
            course.setInstructorUser(null);
        }

        course.setSemester(request.semester().trim());
        course.setMaxCapacity(request.maxCapacity());
        BigDecimal fee = request.fee() != null
                ? request.fee().setScale(2, RoundingMode.HALF_UP)
                : (course.getFee() != null ? course.getFee() : Course.DEFAULT_FEE);
        course.setFee(fee);
        course.setStatus(request.status() != null
                ? request.status()
                : (course.getStatus() != null ? course.getStatus() : CourseStatus.OPEN));
    }

    private Specification<Course> buildSpec(
            String search,
            CourseStatus status,
            String department,
            Collection<Long> restrictCourseIds,
            User instructorFilter
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (restrictCourseIds != null) {
                predicates.add(root.get("id").in(restrictCourseIds));
            }
            if (instructorFilter != null) {
                Join<Course, User> instructorJoin = root.join("instructorUser", JoinType.LEFT);
                String fullName = instructorFilter.getFullName() != null
                        ? instructorFilter.getFullName().trim().toLowerCase(Locale.ROOT)
                        : "";
                predicates.add(cb.or(
                        cb.equal(instructorJoin.get("id"), instructorFilter.getId()),
                        cb.equal(cb.lower(root.get("instructorName")), fullName)
                ));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (department != null && !department.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("department")), department.trim().toLowerCase(Locale.ROOT)));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("courseCode")), pattern),
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("department")), pattern),
                        cb.like(cb.lower(root.get("instructorName")), pattern),
                        cb.like(cb.lower(root.get("semester")), pattern)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private Map<Long, Long> loadEnrollmentCounts(List<Course> courses) {
        Map<Long, Long> counts = new HashMap<>();
        if (courses.isEmpty()) {
            return counts;
        }
        List<Long> ids = courses.stream().map(Course::getId).toList();
        for (Object[] row : enrollmentRepository.countActiveByCourseIds(ids, EnrollmentStatus.DROPPED)) {
            counts.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
        }
        return counts;
    }

    private long countActive(List<Enrollment> enrollments) {
        return enrollments.stream()
                .filter(e -> e.getStatus() != EnrollmentStatus.DROPPED)
                .count();
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private record StudentCourseEnrollmentState(
            EnrollmentStatus status,
            EnrollmentPaymentStatus paymentStatus
    ) {
    }
}
