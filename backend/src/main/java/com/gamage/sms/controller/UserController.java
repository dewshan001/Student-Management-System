package com.gamage.sms.controller;

import com.gamage.sms.dto.UpdateUserRoleRequest;
import com.gamage.sms.dto.UpdateUserStatusRequest;
import com.gamage.sms.dto.UserDto;
import com.gamage.sms.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Users", description = "Admin RBAC user management")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    @Operation(summary = "List all registered user accounts (Admin only)")
    public ResponseEntity<List<UserDto>> listUsers() {
        return ResponseEntity.ok(userService.findAll());
    }

    @GetMapping("/instructors")
    @Operation(summary = "List all active instructor accounts for course assignment (Admin only)")
    public ResponseEntity<List<UserDto>> listInstructors() {
        return ResponseEntity.ok(userService.findInstructors());
    }

    @PatchMapping("/{id}/role")
    @Operation(summary = "Update a user's RBAC role (Admin only)")
    public ResponseEntity<UserDto> updateRole(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRoleRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(userService.updateRole(id, request, authentication != null ? authentication.getName() : null));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Activate or deactivate a user account (Admin only)")
    public ResponseEntity<UserDto> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserStatusRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(userService.updateStatus(id, request, authentication != null ? authentication.getName() : null));
    }
}
