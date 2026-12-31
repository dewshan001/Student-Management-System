package com.gamage.sms.controller;

import com.gamage.sms.dto.EnrollmentCreateRequest;
import com.gamage.sms.dto.EnrollmentDto;
import com.gamage.sms.dto.EnrollmentUpdateRequest;
import com.gamage.sms.dto.SelfEnrollRequest;
import com.gamage.sms.service.EnrollmentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/enrollments")
@Tag(name = "Enrollments", description = "Course enrollment management and grading")
public class EnrollmentController {

    private final EnrollmentService enrollmentService;

    public EnrollmentController(EnrollmentService enrollmentService) {
        this.enrollmentService = enrollmentService;
    }

    @GetMapping
    @Operation(summary = "List enrollments with optional studentId and courseId filters")
    public ResponseEntity<List<EnrollmentDto>> listEnrollments(
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) Long courseId
    ) {
        return ResponseEntity.ok(enrollmentService.findAll(studentId, courseId));
    }

    @PostMapping("/self-enroll")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Self-enroll the authenticated student in an open course (Student)")
    public ResponseEntity<EnrollmentDto> selfEnroll(@Valid @RequestBody SelfEnrollRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(enrollmentService.selfEnroll(request.courseId()));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'INSTRUCTOR')")
    @Operation(summary = "Enroll a student in an open course (Admin / Instructor)")
    public ResponseEntity<EnrollmentDto> createEnrollment(@Valid @RequestBody EnrollmentCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(enrollmentService.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'INSTRUCTOR')")
    @Operation(summary = "Update an enrollment's grade or status (Admin / Instructor)")
    public ResponseEntity<EnrollmentDto> updateEnrollment(
            @PathVariable Long id,
            @Valid @RequestBody EnrollmentUpdateRequest request
    ) {
        return ResponseEntity.ok(enrollmentService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'INSTRUCTOR')")
    @Operation(summary = "Remove an enrollment record (Admin / Instructor)")
    public ResponseEntity<Void> deleteEnrollment(@PathVariable Long id) {
        enrollmentService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
