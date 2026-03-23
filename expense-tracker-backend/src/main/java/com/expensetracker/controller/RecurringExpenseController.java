package com.expensetracker.controller;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.expensetracker.model.PaymentMethod;
import com.expensetracker.model.RecurringExpense;
import com.expensetracker.model.RecurringFrequency;
import com.expensetracker.model.User;
import com.expensetracker.service.CurrentUserService;
import com.expensetracker.service.RecurringExpenseService;

@RestController
@RequestMapping("/api/recurring-expenses")
public class RecurringExpenseController {

    private final RecurringExpenseService recurringExpenseService;
    private final CurrentUserService currentUserService;

    public RecurringExpenseController(RecurringExpenseService recurringExpenseService, CurrentUserService currentUserService) {
        this.recurringExpenseService = recurringExpenseService;
        this.currentUserService = currentUserService;
    }

    @GetMapping
    public List<RecurringExpense> getAll() {
        return recurringExpenseService.getAll();
    }

    @PostMapping
    public RecurringExpense create(Authentication authentication, @RequestBody CreateRecurringExpenseRequest request) {
        User user = currentUserService.getAuthenticatedUser(authentication);
        RecurringExpense recurringExpense = new RecurringExpense();
        recurringExpense.setUser(user);
        recurringExpense.setName(request.getName());
        recurringExpense.setAmount(request.getAmount());
        recurringExpense.setFrequency(request.getFrequency());
        recurringExpense.setNextDate(request.getNextDate());
        recurringExpense.setCategory(request.getCategory());
        recurringExpense.setDescription(request.getDescription());
        recurringExpense.setPaymentMethod(request.getPaymentMethod());
        recurringExpense.setTag(request.getTag());
        return recurringExpenseService.create(recurringExpense);
    }

    public static class CreateRecurringExpenseRequest {
        private String name;
        private BigDecimal amount;
        private RecurringFrequency frequency;
        private LocalDate nextDate;
        private String category;
        private String description;
        private PaymentMethod paymentMethod;
        private String tag;

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public BigDecimal getAmount() {
            return amount;
        }

        public void setAmount(BigDecimal amount) {
            this.amount = amount;
        }

        public RecurringFrequency getFrequency() {
            return frequency;
        }

        public void setFrequency(RecurringFrequency frequency) {
            this.frequency = frequency;
        }

        public LocalDate getNextDate() {
            return nextDate;
        }

        public void setNextDate(LocalDate nextDate) {
            this.nextDate = nextDate;
        }

        public String getCategory() {
            return category;
        }

        public void setCategory(String category) {
            this.category = category;
        }

        public String getDescription() {
            return description;
        }

        public void setDescription(String description) {
            this.description = description;
        }

        public PaymentMethod getPaymentMethod() {
            return paymentMethod;
        }

        public void setPaymentMethod(PaymentMethod paymentMethod) {
            this.paymentMethod = paymentMethod;
        }

        public String getTag() {
            return tag;
        }

        public void setTag(String tag) {
            this.tag = tag;
        }
    }
}
