package com.expensetracker.controller;

import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.expensetracker.model.ActivityEvent;
import com.expensetracker.model.User;
import com.expensetracker.service.ActivityService;
import com.expensetracker.service.CurrentUserService;

@RestController
@RequestMapping("/api/activity")
public class ActivityController {

    private final ActivityService activityService;
    private final CurrentUserService currentUserService;

    public ActivityController(ActivityService activityService, CurrentUserService currentUserService) {
        this.activityService = activityService;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    public List<ActivityEvent> getRecent(Authentication authentication) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        return activityService.getRecent(user.getId());
    }
}
