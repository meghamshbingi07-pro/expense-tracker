package com.expensetracker.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.expensetracker.model.Budget;
import com.expensetracker.model.Expense;
import com.expensetracker.model.Goal;
import com.expensetracker.model.Income;
import com.expensetracker.model.PaymentMethod;
import com.expensetracker.model.User;
import com.expensetracker.repository.BudgetRepository;
import com.expensetracker.repository.ExpenseRepository;
import com.expensetracker.repository.GoalRepository;
import com.expensetracker.repository.IncomeRepository;

@Service
@SuppressWarnings("java:S1220")
public class SampleDataService {
    private static final String TAG_FIXED = "fixed";
    private static final String TAG_DAILY = "daily";
    private static final String CATEGORY_EDUCATION = "Education";
    private static final String CATEGORY_TRANSPORT = "Transport";
    private static final String CATEGORY_ENTERTAINMENT = "Entertainment";
    private static final String AMOUNT_6000 = "6000.00";

    private final ExpenseRepository expenseRepository;
    private final IncomeRepository incomeRepository;
    private final BudgetRepository budgetRepository;
    private final GoalRepository goalRepository;

    public SampleDataService(
        ExpenseRepository expenseRepository,
        IncomeRepository incomeRepository,
        BudgetRepository budgetRepository,
        GoalRepository goalRepository
    ) {
        this.expenseRepository = expenseRepository;
        this.incomeRepository = incomeRepository;
        this.budgetRepository = budgetRepository;
        this.goalRepository = goalRepository;
    }

    public Map<String, Object> seedForUserIfEmpty(User user) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("seeded", false);

        boolean hasAnyData = !expenseRepository.findByUserIdOrderByDateDesc(user.getId()).isEmpty()
            || !incomeRepository.findByUserIdOrderByDateDesc(user.getId()).isEmpty()
            || !budgetRepository.findByUserIdOrderByMonthDesc(user.getId()).isEmpty()
            || !goalRepository.findByUserIdOrderByDeadlineAsc(user.getId()).isEmpty();

        if (hasAnyData) {
            result.put("message", "User already has data");
            return result;
        }

        LocalDate today = LocalDate.now();
        String monthStr = today.toString().substring(0, 7);

        List<Expense> expenses = List.of(
            expense(user, "5000.00", "Rent", "Hostel monthly rent", today.withDayOfMonth(1), PaymentMethod.BANK_TRANSFER, TAG_FIXED),
            expense(user, "120.00", "Food", "Hostel canteen breakfast", today.minusDays(2), PaymentMethod.CASH, TAG_DAILY),
            expense(user, "200.00", "Food", "College canteen lunch", today.minusDays(1), PaymentMethod.UPI, TAG_DAILY),
            expense(user, "85.00", "Food", "Coffee and snack", today.minusDays(3), PaymentMethod.CASH, TAG_DAILY),
            expense(user, "1500.00", CATEGORY_EDUCATION, "Semester textbooks", today.minusDays(8), PaymentMethod.CARD, "study"),
            expense(user, "350.00", CATEGORY_EDUCATION, "Lecture notes printouts", today.minusDays(5), PaymentMethod.CASH, "study"),
            expense(user, "400.00", CATEGORY_TRANSPORT, "Monthly bus pass", today.withDayOfMonth(5), PaymentMethod.CASH, TAG_FIXED),
            expense(user, "150.00", CATEGORY_TRANSPORT, "Auto rides to college", today.minusDays(4), PaymentMethod.CASH, "travel"),
            expense(user, "199.00", "Phone & Data", "Mobile recharge", today.minusDays(6), PaymentMethod.UPI, TAG_FIXED),
            expense(user, "500.00", CATEGORY_ENTERTAINMENT, "Movie with friends", today.minusDays(9), PaymentMethod.CARD, "fun"),
            expense(user, "499.00", CATEGORY_ENTERTAINMENT, "Game subscription 3 months", today.minusDays(7), PaymentMethod.UPI, "subscription"),
            expense(user, "250.00", "Personal Care", "Laundry and dry cleaning", today.minusDays(10), PaymentMethod.CASH, "monthly")
        );
        expenses.forEach(expenseRepository::save);

        List<Income> incomes = List.of(
            income(user, "15000.00", "College Scholarship", today.withDayOfMonth(1)),
            income(user, "8000.00", "Parents", today.minusDays(15)),
            income(user, AMOUNT_6000, "Summer Internship", today.minusDays(3))
        );
        incomes.forEach(incomeRepository::save);

        List<Budget> budgets = List.of(
            budget(user, "Food", AMOUNT_6000, monthStr),
            budget(user, CATEGORY_EDUCATION, "3000.00", monthStr),
            budget(user, CATEGORY_ENTERTAINMENT, "2000.00", monthStr),
            budget(user, CATEGORY_TRANSPORT, "1500.00", monthStr)
        );
        budgets.forEach(budgetRepository::save);

        List<Goal> goals = List.of(
            goal(user, "Emergency Fund", "25000.00", "8500.00", today.plusMonths(6)),
            goal(user, "New Laptop", "80000.00", "22000.00", today.plusMonths(12)),
            goal(user, "Summer Internship Trip", "15000.00", AMOUNT_6000, today.plusMonths(4)),
            goal(user, "Online Certification Course", "12000.00", "5000.00", today.plusMonths(3))
        );
        goals.forEach(goalRepository::save);

        result.put("seeded", true);
        result.put("expenses", expenses.size());
        result.put("incomes", incomes.size());
        result.put("budgets", budgets.size());
        result.put("goals", goals.size());
        return result;
    }

    private Expense expense(User user, String amount, String category, String description, LocalDate date, PaymentMethod method, String tag) {
        Expense expense = new Expense();
        expense.setUser(user);
        expense.setAmount(new BigDecimal(amount));
        expense.setCategory(category);
        expense.setDescription(description);
        expense.setDate(date);
        expense.setPaymentMethod(method);
        expense.setTag(tag);
        return expense;
    }

    private Income income(User user, String amount, String source, LocalDate date) {
        Income income = new Income();
        income.setUser(user);
        income.setAmount(new BigDecimal(amount));
        income.setSource(source);
        income.setDate(date);
        return income;
    }

    private Budget budget(User user, String category, String limitAmount, String month) {
        Budget budget = new Budget();
        budget.setUser(user);
        budget.setCategory(category);
        budget.setLimitAmount(new BigDecimal(limitAmount));
        budget.setMonth(month);
        return budget;
    }

    private Goal goal(User user, String name, String targetAmount, String savedAmount, LocalDate deadline) {
        Goal goal = new Goal();
        goal.setUser(user);
        goal.setGoalName(name);
        goal.setTargetAmount(new BigDecimal(targetAmount));
        goal.setSavedAmount(new BigDecimal(savedAmount));
        goal.setDeadline(deadline);
        return goal;
    }
}