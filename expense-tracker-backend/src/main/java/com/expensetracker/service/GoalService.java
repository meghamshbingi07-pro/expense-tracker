package com.expensetracker.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;

import com.expensetracker.model.Goal;
import com.expensetracker.model.User;
import com.expensetracker.repository.GoalRepository;

@Service
public class GoalService {

    private final GoalRepository goalRepository;
    private final ActivityService activityService;

    public GoalService(GoalRepository goalRepository, ActivityService activityService) {
        this.goalRepository = goalRepository;
        this.activityService = activityService;
    }

    public List<Goal> getAllForUser(Long userId) {
        return goalRepository.findByUserIdOrderByDeadlineAsc(userId);
    }

    public Goal create(User user, Goal request) {
        Goal goal = new Goal();
        goal.setUser(user);
        goal.setGoalName(request.getGoalName());
        goal.setTargetAmount(request.getTargetAmount());
        goal.setSavedAmount(request.getSavedAmount() == null ? BigDecimal.ZERO : request.getSavedAmount());
        goal.setDeadline(request.getDeadline());

        Goal saved = goalRepository.save(goal);
        activityService.log(user, "GOAL_CREATED", "Created goal " + goal.getGoalName());
        return saved;
    }

    public Goal updateSavings(User user, Long goalId, BigDecimal savedAmount) {
        Long resolvedGoalId = Objects.requireNonNull(goalId, "Goal id is required");
        Goal goal = goalRepository.findById(resolvedGoalId)
            .orElseThrow(() -> new IllegalArgumentException("Goal not found"));

        if (!goal.getUser().getId().equals(user.getId())) {
            throw new IllegalArgumentException("Goal does not belong to current user");
        }

        goal.setSavedAmount(savedAmount);
        Goal saved = goalRepository.save(goal);

        if (goal.getTargetAmount() != null && savedAmount.compareTo(goal.getTargetAmount()) >= 0) {
            activityService.log(user, "GOAL_REACHED", "Reached goal " + goal.getGoalName());
        } else {
            activityService.log(user, "GOAL_PROGRESS", "Updated progress on " + goal.getGoalName());
        }

        return saved;
    }
}
