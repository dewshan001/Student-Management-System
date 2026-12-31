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

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RoleScopingAndPaymentIntegrationTest {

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
    private String instructorAToken;
    private long instructorAId;
    private String instructorBToken;
    private long instructorBId;

    @BeforeEach
    void setUp() throws Exception {
        enrollmentRepository.deleteAll();
        paymentRepository.deleteAll();
        studentRepository.deleteAll();
        courseRepository.deleteAll();
        userRepository.deleteAll();

        JsonNode admin = register("System Admin", "admin@sms.edu", Role.ADMIN);
        adminToken = admin.get("token").asText();

        JsonNode instA = register("Dr. Nimal Fernando", "nimal@sms.edu", Role.INSTRUCTOR);
        instructorAToken = instA.get("token").asText();
        instructorAId = instA.get("user").get("id").asLong();

        JsonNode instB = register("Prof. Sanduni Rajapaksha", "sanduni@sms.edu", Role.INSTRUCTOR);
        instructorBToken = instB.get("token").asText();
        instructorBId = instB.get("user").get("id").asLong();
    }

    @Test
    @DisplayName("End-to-end: Student self-registration, pay-and-enroll, strict Instructor scoping, and full Admin visibility")
    void studentPayAndEnrollReflectedInInstructorAndAdminViewsWithStrictIsolation() throws Exception {
        // Admin creates courses for Instructor A (OPEN, fee 320, capacity 2), Instructor B (OPEN, fee 400, capacity 1), and a CLOSED course
        long courseAId = createCourse("CS101", "Intro to CS", "Dr. Nimal Fernando", instructorAId, 320.00, 2, "OPEN");
        long courseBId = createCourse("AI405", "Applied ML", "Prof. Sanduni Rajapaksha", instructorBId, 400.00, 1, "OPEN");
        long closedCourseId = createCourse("BM102", "Management", "Dr. Ajith", null, 200.00, 10, "CLOSED");

        // Admin cannot assign a non-INSTRUCTOR user as instructorUserId -> 400
        JsonNode student1Reg = register("Kavindu Perera", "kavindu@student.edu", Role.STUDENT);
        String student1Token = student1Reg.get("token").asText();
        long student1UserId = student1Reg.get("user").get("id").asLong();

        mockMvc.perform(post("/api/courses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "courseCode": "BAD101",
                                  "title": "Invalid Instructor",
                                  "credits": 3,
                                  "department": "CS",
                                  "instructorName": "Someone",
                                  "instructorUserId": %d,
                                  "semester": "Fall 2026",
                                  "maxCapacity": 10,
                                  "fee": 250.00
                                }
                                """.formatted(student1UserId)))
                .andExpect(status().isBadRequest());

        // Student 2 registers too
        JsonNode student2Reg = register("Nethmi Silva", "nethmi@student.edu", Role.STUDENT);
        String student2Token = student2Reg.get("token").asText();

        // 1. Student 1 cannot access /api/students or /api/dashboard/stats or POST /api/enrollments (all 403)
        mockMvc.perform(get("/api/students").header(HttpHeaders.AUTHORIZATION, "Bearer " + student1Token))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/dashboard/stats").header(HttpHeaders.AUTHORIZATION, "Bearer " + student1Token))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/enrollments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":1,\"courseId\":" + courseAId + "}"))
                .andExpect(status().isForbidden());

        // 2. Student 1 calls GET /api/dashboard/student -> sees own auto-provisioned profile and 2 OPEN courses
        MvcResult dashRes = mockMvc.perform(get("/api/dashboard/student")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.student.firstName").value("Kavindu"))
                .andExpect(jsonPath("$.student.lastName").value("Perera"))
                .andExpect(jsonPath("$.student.email").value("kavindu@student.edu"))
                .andExpect(jsonPath("$.enrolledCoursesCount").value(0))
                .andExpect(jsonPath("$.totalPaid").value(0.00))
                .andExpect(jsonPath("$.availableCourses", hasSize(2)))
                .andReturn();
        long student1Id = objectMapper.readTree(dashRes.getResponse().getContentAsString()).get("student").get("id").asLong();

        MvcResult dash2Res = mockMvc.perform(get("/api/dashboard/student")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student2Token))
                .andExpect(status().isOk())
                .andReturn();
        long student2Id = objectMapper.readTree(dash2Res.getResponse().getContentAsString()).get("student").get("id").asLong();

        // 3. Payment validation: CARD requires valid 12-19 digit number & holder name
        mockMvc.perform(post("/api/payments/pay-and-enroll")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseId\":" + courseAId + ",\"paymentMethod\":\"CARD\",\"cardHolderName\":\"Kavindu\",\"cardNumber\":\"1234\"}"))
                .andExpect(status().isBadRequest());

        // Closed course -> 400
        mockMvc.perform(post("/api/payments/pay-and-enroll")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseId\":" + closedCourseId + ",\"paymentMethod\":\"ONLINE_WALLET\"}"))
                .andExpect(status().isBadRequest());

        // Student cannot pay for another student -> 403
        mockMvc.perform(post("/api/payments/pay-and-enroll")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseId\":" + courseAId + ",\"studentId\":" + student2Id + ",\"paymentMethod\":\"ONLINE_WALLET\"}"))
                .andExpect(status().isForbidden());

        // 4. Student 1 pays & enrolls in Instructor A's course (CS101) via CARD
        MvcResult payRes = mockMvc.perform(post("/api/payments/pay-and-enroll")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "courseId": %d,
                                  "studentId": null,
                                  "paymentMethod": "CARD",
                                  "cardHolderName": "Kavindu Perera",
                                  "cardNumber": "4242-4242-4242-4242"
                                }
                                """.formatted(courseAId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.payment.studentId").value(student1Id))
                .andExpect(jsonPath("$.payment.courseId").value(courseAId))
                .andExpect(jsonPath("$.payment.amount").value(320.00))
                .andExpect(jsonPath("$.payment.currency").value("USD"))
                .andExpect(jsonPath("$.payment.paymentMethod").value("CARD"))
                .andExpect(jsonPath("$.payment.cardLast4").value("4242"))
                .andExpect(jsonPath("$.payment.cardHolderName").value("Kavindu Perera"))
                .andExpect(jsonPath("$.payment.transactionReference", startsWith("PAY-")))
                .andExpect(jsonPath("$.payment.status").value("PAID"))
                .andExpect(jsonPath("$.enrollment.status").value("ENROLLED"))
                .andExpect(jsonPath("$.enrollment.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.enrollment.paidAmount").value(320.00))
                .andExpect(jsonPath("$.enrollment.transactionReference", startsWith("PAY-")))
                .andReturn();
        long student1EnrollmentId = objectMapper.readTree(payRes.getResponse().getContentAsString())
                .get("enrollment").get("id").asLong();

        // Duplicate pay-and-enroll -> 409 Conflict
        mockMvc.perform(post("/api/payments/pay-and-enroll")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseId\":" + courseAId + ",\"paymentMethod\":\"BANK_TRANSFER\"}"))
                .andExpect(status().isConflict());

        // Student 2 pays & enrolls in Instructor B's course (AI405, maxCapacity = 1)
        MvcResult pay2Res = mockMvc.perform(post("/api/payments/pay-and-enroll")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseId\":" + courseBId + ",\"paymentMethod\":\"ONLINE_WALLET\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.payment.amount").value(400.00))
                .andReturn();
        long student2EnrollmentId = objectMapper.readTree(pay2Res.getResponse().getContentAsString())
                .get("enrollment").get("id").asLong();

        // Course B is now full -> Student 1 gets 400 Bad Request
        mockMvc.perform(post("/api/payments/pay-and-enroll")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseId\":" + courseBId + ",\"paymentMethod\":\"BANK_TRANSFER\"}"))
                .andExpect(status().isBadRequest());

        // 5. Verify Student 1's scoped views: dashboard, courses, course detail, enrollments, payments
        mockMvc.perform(get("/api/dashboard/student")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enrolledCoursesCount").value(1))
                .andExpect(jsonPath("$.totalCredits").value(3))
                .andExpect(jsonPath("$.totalPaid").value(320.00))
                .andExpect(jsonPath("$.paymentsCount").value(1))
                .andExpect(jsonPath("$.enrollments", hasSize(1)))
                .andExpect(jsonPath("$.availableCourses", hasSize(1)))
                .andExpect(jsonPath("$.availableCourses[0].courseCode").value("AI405"))
                .andExpect(jsonPath("$.recentPayments", hasSize(1)));

        mockMvc.perform(get("/api/courses?mineOnly=true")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].courseCode").value("CS101"))
                .andExpect(jsonPath("$.content[0].enrolledByCurrentUser").value(true))
                .andExpect(jsonPath("$.content[0].currentUserEnrollmentStatus").value("ENROLLED"))
                .andExpect(jsonPath("$.content[0].currentUserPaymentStatus").value("PAID"));

        // Student 1 viewing course B sees NO other student's enrollment
        mockMvc.perform(get("/api/courses/" + courseBId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enrolledCount").value(1))
                .andExpect(jsonPath("$.enrolledByCurrentUser").value(false))
                .andExpect(jsonPath("$.enrollments", hasSize(0)));

        // Student 1 querying payments for student 2 gets empty list (no leak)
        mockMvc.perform(get("/api/payments?studentId=" + student2Id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        mockMvc.perform(get("/api/enrollments?studentId=" + student2Id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        // 6. Immediately verify Instructor A sees Student 1 everywhere, and NEVER sees Student 2
        mockMvc.perform(get("/api/students")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].id").value(student1Id));

        mockMvc.perform(get("/api/students/" + student1Id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enrollments", hasSize(1)))
                .andExpect(jsonPath("$.payments", hasSize(1)));

        // Direct ID access to Student 2 (not in Instructor A's courses) -> 403 Forbidden
        mockMvc.perform(get("/api/students/" + student2Id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorAToken))
                .andExpect(status().isForbidden());

        // Reverse isolation: Instructor B sees ONLY Student 2 and gets 403 on Student 1
        mockMvc.perform(get("/api/students")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorBToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].id").value(student2Id));

        mockMvc.perform(get("/api/students/" + student1Id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorBToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/students/" + student2Id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "studentCode": "STU-2026-999",
                                  "firstName": "Hacked",
                                  "lastName": "Name",
                                  "email": "nethmi@student.edu"
                                }
                                """))
                .andExpect(status().isForbidden());

        // Instructor A sees full roster on own course A, empty roster on Instructor B's course B
        mockMvc.perform(get("/api/courses/" + courseAId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.taughtByCurrentUser").value(true))
                .andExpect(jsonPath("$.enrollments", hasSize(1)))
                .andExpect(jsonPath("$.enrollments[0].studentId").value(student1Id));

        mockMvc.perform(get("/api/courses/" + courseBId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.taughtByCurrentUser").value(false))
                .andExpect(jsonPath("$.enrollments", hasSize(0)));

        mockMvc.perform(get("/api/courses?mineOnly=true")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].courseCode").value("CS101"))
                .andExpect(jsonPath("$.content[0].taughtByCurrentUser").value(true));

        // Instructor A enrollments, payments, and dashboard stats scoped strictly to course A
        mockMvc.perform(get("/api/enrollments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].courseId").value(courseAId));

        mockMvc.perform(get("/api/payments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].amount").value(320.00));

        mockMvc.perform(get("/api/dashboard/stats")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.scope").value("INSTRUCTOR"))
                .andExpect(jsonPath("$.totalStudents").value(1))
                .andExpect(jsonPath("$.totalCourses").value(1))
                .andExpect(jsonPath("$.totalEnrollments").value(1))
                .andExpect(jsonPath("$.totalRevenue").value(320.00))
                .andExpect(jsonPath("$.totalPayments").value(1))
                .andExpect(jsonPath("$.recentStudents", hasSize(1)))
                .andExpect(jsonPath("$.recentStudents[0].id").value(student1Id));

        // Instructor A can grade Student 1 in course A, but gets 403 trying to edit/delete Student 2's enrollment in course B
        mockMvc.perform(put("/api/enrollments/" + student1EnrollmentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"grade\":\"A\",\"status\":\"ENROLLED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.grade").value("A"));

        mockMvc.perform(put("/api/enrollments/" + student2EnrollmentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"grade\":\"F\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/enrollments/" + student2EnrollmentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorAToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/enrollments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + instructorAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentId\":" + student1Id + ",\"courseId\":" + courseBId + "}"))
                .andExpect(status().isForbidden());

        // 7. Admin sees ALL students, ALL courses, ALL enrollments, ALL payments, total revenue ($720), and both instructors
        mockMvc.perform(get("/api/students")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(2)));

        mockMvc.perform(get("/api/enrollments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));

        mockMvc.perform(get("/api/payments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));

        mockMvc.perform(get("/api/dashboard/stats")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.scope").value("ADMIN"))
                .andExpect(jsonPath("$.totalStudents").value(2))
                .andExpect(jsonPath("$.totalCourses").value(3))
                .andExpect(jsonPath("$.totalEnrollments").value(2))
                .andExpect(jsonPath("$.totalPayments").value(2))
                .andExpect(jsonPath("$.totalRevenue").value(720.00));

        mockMvc.perform(get("/api/users/instructors")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));

        // Admin can delete a student with paid enrollments cleanly (no FK failure)
        mockMvc.perform(delete("/api/students/" + student1Id)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isNoContent());

        // Admin can delete a course with paid enrollments cleanly (no FK failure)
        mockMvc.perform(delete("/api/courses/" + courseBId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isNoContent());
    }

    @Test
    @DisplayName("Registering a STUDENT with an email matching an existing unlinked Student links that record instead of duplicating")
    void registerStudentLinksExistingUnlinkedStudentByEmail() throws Exception {
        // Admin creates student first without a user account
        MvcResult createRes = mockMvc.perform(post("/api/students")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "studentCode": "STU-2026-777",
                                  "firstName": "Dilini",
                                  "lastName": "Perera",
                                  "email": "dilini.linked@student.edu",
                                  "gpa": 3.85
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long preCreatedStudentId = objectMapper.readTree(createRes.getResponse().getContentAsString()).get("id").asLong();

        // Student registers with matching email
        JsonNode reg = register("Dilini Perera", "dilini.linked@student.edu", Role.STUDENT);
        String token = reg.get("token").asText();

        assertThat(studentRepository.count()).isEqualTo(1);

        // Student dashboard resolves to the pre-existing Student record
        mockMvc.perform(get("/api/dashboard/student")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.student.id").value(preCreatedStudentId))
                .andExpect(jsonPath("$.student.studentCode").value("STU-2026-777"))
                .andExpect(jsonPath("$.student.gpa").value(3.85));
    }

    private JsonNode register(String fullName, String email, Role role) throws Exception {
        RegisterRequest req = new RegisterRequest(fullName, email, "Password123!", role);
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString());
    }

    private long createCourse(
            String code,
            String title,
            String instructorName,
            Long instructorUserId,
            double fee,
            int maxCapacity,
            String status
    ) throws Exception {
        String instructorIdJson = instructorUserId != null ? String.valueOf(instructorUserId) : "null";
        String body = String.format("""
                {
                  "courseCode": "%s",
                  "title": "%s",
                  "credits": 3,
                  "department": "Computer Science",
                  "instructorName": "%s",
                  "instructorUserId": %s,
                  "semester": "Fall 2026",
                  "maxCapacity": %d,
                  "fee": %.2f,
                  "status": "%s"
                }
                """, code, title, instructorName, instructorIdJson, maxCapacity, fee, status);
        MvcResult res = mockMvc.perform(post("/api/courses")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }
}
