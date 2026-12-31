package com.gamage.sms;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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
class StudentCourseEnrollmentIntegrationTest {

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
        adminToken = objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    @DisplayName("Full Student CRUD, search, status filter, pagination, duplicate 409, and validation 400")
    void studentCrudAndSearch() throws Exception {
        String createPayload = """
                {
                  "studentCode": "STU-2026-001",
                  "firstName": "Amal",
                  "lastName": "Silva",
                  "email": "amal.silva@student.edu",
                  "phone": "+94 77 123 4567",
                  "dateOfBirth": "2003-05-14",
                  "address": "42 Galle Road, Colombo",
                  "enrollmentDate": "2026-01-15",
                  "status": "ACTIVE",
                  "gpa": 3.75
                }
                """;

        MvcResult created = mockMvc.perform(post("/api/students")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.studentCode").value("STU-2026-001"))
                .andExpect(jsonPath("$.gpa").value(3.75))
                .andExpect(jsonPath("$.enrolledCoursesCount").value(0))
                .andReturn();

        long studentId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        // Duplicate student code -> 409
        mockMvc.perform(post("/api/students")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPayload))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));

        // Invalid GPA > 4.00 and invalid email -> 400 with fieldErrors
        String invalidPayload = """
                {
                  "studentCode": "STU-BAD",
                  "firstName": "",
                  "lastName": "Test",
                  "email": "bad-email",
                  "gpa": 4.50
                }
                """;
        mockMvc.perform(post("/api/students")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.firstName").isNotEmpty())
                .andExpect(jsonPath("$.fieldErrors.email").isNotEmpty())
                .andExpect(jsonPath("$.fieldErrors.gpa").isNotEmpty());

        // List with empty query params matches contract
        mockMvc.perform(get("/api/students?search=&status=&page=0&size=10&sortBy=id&sortDir=desc")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.first").value(true))
                .andExpect(jsonPath("$.last").value(true));

        // Search and status filter
        mockMvc.perform(get("/api/students?search=amal&status=ACTIVE")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)));

        mockMvc.perform(get("/api/students?status=GRADUATED")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(0)));

        // Update student
        String updatePayload = """
                {
                  "studentCode": "STU-2026-001",
                  "firstName": "Amal",
                  "lastName": "Silva-Updated",
                  "email": "amal.silva@student.edu",
                  "status": "GRADUATED",
                  "gpa": 3.90
                }
                """;
        mockMvc.perform(put("/api/students/" + studentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updatePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lastName").value("Silva-Updated"))
                .andExpect(jsonPath("$.status").value("GRADUATED"))
                .andExpect(jsonPath("$.gpa").value(3.90));

        // Get student detail includes enrollments and payments arrays
        mockMvc.perform(get("/api/students/" + studentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enrollments", hasSize(0)))
                .andExpect(jsonPath("$.payments", hasSize(0)));

        // Delete student -> 204 and then 404 on fetch
        mockMvc.perform(delete("/api/students/" + studentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/students/" + studentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    @DisplayName("Full Course & Enrollment lifecycle including default fee, WAIVED status, duplicate 409, closed 400, and capacity 400")
    void courseAndEnrollmentRules() throws Exception {
        long s1 = createStudent("STU-001", "Alice", "Perera", "alice@student.edu");
        long s2 = createStudent("STU-002", "Bob", "Fernando", "bob@student.edu");

        // Open course with maxCapacity = 1 and omitted fee (defaults to 250.00)
        String openCoursePayload = """
                {
                  "courseCode": "CS101",
                  "title": "Intro to CS",
                  "description": "Foundations",
                  "credits": 3,
                  "department": "Computer Science",
                  "instructorName": "Dr. Nimal",
                  "semester": "Fall 2026",
                  "maxCapacity": 1,
                  "status": "OPEN"
                }
                """;
        MvcResult openCourseRes = mockMvc.perform(post("/api/courses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(openCoursePayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.courseCode").value("CS101"))
                .andExpect(jsonPath("$.fee").value(250.00))
                .andReturn();
        long openCourseId = objectMapper.readTree(openCourseRes.getResponse().getContentAsString()).get("id").asLong();

        // Duplicate course code -> 409
        mockMvc.perform(post("/api/courses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(openCoursePayload))
                .andExpect(status().isConflict());

        // Closed course with custom fee
        String closedCoursePayload = """
                {
                  "courseCode": "BM102",
                  "title": "Management",
                  "credits": 3,
                  "department": "Business",
                  "instructorName": "Dr. Ajith",
                  "semester": "Spring 2026",
                  "maxCapacity": 20,
                  "fee": 180.50,
                  "status": "CLOSED"
                }
                """;
        MvcResult closedCourseRes = mockMvc.perform(post("/api/courses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(closedCoursePayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fee").value(180.50))
                .andReturn();
        long closedCourseId = objectMapper.readTree(closedCourseRes.getResponse().getContentAsString()).get("id").asLong();

        // Filter courses by department & status
        mockMvc.perform(get("/api/courses?search=&status=OPEN&department=Computer Science")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].courseCode").value("CS101"));

        // Enrolling in CLOSED course -> 400 Bad Request
        mockMvc.perform(post("/api/enrollments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":" + s1 + ",\"courseId\":" + closedCourseId + "}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // Enroll student 1 in CS101 -> 201 Created with paymentStatus = WAIVED
        MvcResult enrollRes = mockMvc.perform(post("/api/enrollments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":" + s1 + ",\"courseId\":" + openCourseId + ",\"grade\":\"IP\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.studentCode").value("STU-001"))
                .andExpect(jsonPath("$.courseCode").value("CS101"))
                .andExpect(jsonPath("$.instructorName").value("Dr. Nimal"))
                .andExpect(jsonPath("$.credits").value(3))
                .andExpect(jsonPath("$.courseFee").value(250.00))
                .andExpect(jsonPath("$.status").value("ENROLLED"))
                .andExpect(jsonPath("$.paymentStatus").value("WAIVED"))
                .andReturn();
        long enrollmentId = objectMapper.readTree(enrollRes.getResponse().getContentAsString()).get("id").asLong();

        // Duplicate enrollment -> 409 Conflict
        mockMvc.perform(post("/api/enrollments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":" + s1 + ",\"courseId\":" + openCourseId + "}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));

        // Capacity limit reached (maxCapacity = 1) for student 2 -> 400 Bad Request
        mockMvc.perform(post("/api/enrollments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":" + s2 + ",\"courseId\":" + openCourseId + "}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // GET /api/courses/{id} and GET /api/students/{id} reflect enrollment
        mockMvc.perform(get("/api/courses/" + openCourseId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enrolledCount").value(1))
                .andExpect(jsonPath("$.enrollments", hasSize(1)));

        mockMvc.perform(get("/api/students/" + s1)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enrolledCoursesCount").value(1))
                .andExpect(jsonPath("$.enrollments", hasSize(1)));

        // Update enrollment grade and status
        mockMvc.perform(put("/api/enrollments/" + enrollmentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"grade\":\"A\",\"status\":\"COMPLETED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.grade").value("A"))
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        // List enrollments with query filters
        mockMvc.perform(get("/api/enrollments?studentId=" + s1 + "&courseId=" + openCourseId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        // Delete enrollment -> 204
        mockMvc.perform(delete("/api/enrollments/" + enrollmentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isNoContent());

        // Now student 2 can enroll because seat is freed
        mockMvc.perform(post("/api/enrollments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":" + s2 + ",\"courseId\":" + openCourseId + "}"))
                .andExpect(status().isCreated());
    }

    private long createStudent(String code, String firstName, String lastName, String email) throws Exception {
        String body = String.format("""
                {
                  "studentCode": "%s",
                  "firstName": "%s",
                  "lastName": "%s",
                  "email": "%s",
                  "gpa": 3.60
                }
                """, code, firstName, lastName, email);
        MvcResult res = mockMvc.perform(post("/api/students")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return json.get("id").asLong();
    }
}
