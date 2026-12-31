package com.gamage.sms.service;

import com.gamage.sms.dto.EnrollmentDto;
import com.gamage.sms.dto.PageResponse;
import com.gamage.sms.dto.PaymentDto;
import com.gamage.sms.dto.StudentDetailDto;
import com.gamage.sms.dto.StudentDto;
import com.gamage.sms.dto.StudentRequest;
import com.gamage.sms.entity.Enrollment;
import com.gamage.sms.entity.EnrollmentStatus;
import com.gamage.sms.entity.Payment;
import com.gamage.sms.entity.Role;
import com.gamage.sms.entity.Student;
import com.gamage.sms.entity.StudentStatus;
import com.gamage.sms.entity.User;
import com.gamage.sms.exception.ConflictException;
import com.gamage.sms.exception.ResourceNotFoundException;
import com.gamage.sms.repository.EnrollmentRepository;
import com.gamage.sms.repository.PaymentRepository;
import com.gamage.sms.repository.StudentRepository;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class StudentService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "id", "studentCode", "firstName", "lastName", "email", "enrollmentDate", "status", "gpa", "createdAt", "updatedAt"
    );

    private final StudentRepository studentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final PaymentRepository paymentRepository;
    private final CurrentUserService currentUserService;

    public StudentService(
            StudentRepository studentRepository,
            EnrollmentRepository enrollmentRepository,
            PaymentRepository paymentRepository,
            CurrentUserService currentUserService
    ) {
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.paymentRepository = paymentRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public PageResponse<StudentDto> findAll(
            String search,
            StudentStatus status,
            int page,
            int size,
            String sortBy,
            String sortDir
    ) {
        User currentUser = currentUserService.getCurrentUser();
        if (currentUser.getRole() == Role.STUDENT) {
            throw new AccessDeniedException("Students do not have permission to browse the student directory");
        }

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        String safeSortBy = (sortBy != null && ALLOWED_SORT_FIELDS.contains(sortBy)) ? sortBy : "id";
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(direction, safeSortBy));

        List<Long> instructorCourseIds = null;
        if (currentUser.getRole() == Role.INSTRUCTOR) {
            instructorCourseIds = currentUserService.getInstructorCourseIds(currentUser);
            if (instructorCourseIds.isEmpty()) {
                return PageResponse.from(new PageImpl<>(List.of(), pageable, 0));
            }
        }

        Specification<Student> spec = buildSpec(search, status, instructorCourseIds);
        Page<Student> studentPage = studentRepository.findAll(spec, pageable);

        Map<Long, Long> countsByStudentId = loadEnrollmentCounts(studentPage.getContent(), instructorCourseIds);
        Page<StudentDto> dtoPage = studentPage.map(s -> StudentDto.from(s, countsByStudentId.getOrDefault(s.getId(), 0L)));
        return PageResponse.from(dtoPage);
    }

    @Transactional(readOnly = true)
    public StudentDetailDto findById(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        if (currentUser.getRole() == Role.STUDENT) {
            throw new AccessDeniedException("Students do not have permission to view student profiles");
        }

        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));

        List<Enrollment> enrollments;
        List<Payment> payments;
        if (currentUser.getRole() == Role.INSTRUCTOR) {
            List<Long> instructorCourseIds = currentUserService.getInstructorCourseIds(currentUser);
            if (instructorCourseIds.isEmpty()) {
                throw new AccessDeniedException("You can only view students enrolled in your courses");
            }
            enrollments = enrollmentRepository.findByStudentIdAndCourseIdInWithDetails(id, instructorCourseIds);
            if (enrollments.isEmpty()) {
                throw new AccessDeniedException("You can only view students enrolled in your courses");
            }
            payments = paymentRepository.findByStudentIdAndCourseIdInWithDetails(id, instructorCourseIds);
        } else {
            enrollments = enrollmentRepository.findByStudentIdWithDetails(id);
            payments = paymentRepository.findByStudentIdWithDetails(id);
        }

        long activeCount = enrollments.stream()
                .filter(e -> e.getStatus() != EnrollmentStatus.DROPPED)
                .count();
        List<EnrollmentDto> enrollmentDtos = enrollments.stream()
                .map(EnrollmentDto::from)
                .toList();
        List<PaymentDto> paymentDtos = payments.stream()
                .map(PaymentDto::from)
                .toList();
        return StudentDetailDto.from(student, activeCount, enrollmentDtos, paymentDtos);
    }

    @Transactional
    public StudentDto create(StudentRequest request) {
        String code = request.studentCode().trim();
        String email = request.email().trim().toLowerCase(Locale.ROOT);

        checkNoDuplicateCodeOrEmail(studentRepository.findConflictingCodeOrEmail(code, email), code, email);

        Student student = new Student();
        applyRequest(student, request, code, email);
        Student saved = studentRepository.save(student);
        return StudentDto.from(saved, 0L);
    }

    @Transactional
    public StudentDto update(Long id, StudentRequest request) {
        User currentUser = currentUserService.getCurrentUser();
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));

        List<Long> instructorCourseIds = null;
        if (currentUser.getRole() == Role.INSTRUCTOR) {
            instructorCourseIds = currentUserService.getInstructorCourseIds(currentUser);
            if (instructorCourseIds.isEmpty() || !enrollmentRepository.existsByStudentIdAndCourseIdIn(id, instructorCourseIds)) {
                throw new AccessDeniedException("You can only update students enrolled in your courses");
            }
        }

        String code = request.studentCode().trim();
        String email = request.email().trim().toLowerCase(Locale.ROOT);

        checkNoDuplicateCodeOrEmail(studentRepository.findConflictingCodeOrEmailExcludingId(code, email, id), code, email);

        applyRequest(student, request, code, email);
        Student saved = studentRepository.saveAndFlush(student);
        long enrolledCount = instructorCourseIds != null
                ? enrollmentRepository.countByStudentIdAndCourseIdInAndStatusNot(id, instructorCourseIds, EnrollmentStatus.DROPPED)
                : enrollmentRepository.countByStudentIdAndStatusNot(id, EnrollmentStatus.DROPPED);
        return StudentDto.from(saved, enrolledCount);
    }

    @Transactional
    public void delete(Long id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));
        enrollmentRepository.deleteByStudentId(id);
        enrollmentRepository.flush();
        paymentRepository.deleteByStudentId(id);
        paymentRepository.flush();
        studentRepository.delete(student);
    }

    private void applyRequest(Student student, StudentRequest request, String code, String email) {
        student.setStudentCode(code);
        student.setFirstName(request.firstName().trim());
        student.setLastName(request.lastName().trim());
        student.setEmail(email);
        student.setPhone(trimToNull(request.phone()));
        student.setDateOfBirth(request.dateOfBirth());
        student.setAddress(trimToNull(request.address()));
        student.setEnrollmentDate(request.enrollmentDate() != null
                ? request.enrollmentDate()
                : (student.getEnrollmentDate() != null ? student.getEnrollmentDate() : LocalDate.now()));
        student.setStatus(request.status() != null
                ? request.status()
                : (student.getStatus() != null ? student.getStatus() : StudentStatus.ACTIVE));
        student.setGpa(request.gpa());
    }

    private void checkNoDuplicateCodeOrEmail(List<Object[]> conflicts, String code, String email) {
        if (conflicts.isEmpty()) {
            return;
        }
        for (Object[] row : conflicts) {
            String existingCode = (String) row[0];
            if (existingCode != null && existingCode.equalsIgnoreCase(code)) {
                throw new ConflictException("Student with code '" + code + "' already exists");
            }
        }
        for (Object[] row : conflicts) {
            String existingEmail = (String) row[1];
            if (existingEmail != null && existingEmail.equalsIgnoreCase(email)) {
                throw new ConflictException("Student with email '" + email + "' already exists");
            }
        }
    }

    private Specification<Student> buildSpec(String search, StudentStatus status, Collection<Long> instructorCourseIds) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (instructorCourseIds != null && query != null) {
                Subquery<Long> enrollmentSubquery = query.subquery(Long.class);
                Root<Enrollment> enrollmentRoot = enrollmentSubquery.from(Enrollment.class);
                enrollmentSubquery.select(cb.literal(1L))
                        .where(
                                cb.equal(enrollmentRoot.get("student").get("id"), root.get("id")),
                                enrollmentRoot.get("course").get("id").in(instructorCourseIds)
                        );
                predicates.add(cb.exists(enrollmentSubquery));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("studentCode")), pattern),
                        cb.like(cb.lower(root.get("firstName")), pattern),
                        cb.like(cb.lower(root.get("lastName")), pattern),
                        cb.like(cb.lower(root.get("email")), pattern)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private Map<Long, Long> loadEnrollmentCounts(List<Student> students, List<Long> instructorCourseIds) {
        Map<Long, Long> counts = new HashMap<>();
        if (students.isEmpty()) {
            return counts;
        }
        List<Long> ids = students.stream().map(Student::getId).toList();
        List<Object[]> rows = instructorCourseIds != null
                ? enrollmentRepository.countActiveByStudentIdsAndCourseIds(ids, instructorCourseIds, EnrollmentStatus.DROPPED)
                : enrollmentRepository.countActiveByStudentIds(ids, EnrollmentStatus.DROPPED);
        for (Object[] row : rows) {
            counts.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
        }
        return counts;
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
