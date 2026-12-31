package com.gamage.sms;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gamage.sms.config.DataSeeder;
import com.gamage.sms.dto.LoginRequest;
import com.gamage.sms.repository.CourseRepository;
import com.gamage.sms.repository.EnrollmentRepository;
import com.gamage.sms.repository.StudentRepository;
import com.gamage.sms.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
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
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setUp() {
        enrollmentRepository.deleteAll();
        studentRepository.deleteAll();
        courseRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    @DisplayName("DataSeeder idempotently seeds 3 demo users, 8 students, 6 courses, and 12 enrollments")
    void dataSeederIsIdempotentAndDemoAccountsCanLogin() throws Exception {
        DataSeeder seeder = new DataSeeder(
                true, userRepository, studentRepository, courseRepository, enrollmentRepository, passwordEncoder
        );

        seeder.run();
        assertThat(userRepository.count()).isEqualTo(3);
        assertThat(studentRepository.count()).isEqualTo(8);
        assertThat(courseRepository.count()).isEqualTo(6);
        assertThat(enrollmentRepository.count()).isEqualTo(12);

        // Running a second time must not duplicate records
        seeder.run();
        assertThat(userRepository.count()).isEqualTo(3);
        assertThat(studentRepository.count()).isEqualTo(8);
        assertThat(courseRepository.count()).isEqualTo(6);
        assertThat(enrollmentRepository.count()).isEqualTo(12);

        // Verify all 3 demo credentials authenticate cleanly
        for (String[] creds : new String[][]{
                {"admin@sms.edu", "Admin@123", "ADMIN"},
                {"instructor@sms.edu", "Instructor@123", "INSTRUCTOR"},
                {"student@sms.edu", "Student@123", "STUDENT"}
        }) {
            LoginRequest req = new LoginRequest(creds[0], creds[1]);
            mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(req)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.user.email").value(creds[0]))
                    .andExpect(jsonPath("$.user.role").value(creds[2]));
        }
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
}
