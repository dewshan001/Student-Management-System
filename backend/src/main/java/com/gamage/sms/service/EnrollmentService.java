package com.gamage.sms.service;

import com.gamage.sms.dto.EnrollmentCreateRequest;
import com.gamage.sms.dto.EnrollmentDto;
import com.gamage.sms.dto.EnrollmentUpdateRequest;
import com.gamage.sms.entity.Course;
import com.gamage.sms.entity.CourseStatus;
import com.gamage.sms.entity.Enrollment;
import com.gamage.sms.entity.EnrollmentStatus;
import com.gamage.sms.entity.Role;
import com.gamage.sms.entity.Student;
import com.gamage.sms.entity.User;
import com.gamage.sms.exception.BadRequestException;
import com.gamage.sms.exception.ConflictException;
import com.gamage.sms.exception.ResourceNotFoundException;
import com.gamage.sms.repository.CourseRepository;
import com.gamage.sms.repository.EnrollmentRepository;
import com.gamage.sms.repository.StudentRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class EnrollmentService {

    private final EnrollmentRepository enrollmentRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final CurrentUserService currentUserService;

    public EnrollmentService(
            EnrollmentRepository enrollmentRepository,
            StudentRepository studentRepository,
            CourseRepository courseRepository,
            CurrentUserService currentUserService
    ) {
        this.enrollmentRepository = enrollmentRepository;
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public List<EnrollmentDto> findAll(Long studentId, Long courseId) {
        User currentUser = currentUserService.getCurrentUser();
        List<Enrollment> enrollments;

        if (currentUser.getRole() == Role.ADMIN) {
            if (studentId != null && courseId != null) {
                enrollments = enrollmentRepository.findByStudentIdAndCourseIdWithDetails(studentId, courseId);
            } else if (studentId != null) {
                enrollments = enrollmentRepository.findByStudentIdWithDetails(studentId);
            } else if (courseId != null) {
                enrollments = enrollmentRepository.findByCourseIdWithDetails(courseId);
            } else {
                enrollments = enrollmentRepository.findAllWithDetails();
            }
        } else if (currentUser.getRole() == Role.INSTRUCTOR) {
            String fullName = currentUser.getFullName() != null ? currentUser.getFullName().trim() : "";
            if (studentId != null && courseId != null) {
                enrollments = enrollmentRepository.findByInstructorAndStudentIdAndCourseIdWithDetails(
                        currentUser.getId(), fullName, studentId, courseId
                );
            } else if (studentId != null) {
                enrollments = enrollmentRepository.findByInstructorAndStudentIdWithDetails(
                        currentUser.getId(), fullName, studentId
                );
            } else if (courseId != null) {
                enrollments = enrollmentRepository.findByInstructorAndCourseIdWithDetails(
                        currentUser.getId(), fullName, courseId
                );
            } else {
                enrollments = enrollmentRepository.findByInstructorWithDetails(
                        currentUser.getId(), fullName
                );
            }
        } else {
            Student self = currentUserService.resolveOrCreateStudentForUser(currentUser);
            if (studentId != null && !studentId.equals(self.getId())) {
                return List.of();
            }
            enrollments = courseId != null
                    ? enrollmentRepository.findByStudentIdAndCourseIdWithDetails(self.getId(), courseId)
                    : enrollmentRepository.findByStudentIdWithDetails(self.getId());
        }

        return enrollments.stream().map(EnrollmentDto::from).toList();
    }

    @Transactional
    public EnrollmentDto selfEnroll(Long courseId) {
        User currentUser = currentUserService.getCurrentUser();
        if (currentUser.getRole() != Role.STUDENT) {
            throw new AccessDeniedException("Only students can self-enroll in courses");
        }

        Student student = currentUserService.resolveOrCreateStudentForUser(currentUser);
        Course course = courseRepository.findByIdWithInstructor(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + courseId));

        List<Object[]> occupancyRows = enrollmentRepository.checkEnrollmentAndCourseOccupancy(
                student.getId(), course.getId(), EnrollmentStatus.DROPPED
        );
        Object[] occupancy = occupancyRows.get(0);
        boolean alreadyEnrolled = ((Number) occupancy[0]).longValue() > 0L;
        long currentEnrolled = ((Number) occupancy[1]).longValue();

        if (alreadyEnrolled) {
            throw new ConflictException("Student '" + student.getStudentCode() + "' is already enrolled in course '" + course.getCourseCode() + "'");
        }

        if (course.getStatus() != CourseStatus.OPEN) {
            throw new BadRequestException("Course '" + course.getCourseCode() + "' is not open for enrollment (status: " + course.getStatus() + ")");
        }

        if (currentEnrolled >= course.getMaxCapacity()) {
            throw new BadRequestException("Course '" + course.getCourseCode() + "' has reached its maximum capacity of " + course.getMaxCapacity());
        }

        Enrollment enrollment = new Enrollment(student, course, null, EnrollmentStatus.ENROLLED);
        Enrollment saved = enrollmentRepository.saveAndFlush(enrollment);
        return EnrollmentDto.from(saved);
    }

    @Transactional
    public EnrollmentDto create(EnrollmentCreateRequest request) {
        User currentUser = currentUserService.getCurrentUser();
        if (currentUser.getRole() == Role.STUDENT) {
            throw new AccessDeniedException("Students must self-enroll via /api/enrollments/self-enroll");
        }

        Student student = studentRepository.findById(request.studentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + request.studentId()));
        Course course = courseRepository.findByIdWithInstructor(request.courseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.courseId()));

        if (currentUser.getRole() == Role.INSTRUCTOR && !currentUserService.isCourseTaughtBy(course, currentUser)) {
            throw new AccessDeniedException("Instructors can only enroll students into their own courses");
        }

        List<Object[]> occupancyRows = enrollmentRepository.checkEnrollmentAndCourseOccupancy(
                student.getId(), course.getId(), EnrollmentStatus.DROPPED
        );
        Object[] occupancy = occupancyRows.get(0);
        boolean alreadyEnrolled = ((Number) occupancy[0]).longValue() > 0L;
        long currentEnrolled = ((Number) occupancy[1]).longValue();

        if (alreadyEnrolled) {
            throw new ConflictException("Student '" + student.getStudentCode() + "' is already enrolled in course '" + course.getCourseCode() + "'");
        }

        if (course.getStatus() != CourseStatus.OPEN) {
            throw new BadRequestException("Course '" + course.getCourseCode() + "' is not open for enrollment (status: " + course.getStatus() + ")");
        }

        EnrollmentStatus targetStatus = request.status() != null ? request.status() : EnrollmentStatus.ENROLLED;
        if (targetStatus != EnrollmentStatus.DROPPED && currentEnrolled >= course.getMaxCapacity()) {
            throw new BadRequestException("Course '" + course.getCourseCode() + "' has reached its maximum capacity of " + course.getMaxCapacity());
        }

        Enrollment enrollment = new Enrollment(student, course, trimToNull(request.grade()), targetStatus);
        Enrollment saved = enrollmentRepository.saveAndFlush(enrollment);
        return EnrollmentDto.from(saved);
    }

    @Transactional
    public EnrollmentDto update(Long id, EnrollmentUpdateRequest request) {
        User currentUser = currentUserService.getCurrentUser();
        Enrollment enrollment = enrollmentRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found with id: " + id));

        if (currentUser.getRole() == Role.INSTRUCTOR
                && !currentUserService.isCourseTaughtBy(enrollment.getCourse(), currentUser)) {
            throw new AccessDeniedException("Instructors can only update enrollments in their own courses");
        }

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
        User currentUser = currentUserService.getCurrentUser();
        Enrollment enrollment = enrollmentRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found with id: " + id));

        if (currentUser.getRole() == Role.INSTRUCTOR
                && !currentUserService.isCourseTaughtBy(enrollment.getCourse(), currentUser)) {
            throw new AccessDeniedException("Instructors can only remove enrollments from their own courses");
        }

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
