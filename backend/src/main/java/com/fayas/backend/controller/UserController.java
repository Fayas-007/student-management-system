package com.fayas.backend.controller;

import com.fayas.backend.dto.response.PageResponse;
import com.fayas.backend.dto.request.PageParams;
import jakarta.validation.Valid;
import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.fayas.backend.dto.request.UserRequest;
import com.fayas.backend.dto.response.UserResponse;
import com.fayas.backend.service.UserService;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public List<UserResponse> getAllUsers() {
        return userService.getAllUsers();
    }

    // With ?page=... : one page, see PageParams
    @GetMapping(params = "page")
    public PageResponse<UserResponse> getUsers(
            PageParams params,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String state) {

        return userService.getUsers(params, role, state);
    }

    @GetMapping("/{id}")
    public UserResponse getUserById(@PathVariable Long id) {
        return userService.getUserById(id);
    }

    @PostMapping
    public UserResponse createUser(
            @Valid @RequestBody UserRequest request) {

        return userService.createUser(request);
    }

    @PutMapping("/{id}")
    public UserResponse updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserRequest request,
            Authentication authentication) {

        return userService.updateUser(
                id,
                request,
                authentication
        );
    }

    // Lets someone in who made their own account.
    @PostMapping("/{id}/approve")
    public UserResponse approveUser(@PathVariable Long id) {
        return userService.approveUser(id);
    }

    @DeleteMapping("/{id}")
    public void deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
    }
}