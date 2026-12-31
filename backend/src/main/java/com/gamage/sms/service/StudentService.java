package com.gamage.sms.service;

import com.gamage.sms.dto.EnrollmentDto;
import com.gamage.sms.dto.PageResponse;
import com.gamage.sms.dto.StudentDetailDto;
import com.gamage.sms.dto.StudentDto;
import com.gamage.sms.dto.StudentRequest;
import com.gamage.sms.entity.Enrollment;
import com.gamage.sms.entity.EnrollmentStatus;
import com.gamage.sms.entity.Student;
import com.gamage.sms.entity.StudentStatus;
import com.gamage.sms.exception.ConflictException;
import com.gamage.sms.exception.ResourceNotFoundException;
import com.gamage.sms.repository.EnrollmentRepository;
import com.gamage.sms.repository.StudentRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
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

    public StudentService(StudentRepository studentRepository, EnrollmentRepository enrollmentRepository) {
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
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
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        String safeSortBy = (sortBy != null && ALLOWED_SORT_FIELDS.contains(sortBy)) ? sortBy : "id";
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(direction, safeSortBy));

        Specification<Student> spec = buildSpec(search, status);
        Page<Student> studentPage = studentRepository.findAll(spec, pageable);

        Map<Long, Long> countsByStudentId = loadEnrollmentCounts(studentPage.getContent());
        Page<StudentDto> dtoPage = studentPage.map(s -> StudentDto.from(s, countsByStudentId.getOrDefault(s.getId(), 0L)));
        return PageResponse.from(dtoPage);
    }

    @Transactional(readOnly = true)
    public StudentDetailDto findById(Long id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));
        List<Enrollment> enrollments = enrollmentRepository.findByStudentIdWithDetails(id);
        long activeCount = enrollments.stream()
                .filter(e -> e.getStatus() != EnrollmentStatus.DROPPED)
                .count();
        List<EnrollmentDto> enrollmentDtos = enrollments.stream()
                .map(EnrollmentDto::from)
                .toList();
        return StudentDetailDto.from(student, activeCount, enrollmentDtos);
    }

    @Transactional
    public StudentDto create(StudentRequest request) {
        String code = request.studentCode().trim();
        String email = request.email().trim().toLowerCase(Locale.ROOT);

        if (studentRepository.existsByStudentCodeIgnoreCase(code)) {
            throw new ConflictException("Student with code '" + code + "' already exists");
        }
        if (studentRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Student with email '" + email + "' already exists");
        }

        Student student = new Student();
        applyRequest(student, request, code, email);
        Student saved = studentRepository.save(student);
        return StudentDto.from(saved, 0L);
    }

    @Transactional
    public StudentDto update(Long id, StudentRequest request) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));

        String code = request.studentCode().trim();
        String email = request.email().trim().toLowerCase(Locale.ROOT);

        if (studentRepository.existsByStudentCodeIgnoreCaseAndIdNot(code, id)) {
            throw new ConflictException("Student with code '" + code + "' already exists");
        }
        if (studentRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new ConflictException("Student with email '" + email + "' already exists");
        }

        applyRequest(student, request, code, email);
        Student saved = studentRepository.saveAndFlush(student);
        long enrolledCount = enrollmentRepository.countByStudentIdAndStatusNot(id, EnrollmentStatus.DROPPED);
        return StudentDto.from(saved, enrolledCount);
    }

    @Transactional
    public void delete(Long id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));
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

    private Specification<Student> buildSpec(String search, StudentStatus status) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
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

    private Map<Long, Long> loadEnrollmentCounts(List<Student> students) {
        Map<Long, Long> counts = new HashMap<>();
        if (students.isEmpty()) {
            return counts;
        }
        List<Long> ids = students.stream().map(Student::getId).toList();
        for (Object[] row : enrollmentRepository.countActiveByStudentIds(ids, EnrollmentStatus.DROPPED)) {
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
