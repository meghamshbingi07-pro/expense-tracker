package com.expensetracker.controller;

import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.expensetracker.dto.ExpenseRequest;
import com.expensetracker.model.Expense;
import com.expensetracker.model.User;
import com.expensetracker.service.CurrentUserService;
import com.expensetracker.service.ExpenseService;

@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;
    private final CurrentUserService currentUserService;

    public ExpenseController(ExpenseService expenseService, CurrentUserService currentUserService) {
        this.expenseService = expenseService;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    public List<Expense> getExpenses(Authentication authentication) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        return expenseService.getAllExpenses(user.getId());
    }

    @PostMapping
    public Expense addExpense(Authentication authentication, @RequestBody ExpenseRequest request) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        return expenseService.saveExpense(user, request);
    }

    @PutMapping("/{id}")
    public Expense updateExpense(Authentication authentication, @PathVariable Long id, @RequestBody ExpenseRequest request) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        return expenseService.updateExpense(user, id, request);
    }

    @DeleteMapping("/{id}")
    public void deleteExpense(Authentication authentication, @PathVariable Long id) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        expenseService.deleteExpense(user, id);
    }
}
