package com.gamage.sms;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gamage.sms.dto.LoginRequest;
import com.gamage.sms.dto.RegisterRequest;
import com.gamage.sms.entity.Role;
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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DashboardAndUserAdminIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private UserRepository userRepository;

    private String adminToken;
    private long adminUserId;

    @BeforeEach
    void setUp() throws Exception {
        enrollmentRepository.deleteAll();
        paymentRepository.deleteAll();
        studentRepository.deleteAll();
        courseRepository.deleteAll();
        userRepository.deleteAll();

        RegisterRequest adminReq = new RegisterRequest("Admin", "admin@sms.edu", "Admin@123", Role.ADMIN);
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(adminReq)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode adminJson = objectMapper.readTree(res.getResponse().getContentAsString());
        adminToken = adminJson.get("token").asText();
        adminUserId = adminJson.get("user").get("id").asLong();
    }

    @Test
    @DisplayName("GET /api/dashboard/stats aggregates totals, revenue, average GPA, status map, top courses, and recent students")
    void dashboardStatsAccurate() throws Exception {
        long s1 = createStudent("STU-001", "Aisha", "Perera", "aisha@student.edu", "ACTIVE", "3.80");
        long s2 = createStudent("STU-002", "Nimal", "Silva", "nimal@student.edu", "GRADUATED", "3.20");
        long c1 = createCourse("CS101", "Intro CS", "OPEN", "250.00");
        createCourse("CS102", "Archived Course", "ARCHIVED", "200.00");

        // Paid enrollment via pay-and-enroll
        mockMvc.perform(post("/api/payments/pay-and-enroll")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":" + s1 + ",\"courseId\":" + c1 + ",\"paymentMethod\":\"BANK_TRANSFER\"}"))
                .andExpect(status().isCreated());

        // Waived enrollment via admin enrollment endpoint
        mockMvc.perform(post("/api/enrollments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":" + s2 + ",\"courseId\":" + c1 + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.paymentStatus").value("WAIVED"));

        mockMvc.perform(get("/api/dashboard/stats")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.scope").value("ADMIN"))
                .andExpect(jsonPath("$.totalStudents").value(2))
                .andExpect(jsonPath("$.activeStudents").value(1))
                .andExpect(jsonPath("$.totalCourses").value(2))
                .andExpect(jsonPath("$.openCourses").value(1))
                .andExpect(jsonPath("$.totalEnrollments").value(2))
                .andExpect(jsonPath("$.averageGpa").value(3.5))
                .andExpect(jsonPath("$.totalRevenue").value(250.00))
                .andExpect(jsonPath("$.totalPayments").value(1))
                .andExpect(jsonPath("$.studentsByStatus.ACTIVE").value(1))
                .andExpect(jsonPath("$.studentsByStatus.GRADUATED").value(1))
                .andExpect(jsonPath("$.studentsByStatus.INACTIVE").value(0))
                .andExpect(jsonPath("$.studentsByStatus.SUSPENDED").value(0))
                .andExpect(jsonPath("$.topCourses[0].courseCode").value("CS101"))
                .andExpect(jsonPath("$.topCourses[0].enrolledCount").value(2))
                .andExpect(jsonPath("$.recentStudents", hasSize(2)));
    }

    @Test
    @DisplayName("Admin can update user role, list active instructors, and deactivate account")
    void adminUserRoleAndStatusManagement() throws Exception {
        RegisterRequest targetReq = new RegisterRequest("Target Student", "target@sms.edu", "Password123!", Role.STUDENT);
        MvcResult regRes = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(targetReq)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode regJson = objectMapper.readTree(regRes.getResponse().getContentAsString());
        long userId = regJson.get("user").get("id").asLong();
        String targetToken = regJson.get("token").asText();

        // Promote STUDENT -> INSTRUCTOR
        mockMvc.perform(patch("/api/users/" + userId + "/role")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"INSTRUCTOR\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("INSTRUCTOR"));

        // Appears in GET /api/users/instructors
        mockMvc.perform(get("/api/users/instructors")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].email").value("target@sms.edu"));

        // Promoted user can now create a student
        mockMvc.perform(post("/api/students")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + targetToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "studentCode": "STU-PROMO-1",
                                  "firstName": "Test",
                                  "lastName": "Student",
                                  "email": "promo@student.edu"
                                }
                                """))
                .andExpect(status().isCreated());

        // Deactivate user
        mockMvc.perform(patch("/api/users/" + userId + "/status")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        // Deactivated instructor no longer appears in GET /api/users/instructors
        mockMvc.perform(get("/api/users/instructors")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        // Deactivated user's existing token is rejected (401)
        mockMvc.perform(get("/api/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + targetToken))
                .andExpect(status().isUnauthorized());

        // Deactivated user cannot log in (401)
        LoginRequest loginReq = new LoginRequest("target@sms.edu", "Password123!");
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginReq)))
                .andExpect(status().isUnauthorized());

        // Self-demotion guard: admin cannot demote themselves -> 400
        mockMvc.perform(patch("/api/users/" + adminUserId + "/role")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"STUDENT\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // Self-deactivation guard: admin cannot deactivate themselves -> 400
        mockMvc.perform(patch("/api/users/" + adminUserId + "/status")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    private long createStudent(String code, String first, String last, String email, String status, String gpa) throws Exception {
        String body = String.format("""
                {
                  "studentCode": "%s",
                  "firstName": "%s",
                  "lastName": "%s",
                  "email": "%s",
                  "status": "%s",
                  "gpa": %s
                }
                """, code, first, last, email, status, gpa);
        MvcResult res = mockMvc.perform(post("/api/students")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }

    private long createCourse(String code, String title, String status, String fee) throws Exception {
        String body = String.format("""
                {
                  "courseCode": "%s",
                  "title": "%s",
                  "credits": 3,
                  "department": "Computer Science",
                  "instructorName": "Dr. Nimal",
                  "semester": "Fall 2026",
                  "maxCapacity": 30,
                  "fee": %s,
                  "status": "%s"
                }
                """, code, title, fee, status);
        MvcResult res = mockMvc.perform(post("/api/courses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }
}
