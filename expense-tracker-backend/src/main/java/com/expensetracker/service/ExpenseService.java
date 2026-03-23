package com.expensetracker.service;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;

import com.expensetracker.dto.ExpenseRequest;
import com.expensetracker.model.Expense;
import com.expensetracker.model.User;
import com.expensetracker.repository.ExpenseRepository;

@Service
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final ActivityService activityService;

    public ExpenseService(ExpenseRepository expenseRepository, ActivityService activityService) {
        this.expenseRepository = expenseRepository;
        this.activityService = activityService;
    }

    public List<Expense> getAllForUser(Long userId) {
        return expenseRepository.findByUserIdOrderByDateDesc(userId);
    }

    public List<Expense> getAllExpenses(Long userId) {
        return getAllForUser(userId);
    }

    public Expense createExpense(User user, ExpenseRequest request) {
        Expense expense = new Expense();
        applyRequest(expense, request);
        expense.setUser(user);

        Expense saved = expenseRepository.save(expense);
        activityService.log(user, "EXPENSE_ADDED", "Added " + request.getAmount() + " in " + request.getCategory());
        return saved;
    }

    public Expense saveExpense(User user, ExpenseRequest request) {
        return createExpense(user, request);
    }

    public Expense updateExpense(User user, Long id, ExpenseRequest request) {
        Long expenseId = Objects.requireNonNull(id, "Expense id is required");
        Expense expense = expenseRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Expense not found"));

        if (!expense.getUser().getId().equals(user.getId())) {
            throw new IllegalArgumentException("Expense does not belong to current user");
        }

        applyRequest(expense, request);
        Expense updated = expenseRepository.save(expense);
        activityService.log(user, "EXPENSE_UPDATED", "Updated expense id " + expenseId);
        return updated;
    }

    public void deleteExpense(User user, Long id) {
        Long expenseId = Objects.requireNonNull(id, "Expense id is required");
        Expense expense = expenseRepository.findById(expenseId)
            .orElseThrow(() -> new IllegalArgumentException("Expense not found"));

        if (!expense.getUser().getId().equals(user.getId())) {
            throw new IllegalArgumentException("Expense does not belong to current user");
        }

        expenseRepository.delete(expense);
        activityService.log(user, "EXPENSE_DELETED", "Deleted expense id " + expenseId);
    }

    public List<Expense> getForMonth(Long userId, LocalDate start, LocalDate end) {
        return expenseRepository.findByUserIdAndDateBetween(userId, start, end);
    }

    private void applyRequest(Expense expense, ExpenseRequest request) {
        expense.setAmount(request.getAmount());
        expense.setCategory(request.getCategory());
        expense.setDescription(request.getDescription());
        expense.setDate(request.getDate());
        expense.setPaymentMethod(request.getPaymentMethod());
        expense.setTag(request.getTag());
    }
}
