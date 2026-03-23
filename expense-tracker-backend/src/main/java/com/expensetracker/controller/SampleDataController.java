package com.expensetracker.controller;

import java.util.Map;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.expensetracker.model.User;
import com.expensetracker.service.CurrentUserService;
import com.expensetracker.service.SampleDataService;

@RestController
@RequestMapping("/api/sample-data")
@SuppressWarnings("java:S1220")
public class SampleDataController {

    private final SampleDataService sampleDataService;
    private final CurrentUserService currentUserService;

    public SampleDataController(SampleDataService sampleDataService, CurrentUserService currentUserService) {
        this.sampleDataService = sampleDataService;
        this.currentUserService = currentUserService;
    }

    @PostMapping("/seed")
    public Map<String, Object> seedForCurrentUser(Authentication authentication) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        return sampleDataService.seedForUserIfEmpty(user);
    }
}