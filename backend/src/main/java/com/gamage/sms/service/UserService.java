package com.gamage.sms.service;

import com.gamage.sms.dto.UpdateUserRoleRequest;
import com.gamage.sms.dto.UpdateUserStatusRequest;
import com.gamage.sms.dto.UserDto;
import com.gamage.sms.entity.User;
import com.gamage.sms.exception.ResourceNotFoundException;
import com.gamage.sms.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<UserDto> findAll() {
        return userRepository.findAllByOrderByIdAsc()
                .stream()
                .map(UserDto::from)
                .toList();
    }

    @Transactional
    public UserDto updateRole(Long id, UpdateUserRoleRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        user.setRole(request.role());
        return UserDto.from(userRepository.save(user));
    }

    @Transactional
    public UserDto updateStatus(Long id, UpdateUserStatusRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        user.setActive(Boolean.TRUE.equals(request.active()));
        return UserDto.from(userRepository.save(user));
    }
}
