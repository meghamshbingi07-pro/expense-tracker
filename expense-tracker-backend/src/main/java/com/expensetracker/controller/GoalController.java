package com.expensetracker.controller;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.expensetracker.dto.GoalRequest;
import com.expensetracker.model.Goal;
import com.expensetracker.model.User;
import com.expensetracker.service.CurrentUserService;
import com.expensetracker.service.GoalService;

@RestController
@RequestMapping("/api/goals")
public class GoalController {

    private final GoalService goalService;
    private final CurrentUserService currentUserService;

    public GoalController(GoalService goalService, CurrentUserService currentUserService) {
        this.goalService = goalService;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    public List<Goal> getGoals(Authentication authentication) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        return goalService.getAllForUser(user.getId());
    }

    @PostMapping
    public Goal createGoal(Authentication authentication, @RequestBody GoalRequest request) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        Goal goal = new Goal();
        goal.setGoalName(request.getGoalName());
        goal.setTargetAmount(request.getTargetAmount());
        goal.setSavedAmount(request.getSavedAmount());
        goal.setDeadline(request.getDeadline());
        return goalService.create(user, goal);
    }

    @PatchMapping("/{id}/saved")
    public Goal updateGoalSavings(Authentication authentication, @PathVariable Long id, @RequestBody Map<String, BigDecimal> payload) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        return goalService.updateSavings(user, id, payload.getOrDefault("savedAmount", BigDecimal.ZERO));
    }
}
