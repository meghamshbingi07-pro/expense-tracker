package com.expensetracker.controller;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.expensetracker.dto.ReportResponse;
import com.expensetracker.model.User;
import com.expensetracker.service.AnalyticsService;
import com.expensetracker.service.CurrentUserService;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final AnalyticsService analyticsService;
    private final CurrentUserService currentUserService;

    public ReportController(AnalyticsService analyticsService, CurrentUserService currentUserService) {
        this.analyticsService = analyticsService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/monthly")
    public ReportResponse getMonthlyReport(Authentication authentication) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        return analyticsService.monthlyReport(user.getId());
    }
}
