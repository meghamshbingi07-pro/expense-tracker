package com.expensetracker.controller;

import java.util.List;
import java.math.BigDecimal;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.expensetracker.model.Budget;
import com.expensetracker.model.User;
import com.expensetracker.service.BudgetService;
import com.expensetracker.service.CurrentUserService;

@RestController
@RequestMapping({"/api/budget", "/api/budgets"})
public class BudgetController {

    private final BudgetService budgetService;
    private final CurrentUserService currentUserService;

    public BudgetController(BudgetService budgetService, CurrentUserService currentUserService) {
        this.budgetService = budgetService;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    public List<Budget> getBudgets(Authentication authentication) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        return budgetService.getAllForUser(user.getId());
    }

    @PostMapping
    public Budget saveBudget(Authentication authentication, @RequestBody BudgetPayload request) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        Budget budget = new Budget();
        budget.setCategory(request.getCategory());
        budget.setLimitAmount(request.getLimitAmount());
        budget.setMonth(request.getMonth());
        return budgetService.upsert(user, budget);
    }

    public static class BudgetPayload {
        private String category;
        private BigDecimal limitAmount;
        private String month;

        public String getCategory() {
            return category;
        }

        public void setCategory(String category) {
            this.category = category;
        }

        public BigDecimal getLimitAmount() {
            return limitAmount;
        }

        public void setLimitAmount(BigDecimal limitAmount) {
            this.limitAmount = limitAmount;
        }

        public String getMonth() {
            return month;
        }

        public void setMonth(String month) {
            this.month = month;
        }
    }
}
