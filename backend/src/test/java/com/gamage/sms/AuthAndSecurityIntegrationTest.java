package com.gamage.sms;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gamage.sms.dto.LoginRequest;
import com.gamage.sms.dto.RegisterRequest;
import com.gamage.sms.entity.Role;
import com.gamage.sms.repository.CourseRepository;
import com.gamage.sms.repository.EnrollmentRepository;
import com.gamage.sms.repository.StudentRepository;
import com.gamage.sms.repository.UserRepository;
import com.gamage.sms.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthAndSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void setUp() {
        enrollmentRepository.deleteAll();
        studentRepository.deleteAll();
        courseRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    @DisplayName("GET /api/health returns 200 UP publicly")
    void healthCheckIsPublic() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("student-management-backend"))
                .andExpect(jsonPath("$.timestamp").isNotEmpty());
    }

    @Test
    @DisplayName("Register, login, and /api/auth/me flow works with default STUDENT role and auto-creates Student profile")
    void registerLoginAndMeFlow() throws Exception {
        RegisterRequest registerRequest = new RegisterRequest("Jane Doe", "jane@university.edu", "Password123!", null);

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresInMs").value(3600000))
                .andExpect(jsonPath("$.user.email").value("jane@university.edu"))
                .andExpect(jsonPath("$.user.role").value("STUDENT"))
                .andExpect(jsonPath("$.user.active").value(true));

        // Verify Student profile was auto-created and linked
        assertThat(studentRepository.findByEmailIgnoreCase("jane@university.edu"))
                .isPresent()
                .get()
                .satisfies(s -> {
                    assertThat(s.getFirstName()).isEqualTo("Jane");
                    assertThat(s.getLastName()).isEqualTo("Doe");
                    assertThat(s.getStudentCode()).startsWith("STU-");
                });

        // Duplicate registration returns 409 Conflict
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error").value("Conflict"))
                .andExpect(jsonPath("$.path").value("/api/auth/register"));

        // Login succeeds
        LoginRequest loginRequest = new LoginRequest("jane@university.edu", "Password123!");
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.fullName").value("Jane Doe"))
                .andReturn();

        String token = objectMapper.readTree(loginResult.getResponse().getContentAsString()).get("token").asText();

        // GET /api/auth/me returns authenticated user profile
        mockMvc.perform(get("/api/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("jane@university.edu"))
                .andExpect(jsonPath("$.role").value("STUDENT"));
    }

    @Test
    @DisplayName("Invalid login returns 401 and invalid registration payload returns 400 with fieldErrors")
    void invalidLoginAndValidationErrors() throws Exception {
        RegisterRequest invalidReg = new RegisterRequest("", "not-an-email", "123", null);
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidReg)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.fieldErrors.fullName").isNotEmpty())
                .andExpect(jsonPath("$.fieldErrors.email").isNotEmpty())
                .andExpect(jsonPath("$.fieldErrors.password").isNotEmpty());

        LoginRequest badLogin = new LoginRequest("nobody@sms.edu", "WrongPass123!");
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badLogin)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Unauthorized"))
                .andExpect(jsonPath("$.path").value("/api/auth/login"));
    }

    @Test
    @DisplayName("Protected endpoints return standard 401 JSON without valid Bearer token")
    void protectedEndpointsRequireAuth() throws Exception {
        mockMvc.perform(get("/api/students"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Unauthorized"))
                .andExpect(jsonPath("$.path").value("/api/students"))
                .andExpect(jsonPath("$.timestamp").isNotEmpty());

        mockMvc.perform(get("/api/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.path").value("/api/auth/me"));
    }

    @Test
    @DisplayName("Strict RBAC enforces STUDENT, INSTRUCTOR, and ADMIN permissions with 403 JSON")
    void rbacMatrixEnforced() throws Exception {
        String studentToken = registerAndGetToken("Student User", "stu@sms.edu", Role.STUDENT);
        String instructorToken = registerAndGetToken("Instructor User", "inst@sms.edu", Role.INSTRUCTOR);
        String adminToken = registerAndGetToken("Admin User", "adm@sms.edu", Role.ADMIN);

        String studentBody = """
                {
                  "studentCode": "STU-2026-100",
                  "firstName": "Kasun",
                  "lastName": "Perera",
                  "email": "kasun@student.edu",
                  "gpa": 3.50
                }
                """;

        String courseBody = """
                {
                  "courseCode": "CS500",
                  "title": "Distributed Systems",
                  "credits": 4,
                  "department": "Computer Science",
                  "instructorName": "Dr. Nimal",
                  "semester": "Fall 2026",
                  "maxCapacity": 20
                }
                """;

        // STUDENT cannot access /api/students, /api/dashboard/stats, POST /api/students, POST /api/courses, POST /api/enrollments, or /api/users
        mockMvc.perform(get("/api/students").header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(get("/api/dashboard/stats").header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(get("/api/dashboard/student").header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.student.email").value("stu@sms.edu"));

        mockMvc.perform(post("/api/students")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(studentBody))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.error").value("Forbidden"))
                .andExpect(jsonPath("$.path").value("/api/students"));

        mockMvc.perform(post("/api/courses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(courseBody))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/enrollments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":1,\"courseId\":1}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/users").header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken))
                .andExpect(status().isForbidden());

        // INSTRUCTOR can create student, view /api/dashboard/stats, but cannot access /api/dashboard/student, self-enroll, delete student, create course, or manage users
        mockMvc.perform(get("/api/dashboard/student").header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/dashboard/stats").header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.scope").value("INSTRUCTOR"));

        mockMvc.perform(post("/api/enrollments/self-enroll")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseId\":1}"))
                .andExpect(status().isForbidden());

        MvcResult createdStudent = mockMvc.perform(post("/api/students")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(studentBody))
                .andExpect(status().isCreated())
                .andReturn();
        long studentId = objectMapper.readTree(createdStudent.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(delete("/api/students/" + studentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(post("/api/courses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(courseBody))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorToken))
                .andExpect(status().isForbidden());

        // ADMIN cannot access /api/dashboard/student or self-enroll, can create courses, view users & instructors, and delete students
        mockMvc.perform(get("/api/dashboard/student").header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/enrollments/self-enroll")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseId\":1}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/courses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(courseBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.courseCode").value("CS500"));

        mockMvc.perform(get("/api/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)));

        mockMvc.perform(get("/api/users/instructors")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].email").value("inst@sms.edu"));

        mockMvc.perform(delete("/api/students/" + studentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isNoContent());
    }

    @Test
    @DisplayName("Malformed JSON, invalid enums, wrong HTTP methods, CORS PATCH preflight, and JwtService validation behave cleanly")
    void errorHandlingCorsAndJwtValidation() throws Exception {
        String adminToken = registerAndGetToken("Admin User", "admin-err@sms.edu", Role.ADMIN);

        // Malformed JSON -> 400
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{invalid-json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // Invalid enum in JSON body -> 400 with allowed values
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Bad Role",
                                  "email": "badrole@sms.edu",
                                  "password": "Password123!",
                                  "role": "SUPERADMIN"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message", containsString("ADMIN")));

        // Invalid enum in query param -> 400
        mockMvc.perform(get("/api/students?status=NOT_A_STATUS")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // Unsupported HTTP method -> 405
        mockMvc.perform(post("/api/health")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.status").value(405));

        // CORS preflight allows PATCH method
        mockMvc.perform(options("/api/users/1/role")
                        .header(HttpHeaders.ORIGIN, "http://localhost:3000")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "PATCH"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_METHODS, containsString("PATCH")));

        // JwtService fails fast on blank secret or non-positive expiration
        assertThatThrownBy(() -> new JwtService("   ", 3600000))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> new JwtService("ValidSecretKeyThatIsAtLeastThirtyTwoCharsLong!", 0))
                .isInstanceOf(IllegalStateException.class);
    }

    private String registerAndGetToken(String name, String email, Role role) throws Exception {
        RegisterRequest req = new RegisterRequest(name, email, "Password123!", role);
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return json.get("token").asText();
    }
}
