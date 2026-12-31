package com.gamage.sms;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gamage.sms.config.DataSeeder;
import com.gamage.sms.dto.LoginRequest;
import com.gamage.sms.repository.CourseRepository;
import com.gamage.sms.repository.EnrollmentRepository;
import com.gamage.sms.repository.PaymentRepository;
import com.gamage.sms.repository.StudentRepository;
import com.gamage.sms.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DataSeederAndOpenApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setUp() {
        enrollmentRepository.deleteAll();
        paymentRepository.deleteAll();
        studentRepository.deleteAll();
        courseRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    @DisplayName("DataSeeder idempotently seeds 3 users, 8 students, 6 courses, 12 payments, and 12 linked enrollments")
    void dataSeederIsIdempotentAndDemoAccountsWorkEndToEnd() throws Exception {
        DataSeeder seeder = new DataSeeder(
                true, userRepository, studentRepository, courseRepository, enrollmentRepository, paymentRepository, passwordEncoder
        );

        seeder.run();
        assertThat(userRepository.count()).isEqualTo(3);
        assertThat(studentRepository.count()).isEqualTo(8);
        assertThat(courseRepository.count()).isEqualTo(6);
        assertThat(paymentRepository.count()).isEqualTo(12);
        assertThat(enrollmentRepository.count()).isEqualTo(12);

        // Running a second time must not duplicate records
        seeder.run();
        assertThat(userRepository.count()).isEqualTo(3);
        assertThat(studentRepository.count()).isEqualTo(8);
        assertThat(courseRepository.count()).isEqualTo(6);
        assertThat(paymentRepository.count()).isEqualTo(12);
        assertThat(enrollmentRepository.count()).isEqualTo(12);

        // Login as Student -> student dashboard shows Amal Silva's 2 paid courses ($600) and 3 open courses available
        String studentToken = loginAndGetToken("student@sms.edu", "Student@123", "STUDENT");
        mockMvc.perform(get("/api/dashboard/student")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.student.studentCode").value("STU-2026-001"))
                .andExpect(jsonPath("$.enrolledCoursesCount").value(2))
                .andExpect(jsonPath("$.completedCoursesCount").value(0))
                .andExpect(jsonPath("$.totalCredits").value(7))
                .andExpect(jsonPath("$.totalPaid").value(600.00))
                .andExpect(jsonPath("$.paymentsCount").value(2))
                .andExpect(jsonPath("$.enrollments", hasSize(2)))
                .andExpect(jsonPath("$.availableCourses", hasSize(3)))
                .andExpect(jsonPath("$.recentPayments", hasSize(2)));

        // Login as Instructor -> stats scoped strictly to CS101 & SE301 (4 students, 5 enrollments, $1450 revenue)
        String instructorToken = loginAndGetToken("instructor@sms.edu", "Instructor@123", "INSTRUCTOR");
        mockMvc.perform(get("/api/dashboard/stats")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.scope").value("INSTRUCTOR"))
                .andExpect(jsonPath("$.totalCourses").value(2))
                .andExpect(jsonPath("$.totalStudents").value(4))
                .andExpect(jsonPath("$.totalEnrollments").value(5))
                .andExpect(jsonPath("$.totalPayments").value(5))
                .andExpect(jsonPath("$.totalRevenue").value(1450.00));

        // Login as Admin -> stats cover all 8 students, 6 courses, 12 enrollments, 12 payments ($3650 revenue)
        String adminToken = loginAndGetToken("admin@sms.edu", "Admin@123", "ADMIN");
        mockMvc.perform(get("/api/dashboard/stats")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.scope").value("ADMIN"))
                .andExpect(jsonPath("$.totalStudents").value(8))
                .andExpect(jsonPath("$.totalCourses").value(6))
                .andExpect(jsonPath("$.totalEnrollments").value(12))
                .andExpect(jsonPath("$.totalPayments").value(12))
                .andExpect(jsonPath("$.totalRevenue").value(3650.00));
    }

    @Test
    @DisplayName("OpenAPI specification endpoint /v3/api-docs is publicly accessible")
    void openApiDocsPubliclyAccessible() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.info.title").value("Student Management System API"));
    }

    @Test
    @DisplayName("SQL seed BCrypt hashes match documented demo passwords")
    void sqlSeedBcryptHashesMatchDemoPasswords() {
        assertThat(passwordEncoder.matches("Admin@123",
                "$2a$10$pzSXL2kVBJq9u.JSCnzWN.vqoX2OiZEI8yAjG6e4XnHZLeUM8vAcq")).isTrue();
        assertThat(passwordEncoder.matches("Instructor@123",
                "$2a$10$uRzlRTXlis.GtJP9WnvzVevbAesN1i04c7cR5ad8yUsvRU0Qe65mi")).isTrue();
        assertThat(passwordEncoder.matches("Student@123",
                "$2a$10$IaT.IpO3XNO/EUBgtnZ5/.EQ73tP85pebjEnO1qML4.lyNYDTyATe")).isTrue();
    }

    private String loginAndGetToken(String email, String password, String expectedRole) throws Exception {
        LoginRequest req = new LoginRequest(email, password);
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value(email))
                .andExpect(jsonPath("$.user.role").value(expectedRole))
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }
}
