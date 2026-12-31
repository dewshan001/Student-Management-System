package com.gamage.sms.dto;

import com.gamage.sms.entity.Role;
import com.gamage.sms.entity.User;

import java.time.Instant;

public record UserDto(
        Long id,
        String fullName,
        String email,
        Role role,
        boolean active,
        Instant createdAt
) {
    public static UserDto from(User user) {
        return new UserDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.isActive(),
                user.getCreatedAt()
        );
    }
}
