package com.expensetracker.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import com.expensetracker.dto.ExpenseRequest;
import com.expensetracker.model.RecurringExpense;
import com.expensetracker.model.RecurringFrequency;
import com.expensetracker.repository.RecurringExpenseRepository;

@Service
public class RecurringExpenseService {

    private final RecurringExpenseRepository recurringExpenseRepository;
    private final ExpenseService expenseService;
    private final ActivityService activityService;

    public RecurringExpenseService(
        RecurringExpenseRepository recurringExpenseRepository,
        ExpenseService expenseService,
        ActivityService activityService
    ) {
        this.recurringExpenseRepository = recurringExpenseRepository;
        this.expenseService = expenseService;
        this.activityService = activityService;
    }

    public List<RecurringExpense> getAll() {
        return recurringExpenseRepository.findAll();
    }

    public RecurringExpense create(RecurringExpense recurringExpense) {
        return recurringExpenseRepository.save(Objects.requireNonNull(recurringExpense, "Recurring expense is required"));
    }

    @Scheduled(cron = "0 0 0 * * ?")
    public void processRecurringExpenses() {
        LocalDate today = LocalDate.now();
        List<RecurringExpense> dueExpenses = recurringExpenseRepository.findByNextDateLessThanEqual(today);

        for (RecurringExpense recurring : dueExpenses) {
            ExpenseRequest request = new ExpenseRequest();
            request.setAmount(recurring.getAmount() == null ? BigDecimal.ZERO : recurring.getAmount());
            request.setCategory(recurring.getCategory() == null ? "Bills" : recurring.getCategory());
            request.setDescription(recurring.getDescription() == null ? recurring.getName() : recurring.getDescription());
            request.setDate(today);
            request.setPaymentMethod(recurring.getPaymentMethod());
            request.setTag(recurring.getTag());

            expenseService.createExpense(recurring.getUser(), request);
            recurring.setNextDate(nextDate(recurring.getNextDate(), recurring.getFrequency()));
            recurringExpenseRepository.save(recurring);
            activityService.log(recurring.getUser(), "RECURRING_BILL", "Recurring bill auto-added: " + recurring.getName());
        }
    }

    private LocalDate nextDate(LocalDate current, RecurringFrequency frequency) {
        if (current == null) {
            current = LocalDate.now();
        }

        if (frequency == RecurringFrequency.DAILY) {
            return current.plusDays(1);
        }

        if (frequency == RecurringFrequency.WEEKLY) {
            return current.plusWeeks(1);
        }

        return current.plusMonths(1);
    }
}
