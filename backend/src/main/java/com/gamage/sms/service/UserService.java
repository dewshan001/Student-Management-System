package com.gamage.sms.service;

import com.gamage.sms.dto.UpdateUserRoleRequest;
import com.gamage.sms.dto.UpdateUserStatusRequest;
import com.gamage.sms.dto.UserDto;
import com.gamage.sms.entity.Role;
import com.gamage.sms.entity.User;
import com.gamage.sms.exception.BadRequestException;
import com.gamage.sms.exception.ResourceNotFoundException;
import com.gamage.sms.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;

    public UserService(UserRepository userRepository, CurrentUserService currentUserService) {
        this.userRepository = userRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public List<UserDto> findAll() {
        return userRepository.findAllByOrderByIdAsc()
                .stream()
                .map(UserDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<UserDto> findInstructors() {
        return userRepository.findByRoleAndActiveTrueOrderByFullNameAsc(Role.INSTRUCTOR)
                .stream()
                .map(UserDto::from)
                .toList();
    }

    @Transactional
    public UserDto updateRole(Long id, UpdateUserRoleRequest request, String currentUserEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        if (currentUserEmail != null
                && user.getEmail().equalsIgnoreCase(currentUserEmail)
                && request.role() != Role.ADMIN) {
            throw new BadRequestException("You cannot demote your own administrator role");
        }
        user.setRole(request.role());
        User saved = userRepository.saveAndFlush(user);
        if (saved.getRole() == Role.STUDENT) {
            currentUserService.resolveOrCreateStudentForUser(saved);
        }
        return UserDto.from(saved);
    }

    @Transactional
    public UserDto updateStatus(Long id, UpdateUserStatusRequest request, String currentUserEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        boolean targetActive = Boolean.TRUE.equals(request.active());
        if (currentUserEmail != null
                && user.getEmail().equalsIgnoreCase(currentUserEmail)
                && !targetActive) {
            throw new BadRequestException("You cannot deactivate your own account");
        }
        user.setActive(targetActive);
        return UserDto.from(userRepository.saveAndFlush(user));
    }
}
