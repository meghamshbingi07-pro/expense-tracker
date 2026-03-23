package com.expensetracker.service;

import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import com.expensetracker.model.User;

@Service
public class CurrentUserService {

    private final AuthService authService;

    public CurrentUserService(AuthService authService) {
        this.authService = authService;
    }

    public User getAuthenticatedUser(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new IllegalArgumentException("Authentication is required");
        }
        return authService.getByEmail(authentication.getName());
    }
}
