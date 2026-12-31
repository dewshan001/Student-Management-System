package com.gamage.sms.controller;

import com.gamage.sms.dto.DashboardStatsDto;
import com.gamage.sms.dto.StudentDashboardDto;
import com.gamage.sms.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
@Tag(name = "Dashboard", description = "Role-scoped analytics and student portal summary metrics")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/stats")
    @PreAuthorize("hasAnyRole('ADMIN', 'INSTRUCTOR')")
    @Operation(summary = "Retrieve role-scoped dashboard statistics (Admin: system-wide, Instructor: own courses only)")
    public ResponseEntity<DashboardStatsDto> getStats() {
        return ResponseEntity.ok(dashboardService.getStats());
    }

    @GetMapping("/student")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Retrieve the authenticated student's personal dashboard, enrollments, available courses, and payments")
    public ResponseEntity<StudentDashboardDto> getStudentDashboard() {
        return ResponseEntity.ok(dashboardService.getStudentDashboard());
    }
}
