package com.gamage.sms.config;

import com.gamage.sms.entity.*;
import com.gamage.sms.repository.CourseRepository;
import com.gamage.sms.repository.EnrollmentRepository;
import com.gamage.sms.repository.PaymentRepository;
import com.gamage.sms.repository.StudentRepository;
import com.gamage.sms.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final boolean seedEnabled;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final PaymentRepository paymentRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            @Value("${app.seed.enabled:true}") boolean seedEnabled,
            UserRepository userRepository,
            StudentRepository studentRepository,
            CourseRepository courseRepository,
            EnrollmentRepository enrollmentRepository,
            PaymentRepository paymentRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.seedEnabled = seedEnabled;
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.paymentRepository = paymentRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!seedEnabled) {
            return;
        }

        seedUsers();
        User instructorUser = userRepository.findByEmailIgnoreCase("instructor@sms.edu").orElse(null);
        User studentUser = userRepository.findByEmailIgnoreCase("student@sms.edu").orElse(null);

        List<Student> students = seedStudents(studentUser);
        List<Course> courses = seedCourses(instructorUser);
        seedEnrollmentsAndPayments(students, courses);
    }

    private void seedUsers() {
        if (userRepository.count() > 0) {
            return;
        }
        List<User> users = List.of(
                new User("System Administrator", "admin@sms.edu", passwordEncoder.encode("Admin@123"), Role.ADMIN, true),
                new User("Dr. Nimal Fernando", "instructor@sms.edu", passwordEncoder.encode("Instructor@123"), Role.INSTRUCTOR, true),
                new User("Amal Silva", "student@sms.edu", passwordEncoder.encode("Student@123"), Role.STUDENT, true)
        );
        userRepository.saveAll(users);
        log.info("Seeded {} demo users", users.size());
    }

    private List<Student> seedStudents(User demoStudentUser) {
        if (studentRepository.count() > 0) {
            List<Student> existing = studentRepository.findAll();
            if (demoStudentUser != null && studentRepository.findByUserId(demoStudentUser.getId()).isEmpty()) {
                existing.stream()
                        .filter(s -> "STU-2026-001".equalsIgnoreCase(s.getStudentCode()) && s.getUser() == null)
                        .findFirst()
                        .ifPresent(s -> {
                            s.setUser(demoStudentUser);
                            studentRepository.save(s);
                        });
            }
            return existing;
        }
        List<Student> students = List.of(
                buildStudent("STU-2026-001", "Amal", "Silva", "amal.silva@student.edu", "+94 77 123 4567",
                        LocalDate.of(2003, 5, 14), "42 Galle Road, Colombo 03", LocalDate.of(2026, 1, 15), StudentStatus.ACTIVE, new BigDecimal("3.78"), demoStudentUser),
                buildStudent("STU-2026-002", "Nethmi", "Perera", "nethmi.perera@student.edu", "+94 71 234 5678",
                        LocalDate.of(2004, 2, 22), "18 Kandy Road, Peradeniya", LocalDate.of(2026, 1, 16), StudentStatus.ACTIVE, new BigDecimal("3.92"), null),
                buildStudent("STU-2026-003", "Kavindu", "Jayasinghe", "kavindu.jayasinghe@student.edu", "+94 76 345 6789",
                        LocalDate.of(2002, 11, 9), "75 High Level Road, Nugegoda", LocalDate.of(2026, 1, 18), StudentStatus.ACTIVE, new BigDecimal("3.45"), null),
                buildStudent("STU-2026-004", "Aisha", "Rahman", "aisha.rahman@student.edu", "+94 77 456 7890",
                        LocalDate.of(2003, 8, 3), "120 Duplication Road, Colombo 04", LocalDate.of(2026, 2, 1), StudentStatus.ACTIVE, new BigDecimal("3.86"), null),
                buildStudent("STU-2026-005", "Tharindu", "Bandara", "tharindu.bandara@student.edu", "+94 70 567 8901",
                        LocalDate.of(2001, 4, 19), "9 Temple Street, Kandy", LocalDate.of(2025, 9, 10), StudentStatus.GRADUATED, new BigDecimal("3.64"), null),
                buildStudent("STU-2026-006", "Dilini", "Wickramasinghe", "dilini.w@student.edu", "+94 77 678 9012",
                        LocalDate.of(2004, 7, 27), "54 Beach Road, Matara", LocalDate.of(2026, 2, 10), StudentStatus.ACTIVE, new BigDecimal("3.51"), null),
                buildStudent("STU-2026-007", "Shehan", "De Mel", "shehan.demel@student.edu", "+94 75 789 0123",
                        LocalDate.of(2002, 12, 5), "31 Negombo Road, Wattala", LocalDate.of(2026, 2, 14), StudentStatus.INACTIVE, new BigDecimal("2.95"), null),
                buildStudent("STU-2026-008", "Hasini", "Gunawardena", "hasini.g@student.edu", "+94 71 890 1234",
                        LocalDate.of(2003, 3, 30), "88 Main Street, Galle", LocalDate.of(2026, 3, 1), StudentStatus.ACTIVE, new BigDecimal("3.71"), null)
        );
        List<Student> saved = studentRepository.saveAll(students);
        log.info("Seeded {} sample students", saved.size());
        return saved;
    }

    private List<Course> seedCourses(User demoInstructorUser) {
        if (courseRepository.count() > 0) {
            List<Course> existing = courseRepository.findAll();
            boolean shouldBackfillFees = paymentRepository.count() == 0;
            Map<String, BigDecimal> demoFees = Map.of(
                    "CS101", new BigDecimal("250.00"),
                    "CS204", new BigDecimal("320.00"),
                    "SE301", new BigDecimal("350.00"),
                    "DS210", new BigDecimal("280.00"),
                    "AI405", new BigDecimal("400.00"),
                    "BM102", new BigDecimal("200.00")
            );
            for (Course c : existing) {
                boolean changed = false;
                if (demoInstructorUser != null
                        && ("CS101".equalsIgnoreCase(c.getCourseCode()) || "SE301".equalsIgnoreCase(c.getCourseCode()))
                        && c.getInstructorUser() == null) {
                    c.setInstructorUser(demoInstructorUser);
                    changed = true;
                }
                if (shouldBackfillFees && demoFees.containsKey(c.getCourseCode())) {
                    BigDecimal targetFee = demoFees.get(c.getCourseCode());
                    if (c.getFee() == null || c.getFee().compareTo(Course.DEFAULT_FEE) == 0) {
                        c.setFee(targetFee);
                        changed = true;
                    }
                }
                if (changed) {
                    courseRepository.save(c);
                }
            }
            return existing;
        }
        List<Course> courses = List.of(
                buildCourse("CS101", "Introduction to Computer Science",
                        "Foundational programming concepts, problem solving, and algorithmic thinking using modern languages.",
                        3, "Computer Science", "Dr. Nimal Fernando", demoInstructorUser, "Fall 2026", 40, new BigDecimal("250.00"), CourseStatus.OPEN),
                buildCourse("CS204", "Data Structures and Algorithms",
                        "Trees, graphs, hash tables, dynamic programming, and asymptotic complexity analysis.",
                        4, "Computer Science", "Prof. Sanduni Rajapaksha", null, "Fall 2026", 35, new BigDecimal("320.00"), CourseStatus.OPEN),
                buildCourse("SE301", "Enterprise Web Engineering",
                        "Full-stack engineering with Spring Boot, RESTful APIs, relational databases, and React/Next.js.",
                        4, "Software Engineering", "Dr. Nimal Fernando", demoInstructorUser, "Fall 2026", 30, new BigDecimal("350.00"), CourseStatus.OPEN),
                buildCourse("DS210", "Database Systems and SQL",
                        "Relational modeling, normalization, transactions, indexing, and PostgreSQL performance tuning.",
                        3, "Data Science", "Dr. Ruwan Senanayake", null, "Fall 2026", 35, new BigDecimal("280.00"), CourseStatus.OPEN),
                buildCourse("AI405", "Applied Machine Learning",
                        "Supervised and unsupervised learning, model evaluation, neural networks, and MLOps basics.",
                        4, "Artificial Intelligence", "Prof. Chamari Silva", null, "Fall 2026", 25, new BigDecimal("400.00"), CourseStatus.OPEN),
                buildCourse("BM102", "Principles of Management",
                        "Organizational strategy, leadership principles, operations planning, and business ethics.",
                        3, "Business Management", "Dr. Ajith Kumara", null, "Spring 2026", 50, new BigDecimal("200.00"), CourseStatus.CLOSED)
        );
        List<Course> saved = courseRepository.saveAll(courses);
        log.info("Seeded {} sample courses", saved.size());
        return saved;
    }

    private void seedEnrollmentsAndPayments(List<Student> students, List<Course> courses) {
        if (students.isEmpty() || courses.isEmpty()) {
            return;
        }
        if (enrollmentRepository.count() > 0) {
            if (paymentRepository.count() == 0) {
                backfillSeedPayments();
            }
            return;
        }
        Map<String, Student> studentByCode = students.stream()
                .collect(Collectors.toMap(Student::getStudentCode, Function.identity(), (a, b) -> a));
        Map<String, Course> courseByCode = courses.stream()
                .collect(Collectors.toMap(Course::getCourseCode, Function.identity(), (a, b) -> a));

        List<Object[]> specs = List.of(
                new Object[]{"STU-2026-001", "CS101", "A",  EnrollmentStatus.ENROLLED,  PaymentMethod.CARD,          "4242", "Amal Silva",            "PAY-2026-SEED0001"},
                new Object[]{"STU-2026-001", "SE301", "A-", EnrollmentStatus.ENROLLED,  PaymentMethod.CARD,          "4242", "Amal Silva",            "PAY-2026-SEED0002"},
                new Object[]{"STU-2026-002", "CS101", "A",  EnrollmentStatus.ENROLLED,  PaymentMethod.CARD,          "1111", "Nethmi Perera",         "PAY-2026-SEED0003"},
                new Object[]{"STU-2026-002", "CS204", "A",  EnrollmentStatus.ENROLLED,  PaymentMethod.ONLINE_WALLET, null,   null,                    "PAY-2026-SEED0004"},
                new Object[]{"STU-2026-002", "AI405", "IP", EnrollmentStatus.ENROLLED,  PaymentMethod.CARD,          "1111", "Nethmi Perera",         "PAY-2026-SEED0005"},
                new Object[]{"STU-2026-003", "CS204", "B+", EnrollmentStatus.ENROLLED,  PaymentMethod.BANK_TRANSFER, null,   null,                    "PAY-2026-SEED0006"},
                new Object[]{"STU-2026-003", "DS210", "B",  EnrollmentStatus.ENROLLED,  PaymentMethod.CARD,          "8888", "Kavindu Jayasinghe",    "PAY-2026-SEED0007"},
                new Object[]{"STU-2026-004", "SE301", "A",  EnrollmentStatus.ENROLLED,  PaymentMethod.CARD,          "5555", "Aisha Rahman",          "PAY-2026-SEED0008"},
                new Object[]{"STU-2026-004", "DS210", "A-", EnrollmentStatus.ENROLLED,  PaymentMethod.ONLINE_WALLET, null,   null,                    "PAY-2026-SEED0009"},
                new Object[]{"STU-2026-005", "BM102", "A-", EnrollmentStatus.COMPLETED, PaymentMethod.BANK_TRANSFER, null,   null,                    "PAY-2026-SEED0010"},
                new Object[]{"STU-2026-006", "CS101", "B+", EnrollmentStatus.ENROLLED,  PaymentMethod.CARD,          "3333", "Dilini Wickramasinghe", "PAY-2026-SEED0011"},
                new Object[]{"STU-2026-008", "AI405", "IP", EnrollmentStatus.ENROLLED,  PaymentMethod.CARD,          "9999", "Hasini Gunawardena",    "PAY-2026-SEED0012"}
        );

        List<Enrollment> enrollments = new ArrayList<>();
        int paymentsCreated = 0;
        for (Object[] spec : specs) {
            Student student = studentByCode.get((String) spec[0]);
            Course course = courseByCode.get((String) spec[1]);
            if (student == null || course == null) {
                continue;
            }
            Payment payment = new Payment();
            payment.setStudent(student);
            payment.setCourse(course);
            payment.setAmount(course.getFee() != null ? course.getFee() : Course.DEFAULT_FEE);
            payment.setCurrency("USD");
            payment.setPaymentMethod((PaymentMethod) spec[4]);
            payment.setCardLast4((String) spec[5]);
            payment.setCardHolderName((String) spec[6]);
            payment.setTransactionReference((String) spec[7]);
            payment.setStatus(PaymentStatus.PAID);
            Payment savedPayment = paymentRepository.save(payment);
            paymentsCreated++;

            enrollments.add(new Enrollment(
                    student,
                    course,
                    (String) spec[2],
                    (EnrollmentStatus) spec[3],
                    savedPayment,
                    EnrollmentPaymentStatus.PAID
            ));
        }
        if (!enrollments.isEmpty()) {
            enrollmentRepository.saveAll(enrollments);
            log.info("Seeded {} sample payments and {} sample enrollments", paymentsCreated, enrollments.size());
        }
    }

    private void backfillSeedPayments() {
        List<Enrollment> existingEnrollments = enrollmentRepository.findAllWithDetails();
        int counter = 1;
        int backfilled = 0;
        for (Enrollment enrollment : existingEnrollments) {
            if (enrollment.getPayment() != null) {
                continue;
            }
            Student student = enrollment.getStudent();
            Course course = enrollment.getCourse();
            String ref = String.format("PAY-2026-MIG%04d", counter++);
            Payment payment = new Payment();
            payment.setStudent(student);
            payment.setCourse(course);
            payment.setAmount(course.getFee() != null ? course.getFee() : Course.DEFAULT_FEE);
            payment.setCurrency("USD");
            payment.setPaymentMethod(PaymentMethod.CARD);
            payment.setCardLast4("4242");
            payment.setCardHolderName(student.getFirstName() + " " + student.getLastName());
            payment.setTransactionReference(ref);
            payment.setStatus(PaymentStatus.PAID);
            Payment savedPayment = paymentRepository.save(payment);

            enrollment.setPayment(savedPayment);
            enrollment.setPaymentStatus(EnrollmentPaymentStatus.PAID);
            enrollmentRepository.save(enrollment);
            backfilled++;
        }
        if (backfilled > 0) {
            log.info("Backfilled {} payments for existing enrollments", backfilled);
        }
    }

    private Student buildStudent(
            String code,
            String firstName,
            String lastName,
            String email,
            String phone,
            LocalDate dob,
            String address,
            LocalDate enrollmentDate,
            StudentStatus status,
            BigDecimal gpa,
            User user
    ) {
        Student s = new Student();
        s.setStudentCode(code);
        s.setFirstName(firstName);
        s.setLastName(lastName);
        s.setEmail(email);
        s.setPhone(phone);
        s.setDateOfBirth(dob);
        s.setAddress(address);
        s.setEnrollmentDate(enrollmentDate);
        s.setStatus(status);
        s.setGpa(gpa);
        s.setUser(user);
        return s;
    }

    private Course buildCourse(
            String code,
            String title,
            String description,
            int credits,
            String department,
            String instructorName,
            User instructorUser,
            String semester,
            int maxCapacity,
            BigDecimal fee,
            CourseStatus status
    ) {
        Course c = new Course();
        c.setCourseCode(code);
        c.setTitle(title);
        c.setDescription(description);
        c.setCredits(credits);
        c.setDepartment(department);
        c.setInstructorName(instructorName);
        c.setInstructorUser(instructorUser);
        c.setSemester(semester);
        c.setMaxCapacity(maxCapacity);
        c.setFee(fee);
        c.setStatus(status);
        return c;
    }
}
