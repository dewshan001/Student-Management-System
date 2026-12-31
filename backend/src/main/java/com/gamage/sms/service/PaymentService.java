package com.gamage.sms.service;

import com.gamage.sms.dto.EnrollmentDto;
import com.gamage.sms.dto.PayAndEnrollRequest;
import com.gamage.sms.dto.PayAndEnrollResponse;
import com.gamage.sms.dto.PaymentDto;
import com.gamage.sms.entity.Course;
import com.gamage.sms.entity.CourseStatus;
import com.gamage.sms.entity.Enrollment;
import com.gamage.sms.entity.EnrollmentPaymentStatus;
import com.gamage.sms.entity.EnrollmentStatus;
import com.gamage.sms.entity.Payment;
import com.gamage.sms.entity.PaymentMethod;
import com.gamage.sms.entity.PaymentStatus;
import com.gamage.sms.entity.Role;
import com.gamage.sms.entity.Student;
import com.gamage.sms.entity.User;
import com.gamage.sms.exception.BadRequestException;
import com.gamage.sms.exception.ConflictException;
import com.gamage.sms.exception.ResourceNotFoundException;
import com.gamage.sms.repository.CourseRepository;
import com.gamage.sms.repository.EnrollmentRepository;
import com.gamage.sms.repository.PaymentRepository;
import com.gamage.sms.repository.StudentRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final CurrentUserService currentUserService;

    public PaymentService(
            PaymentRepository paymentRepository,
            EnrollmentRepository enrollmentRepository,
            StudentRepository studentRepository,
            CourseRepository courseRepository,
            CurrentUserService currentUserService
    ) {
        this.paymentRepository = paymentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public PayAndEnrollResponse payAndEnroll(PayAndEnrollRequest request) {
        User currentUser = currentUserService.getCurrentUser();
        Student student;

        if (currentUser.getRole() == Role.STUDENT) {
            Student self = currentUserService.resolveOrCreateStudentForUser(currentUser);
            if (request.studentId() != null && !request.studentId().equals(self.getId())) {
                throw new AccessDeniedException("Students can only pay and enroll for themselves");
            }
            student = self;
        } else if (currentUser.getRole() == Role.ADMIN) {
            if (request.studentId() == null) {
                throw new BadRequestException("Student ID is required when an administrator processes a payment");
            }
            student = studentRepository.findById(request.studentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + request.studentId()));
        } else {
            throw new AccessDeniedException("Only students and administrators can process course payments");
        }

        Course course = courseRepository.findById(request.courseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.courseId()));

        if (course.getStatus() != CourseStatus.OPEN) {
            throw new BadRequestException("Course '" + course.getCourseCode() + "' is not open for enrollment (status: " + course.getStatus() + ")");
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

        if (currentEnrolled >= course.getMaxCapacity()) {
            throw new BadRequestException("Course '" + course.getCourseCode() + "' has reached its maximum capacity of " + course.getMaxCapacity());
        }

        String cardHolderName = trimToNull(request.cardHolderName());
        String cardLast4 = null;

        if (request.paymentMethod() == PaymentMethod.CARD) {
            if (cardHolderName == null) {
                throw new BadRequestException("Card holder name is required for card payments");
            }
            if (request.cardNumber() == null || request.cardNumber().isBlank()) {
                throw new BadRequestException("Card number is required for card payments");
            }
            String normalizedDigits = request.cardNumber().replaceAll("[\\s-]+", "");
            if (!normalizedDigits.matches("\\d{12,19}")) {
                throw new BadRequestException("Card number must contain between 12 and 19 digits");
            }
            cardLast4 = normalizedDigits.substring(normalizedDigits.length() - 4);
        }

        BigDecimal authoritativeAmount = (course.getFee() != null ? course.getFee() : Course.DEFAULT_FEE)
                .setScale(2, RoundingMode.HALF_UP);

        Payment payment = new Payment();
        payment.setStudent(student);
        payment.setCourse(course);
        payment.setAmount(authoritativeAmount);
        payment.setCurrency("USD");
        payment.setPaymentMethod(request.paymentMethod());
        payment.setCardLast4(cardLast4);
        payment.setCardHolderName(cardHolderName);
        payment.setTransactionReference(generateUniqueTransactionReference());
        payment.setStatus(PaymentStatus.PAID);

        Payment savedPayment = paymentRepository.saveAndFlush(payment);

        Enrollment enrollment = new Enrollment(
                student,
                course,
                null,
                EnrollmentStatus.ENROLLED,
                savedPayment,
                EnrollmentPaymentStatus.PAID
        );
        Enrollment savedEnrollment = enrollmentRepository.saveAndFlush(enrollment);

        return new PayAndEnrollResponse(
                PaymentDto.from(savedPayment),
                EnrollmentDto.from(savedEnrollment)
        );
    }

    @Transactional
    public List<PaymentDto> findAll(Long studentId, Long courseId) {
        User currentUser = currentUserService.getCurrentUser();
        List<Payment> payments;

        if (currentUser.getRole() == Role.ADMIN) {
            if (studentId != null && courseId != null) {
                payments = paymentRepository.findByStudentIdAndCourseIdWithDetails(studentId, courseId);
            } else if (studentId != null) {
                payments = paymentRepository.findByStudentIdWithDetails(studentId);
            } else if (courseId != null) {
                payments = paymentRepository.findByCourseIdWithDetails(courseId);
            } else {
                payments = paymentRepository.findAllWithDetails();
            }
        } else if (currentUser.getRole() == Role.INSTRUCTOR) {
            String fullName = currentUser.getFullName() != null ? currentUser.getFullName().trim() : "";
            if (studentId != null && courseId != null) {
                payments = paymentRepository.findByInstructorAndStudentIdAndCourseIdWithDetails(
                        currentUser.getId(), fullName, studentId, courseId
                );
            } else if (studentId != null) {
                payments = paymentRepository.findByInstructorAndStudentIdWithDetails(
                        currentUser.getId(), fullName, studentId
                );
            } else if (courseId != null) {
                payments = paymentRepository.findByInstructorAndCourseIdWithDetails(
                        currentUser.getId(), fullName, courseId
                );
            } else {
                payments = paymentRepository.findByInstructorWithDetails(
                        currentUser.getId(), fullName
                );
            }
        } else {
            Student self = currentUserService.resolveOrCreateStudentForUser(currentUser);
            if (studentId != null && !studentId.equals(self.getId())) {
                return List.of();
            }
            payments = courseId != null
                    ? paymentRepository.findByStudentIdAndCourseIdWithDetails(self.getId(), courseId)
                    : paymentRepository.findByStudentIdWithDetails(self.getId());
        }

        return payments.stream().map(PaymentDto::from).toList();
    }

    private String generateUniqueTransactionReference() {
        int year = LocalDate.now().getYear();
        String ref;
        do {
            String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase(Locale.ROOT);
            ref = "PAY-" + year + "-" + suffix;
        } while (paymentRepository.existsByTransactionReference(ref));
        return ref;
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
