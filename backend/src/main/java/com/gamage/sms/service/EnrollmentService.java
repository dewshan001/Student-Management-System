package com.gamage.sms.service;

import com.gamage.sms.dto.EnrollmentCreateRequest;
import com.gamage.sms.dto.EnrollmentDto;
import com.gamage.sms.dto.EnrollmentUpdateRequest;
import com.gamage.sms.entity.Course;
import com.gamage.sms.entity.CourseStatus;
import com.gamage.sms.entity.Enrollment;
import com.gamage.sms.entity.EnrollmentStatus;
import com.gamage.sms.entity.Student;
import com.gamage.sms.exception.BadRequestException;
import com.gamage.sms.exception.ConflictException;
import com.gamage.sms.exception.ResourceNotFoundException;
import com.gamage.sms.repository.CourseRepository;
import com.gamage.sms.repository.EnrollmentRepository;
import com.gamage.sms.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class EnrollmentService {

    private final EnrollmentRepository enrollmentRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;

    public EnrollmentService(
            EnrollmentRepository enrollmentRepository,
            StudentRepository studentRepository,
            CourseRepository courseRepository
    ) {
        this.enrollmentRepository = enrollmentRepository;
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
    }

    @Transactional(readOnly = true)
    public List<EnrollmentDto> findAll(Long studentId, Long courseId) {
        List<Enrollment> enrollments;
        if (studentId != null && courseId != null) {
            enrollments = enrollmentRepository.findByStudentIdAndCourseIdWithDetails(studentId, courseId);
        } else if (studentId != null) {
            enrollments = enrollmentRepository.findByStudentIdWithDetails(studentId);
        } else if (courseId != null) {
            enrollments = enrollmentRepository.findByCourseIdWithDetails(courseId);
        } else {
            enrollments = enrollmentRepository.findAllWithDetails();
        }
        return enrollments.stream().map(EnrollmentDto::from).toList();
    }

    @Transactional
    public EnrollmentDto create(EnrollmentCreateRequest request) {
        Student student = studentRepository.findById(request.studentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + request.studentId()));
        Course course = courseRepository.findById(request.courseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.courseId()));

        if (enrollmentRepository.existsByStudentIdAndCourseId(student.getId(), course.getId())) {
            throw new ConflictException("Student '" + student.getStudentCode() + "' is already enrolled in course '" + course.getCourseCode() + "'");
        }

        if (course.getStatus() != CourseStatus.OPEN) {
            throw new BadRequestException("Course '" + course.getCourseCode() + "' is not open for enrollment (status: " + course.getStatus() + ")");
        }

        EnrollmentStatus targetStatus = request.status() != null ? request.status() : EnrollmentStatus.ENROLLED;
        if (targetStatus != EnrollmentStatus.DROPPED) {
            long currentEnrolled = enrollmentRepository.countByCourseIdAndStatusNot(course.getId(), EnrollmentStatus.DROPPED);
            if (currentEnrolled >= course.getMaxCapacity()) {
                throw new BadRequestException("Course '" + course.getCourseCode() + "' has reached its maximum capacity of " + course.getMaxCapacity());
            }
        }

        Enrollment enrollment = new Enrollment(
                student,
                course,
                trimToNull(request.grade()),
                targetStatus
        );
        Enrollment saved = enrollmentRepository.save(enrollment);
        return EnrollmentDto.from(saved);
    }

    @Transactional
    public EnrollmentDto update(Long id, EnrollmentUpdateRequest request) {
        Enrollment enrollment = enrollmentRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found with id: " + id));

        if (request.status() != null) {
            if (enrollment.getStatus() == EnrollmentStatus.DROPPED && request.status() != EnrollmentStatus.DROPPED) {
                Course course = enrollment.getCourse();
                long currentEnrolled = enrollmentRepository.countByCourseIdAndStatusNot(course.getId(), EnrollmentStatus.DROPPED);
                if (currentEnrolled >= course.getMaxCapacity()) {
                    throw new BadRequestException("Course '" + course.getCourseCode() + "' has reached its maximum capacity of " + course.getMaxCapacity());
                }
            }
            enrollment.setStatus(request.status());
        }

        if (request.grade() != null) {
            enrollment.setGrade(trimToNull(request.grade()));
        }

        Enrollment saved = enrollmentRepository.saveAndFlush(enrollment);
        return EnrollmentDto.from(saved);
    }

    @Transactional
    public void delete(Long id) {
        Enrollment enrollment = enrollmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found with id: " + id));
        enrollmentRepository.delete(enrollment);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
