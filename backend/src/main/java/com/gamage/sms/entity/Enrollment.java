package com.gamage.sms.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
    name = "enrollments",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_enrollments_student_course",
        columnNames = {"student_id", "course_id"}
    )
)
public class Enrollment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @Column(name = "enrolled_at", nullable = false, updatable = false)
    private Instant enrolledAt;

    @Column(name = "grade", length = 5)
    private String grade;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private EnrollmentStatus status = EnrollmentStatus.ENROLLED;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "payment_id")
    private Payment payment;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false, length = 20, columnDefinition = "varchar(20) default 'PAID'")
    private EnrollmentPaymentStatus paymentStatus = EnrollmentPaymentStatus.PAID;

    public Enrollment() {
    }

    public Enrollment(Student student, Course course, String grade, EnrollmentStatus status) {
        this(student, course, grade, status, null, EnrollmentPaymentStatus.PAID);
    }

    public Enrollment(
            Student student,
            Course course,
            String grade,
            EnrollmentStatus status,
            Payment payment,
            EnrollmentPaymentStatus paymentStatus
    ) {
        this.student = student;
        this.course = course;
        this.grade = grade;
        this.status = status != null ? status : EnrollmentStatus.ENROLLED;
        this.payment = payment;
        this.paymentStatus = paymentStatus != null ? paymentStatus : EnrollmentPaymentStatus.PAID;
    }

    @PrePersist
    protected void onCreate() {
        if (this.enrolledAt == null) {
            this.enrolledAt = Instant.now();
        }
        if (this.status == null) {
            this.status = EnrollmentStatus.ENROLLED;
        }
        if (this.paymentStatus == null) {
            this.paymentStatus = EnrollmentPaymentStatus.PAID;
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Student getStudent() {
        return student;
    }

    public void setStudent(Student student) {
        this.student = student;
    }

    public Course getCourse() {
        return course;
    }

    public void setCourse(Course course) {
        this.course = course;
    }

    public Instant getEnrolledAt() {
        return enrolledAt;
    }

    public void setEnrolledAt(Instant enrolledAt) {
        this.enrolledAt = enrolledAt;
    }

    public String getGrade() {
        return grade;
    }

    public void setGrade(String grade) {
        this.grade = grade;
    }

    public EnrollmentStatus getStatus() {
        return status;
    }

    public void setStatus(EnrollmentStatus status) {
        this.status = status;
    }

    public Payment getPayment() {
        return payment;
    }

    public void setPayment(Payment payment) {
        this.payment = payment;
    }

    public EnrollmentPaymentStatus getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(EnrollmentPaymentStatus paymentStatus) {
        this.paymentStatus = paymentStatus;
    }
}
