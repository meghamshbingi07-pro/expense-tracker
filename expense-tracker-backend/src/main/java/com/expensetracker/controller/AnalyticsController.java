package com.expensetracker.controller;

import java.util.List;
import java.util.Map;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.expensetracker.model.User;
import com.expensetracker.service.AnalyticsService;
import com.expensetracker.service.CurrentUserService;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final CurrentUserService currentUserService;

    public AnalyticsController(AnalyticsService analyticsService, CurrentUserService currentUserService) {
        this.analyticsService = analyticsService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/monthly")
    public Map<String, java.math.BigDecimal> monthly(Authentication authentication) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        return analyticsService.monthlyAnalytics(user.getId());
    }

    @GetMapping("/category")
    public Map<String, java.math.BigDecimal> category(Authentication authentication) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        return analyticsService.categoryAnalytics(user.getId());
    }

    @GetMapping("/prediction")
    public Map<String, Object> prediction(Authentication authentication) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        return analyticsService.predictionAnalytics(user.getId());
    }

    @GetMapping("/health-score")
    public Map<String, Object> healthScore(Authentication authentication) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        return analyticsService.financialHealthScore(user.getId());
    }

    @GetMapping("/insights")
    public List<String> insights(Authentication authentication) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        return analyticsService.smartInsights(user.getId());
    }
}
