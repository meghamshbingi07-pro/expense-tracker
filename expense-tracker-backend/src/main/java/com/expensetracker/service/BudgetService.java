package com.expensetracker.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.expensetracker.model.Budget;
import com.expensetracker.model.User;
import com.expensetracker.repository.BudgetRepository;

@Service
public class BudgetService {

    private final BudgetRepository budgetRepository;
    private final ActivityService activityService;

    public BudgetService(BudgetRepository budgetRepository, ActivityService activityService) {
        this.budgetRepository = budgetRepository;
        this.activityService = activityService;
    }

    public List<Budget> getAllForUser(Long userId) {
        return budgetRepository.findByUserIdOrderByMonthDesc(userId);
    }

    public Budget upsert(User user, Budget input) {
        Budget budget = budgetRepository
            .findByUserIdAndCategoryAndMonth(user.getId(), input.getCategory(), input.getMonth())
            .orElseGet(Budget::new);

        budget.setUser(user);
        budget.setCategory(input.getCategory());
        budget.setLimitAmount(input.getLimitAmount());
        budget.setMonth(input.getMonth());

        Budget saved = budgetRepository.save(budget);
        activityService.log(user, "BUDGET_UPDATED", "Updated budget for " + input.getCategory());
        return saved;
    }
}
