package com.gamage.sms.service;

import com.gamage.sms.entity.Course;
import com.gamage.sms.entity.Role;
import com.gamage.sms.entity.Student;
import com.gamage.sms.entity.StudentStatus;
import com.gamage.sms.entity.User;
import com.gamage.sms.exception.UnauthorizedException;
import com.gamage.sms.repository.CourseRepository;
import com.gamage.sms.repository.StudentRepository;
import com.gamage.sms.repository.UserRepository;
import com.gamage.sms.security.CustomUserPrincipal;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class CurrentUserService {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;

    public CurrentUserService(
            UserRepository userRepository,
            StudentRepository studentRepository,
            CourseRepository courseRepository
    ) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
    }

    public User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            throw new UnauthorizedException("Authentication is required");
        }

        if (authentication.getPrincipal() instanceof CustomUserPrincipal principal) {
            User user = principal.getUser();
            if (user == null || !user.isActive()) {
                throw new UnauthorizedException("Authenticated user is no longer active");
            }
            return user;
        }

        return userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new UnauthorizedException("Authenticated user no longer exists"));
    }

    public boolean isCourseTaughtBy(Course course, User instructor) {
        if (course == null || instructor == null || instructor.getRole() != Role.INSTRUCTOR) {
            return false;
        }
        if (course.getInstructorUser() != null
                && course.getInstructorUser().getId() != null
                && course.getInstructorUser().getId().equals(instructor.getId())) {
            return true;
        }
        return course.getInstructorName() != null
                && instructor.getFullName() != null
                && course.getInstructorName().trim().equalsIgnoreCase(instructor.getFullName().trim());
    }

    public List<Long> getInstructorCourseIds(User instructor) {
        if (instructor == null || instructor.getRole() != Role.INSTRUCTOR) {
            return List.of();
        }
        String fullName = instructor.getFullName() != null ? instructor.getFullName().trim() : "";
        return courseRepository.findCourseIdsByInstructor(instructor.getId(), fullName);
    }

    @Transactional
    public Student resolveOrCreateStudentForUser(User user) {
        Optional<Student> byUserId = studentRepository.findByUserId(user.getId());
        if (byUserId.isPresent()) {
            return byUserId.get();
        }

        String normalizedEmail = user.getEmail().trim().toLowerCase(Locale.ROOT);
        Optional<Student> byEmail = studentRepository.findByEmailIgnoreCase(normalizedEmail);
        if (byEmail.isPresent()) {
            Student existing = byEmail.get();
            if (existing.getUser() == null) {
                existing.setUser(userRepository.getReferenceById(user.getId()));
                return studentRepository.saveAndFlush(existing);
            }
            if (existing.getUser().getId().equals(user.getId())) {
                return existing;
            }
        }

        String fullName = user.getFullName() != null ? user.getFullName().trim() : "";
        String firstName;
        String lastName;
        if (fullName.isEmpty()) {
            firstName = "Student";
            lastName = "User";
        } else {
            String[] parts = fullName.split("\\s+");
            firstName = truncate(parts[0], 80);
            if (parts.length > 1) {
                lastName = truncate(String.join(" ", Arrays.copyOfRange(parts, 1, parts.length)), 80);
            } else {
                lastName = "Student";
            }
        }

        Student student = new Student();
        student.setStudentCode(generateUniqueStudentCode());
        student.setFirstName(firstName);
        student.setLastName(lastName);
        student.setEmail(normalizedEmail);
        student.setEnrollmentDate(LocalDate.now());
        student.setStatus(StudentStatus.ACTIVE);
        student.setUser(userRepository.getReferenceById(user.getId()));
        return studentRepository.saveAndFlush(student);
    }

    private String generateUniqueStudentCode() {
        int year = LocalDate.now().getYear();
        long sequence = studentRepository.count() + 1;
        String candidate;
        do {
            candidate = String.format("STU-%d-%03d", year, sequence++);
        } while (studentRepository.existsByStudentCodeIgnoreCase(candidate));
        return candidate;
    }

    private String truncate(String value, int maxLen) {
        if (value == null) {
            return "";
        }
        return value.length() <= maxLen ? value : value.substring(0, maxLen);
    }
}
