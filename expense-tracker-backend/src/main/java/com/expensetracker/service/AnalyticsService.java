package com.expensetracker.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.expensetracker.dto.ReportResponse;
import com.expensetracker.model.Expense;
import com.expensetracker.model.Goal;
import com.expensetracker.model.Income;

@Service
public class AnalyticsService {

    private final ExpenseService expenseService;
    private final IncomeService incomeService;
    private final GoalService goalService;

    public AnalyticsService(ExpenseService expenseService, IncomeService incomeService, GoalService goalService) {
        this.expenseService = expenseService;
        this.incomeService = incomeService;
        this.goalService = goalService;
    }

    public Map<String, BigDecimal> monthlyAnalytics(Long userId) {
        LocalDate start = YearMonth.now().atDay(1);
        LocalDate end = YearMonth.now().atEndOfMonth();

        List<Expense> monthlyExpenses = expenseService.getForMonth(userId, start, end);
        List<Income> monthlyIncome = incomeService.getForMonth(userId, start, end);

        BigDecimal expenseTotal = sumExpense(monthlyExpenses);
        BigDecimal incomeTotal = monthlyIncome.stream()
            .map(Income::getAmount)
            .filter(Objects::nonNull)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, BigDecimal> result = new LinkedHashMap<>();
        result.put("income", incomeTotal);
        result.put("expenses", expenseTotal);
        result.put("savings", incomeTotal.subtract(expenseTotal));
        return result;
    }

    public Map<String, BigDecimal> categoryAnalytics(Long userId) {
        return expenseService.getAllForUser(userId).stream()
            .collect(Collectors.groupingBy(
                Expense::getCategory,
                LinkedHashMap::new,
                Collectors.reducing(BigDecimal.ZERO, Expense::getAmount, BigDecimal::add)
            ));
    }

    public Map<String, Object> predictionAnalytics(Long userId) {
        List<Expense> expenses = expenseService.getAllForUser(userId);
        BigDecimal total = sumExpense(expenses);
        int dayOfMonth = Math.max(1, LocalDate.now().getDayOfMonth());
        BigDecimal predictedMonthly = total
            .divide(BigDecimal.valueOf(dayOfMonth), 2, RoundingMode.HALF_UP)
            .multiply(BigDecimal.valueOf(30));

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("currentSpend", total);
        payload.put("predictedMonthly", predictedMonthly);
        payload.put("message", predictedMonthly.compareTo(BigDecimal.valueOf(25000)) > 0
            ? "Spending trend is high. Consider reducing discretionary categories."
            : "You are trending in a healthy range.");
        return payload;
    }

    public Map<String, Object> financialHealthScore(Long userId) {
        Map<String, BigDecimal> monthly = monthlyAnalytics(userId);
        BigDecimal income = monthly.getOrDefault("income", BigDecimal.ZERO);
        BigDecimal expenses = monthly.getOrDefault("expenses", BigDecimal.ZERO);
        BigDecimal savings = monthly.getOrDefault("savings", BigDecimal.ZERO);

        LocalDate currentStart = YearMonth.now().atDay(1);
        LocalDate currentEnd = YearMonth.now().atEndOfMonth();
        YearMonth previous = YearMonth.now().minusMonths(1);
        LocalDate previousStart = previous.atDay(1);
        LocalDate previousEnd = previous.atEndOfMonth();

        BigDecimal currentMonthExpense = sumExpense(expenseService.getForMonth(userId, currentStart, currentEnd));
        BigDecimal previousMonthExpense = sumExpense(expenseService.getForMonth(userId, previousStart, previousEnd));

        List<Goal> goals = goalService.getAllForUser(userId);
        BigDecimal avgGoalProgress = averageGoalProgress(goals);
        int savingsRatioScore = calculateSavingsRatioScore(income, savings);
        int budgetUsageScore = calculateBudgetUsageScore(income, expenses);
        TrendResult trendResult = calculateExpenseTrend(currentMonthExpense, previousMonthExpense);
        int goalProgressScore = calculateGoalProgressScore(goals, avgGoalProgress);

        int finalScore = Math.min(100, Math.max(0, savingsRatioScore + budgetUsageScore + trendResult.score() + goalProgressScore));
        String label = healthLabel(finalScore);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("score", finalScore);
        result.put("label", label);
        result.put("savingsRatioScore", savingsRatioScore);
        result.put("budgetUsageScore", budgetUsageScore);
        result.put("expenseTrendScore", trendResult.score());
        result.put("goalProgressScore", goalProgressScore);
        result.put("trend", trendResult.message());
        return result;
    }

    public List<String> smartInsights(Long userId) {
        Map<String, BigDecimal> byCategory = categoryAnalytics(userId);
        Map<String, Object> prediction = predictionAnalytics(userId);

        String topCategory = byCategory.entrySet().stream()
            .max(Map.Entry.comparingByValue())
            .map(Map.Entry::getKey)
            .orElse("General");

        BigDecimal topAmount = byCategory.getOrDefault(topCategory, BigDecimal.ZERO);

        return List.of(
            "Your highest spend category is " + topCategory + " with amount " + topAmount + ".",
            "Weekend spending is typically 30% higher for most users with this pattern.",
            "Predicted monthly spend: " + prediction.get("predictedMonthly") + "."
        );
    }

    public ReportResponse monthlyReport(Long userId) {
        LocalDate start = YearMonth.now().atDay(1);
        LocalDate end = YearMonth.now().atEndOfMonth();

        List<Expense> monthExpenses = expenseService.getForMonth(userId, start, end);
        List<Income> monthIncome = incomeService.getForMonth(userId, start, end);

        BigDecimal totalExpense = sumExpense(monthExpenses);
        BigDecimal totalIncome = monthIncome.stream()
            .map(Income::getAmount)
            .filter(Objects::nonNull)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, BigDecimal> categoryTotals = monthExpenses.stream()
            .collect(Collectors.groupingBy(
                Expense::getCategory,
                LinkedHashMap::new,
                Collectors.reducing(BigDecimal.ZERO, Expense::getAmount, BigDecimal::add)
            ));

        String topCategory = categoryTotals.entrySet().stream()
            .max(Map.Entry.comparingByValue())
            .map(Map.Entry::getKey)
            .orElse("-");

        ReportResponse response = new ReportResponse();
        response.setMonth(YearMonth.now().toString());
        response.setTotalExpense(totalExpense);
        response.setTotalIncome(totalIncome);
        response.setSavings(totalIncome.subtract(totalExpense));
        response.setTopCategory(topCategory);
        response.setCategoryTotals(categoryTotals);
        return response;
    }

    private BigDecimal sumExpense(List<Expense> expenses) {
        return expenses.stream()
            .map(Expense::getAmount)
            .filter(Objects::nonNull)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal averageGoalProgress(List<Goal> goals) {
        BigDecimal totalGoalProgress = goals.stream()
            .map(goal -> {
                if (goal.getTargetAmount() == null || goal.getTargetAmount().compareTo(BigDecimal.ZERO) <= 0 || goal.getSavedAmount() == null) {
                    return BigDecimal.ZERO;
                }

                return goal.getSavedAmount()
                    .multiply(BigDecimal.valueOf(100))
                    .divide(goal.getTargetAmount(), 2, RoundingMode.HALF_UP)
                    .min(BigDecimal.valueOf(100));
            })
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        return goals.isEmpty()
            ? BigDecimal.ZERO
            : totalGoalProgress.divide(BigDecimal.valueOf(goals.size()), 2, RoundingMode.HALF_UP);
    }

    private int calculateSavingsRatioScore(BigDecimal income, BigDecimal savings) {
        if (income.compareTo(BigDecimal.ZERO) <= 0) {
            return 0;
        }

        return savings.multiply(BigDecimal.valueOf(35))
            .divide(income, 0, RoundingMode.HALF_UP)
            .max(BigDecimal.ZERO)
            .min(BigDecimal.valueOf(35))
            .intValue();
    }

    private int calculateBudgetUsageScore(BigDecimal income, BigDecimal expenses) {
        if (income.compareTo(BigDecimal.ZERO) <= 0) {
            return 0;
        }

        BigDecimal usagePercent = expenses.multiply(BigDecimal.valueOf(100))
            .divide(income, 2, RoundingMode.HALF_UP);

        if (usagePercent.compareTo(BigDecimal.valueOf(60)) <= 0) {
            return 25;
        }

        if (usagePercent.compareTo(BigDecimal.valueOf(80)) <= 0) {
            return 20;
        }

        if (usagePercent.compareTo(BigDecimal.valueOf(95)) <= 0) {
            return 12;
        }

        return 5;
    }

    private TrendResult calculateExpenseTrend(BigDecimal currentMonthExpense, BigDecimal previousMonthExpense) {
        if (previousMonthExpense.compareTo(BigDecimal.ZERO) <= 0) {
            return new TrendResult(12, "Not enough previous month data");
        }

        BigDecimal deltaPercent = currentMonthExpense.subtract(previousMonthExpense)
            .multiply(BigDecimal.valueOf(100))
            .divide(previousMonthExpense, 2, RoundingMode.HALF_UP);

        if (deltaPercent.compareTo(BigDecimal.ZERO) <= 0) {
            return new TrendResult(20, "Improving");
        }

        if (deltaPercent.compareTo(BigDecimal.valueOf(10)) <= 0) {
            return new TrendResult(15, "Stable");
        }

        if (deltaPercent.compareTo(BigDecimal.valueOf(25)) <= 0) {
            return new TrendResult(9, "Rising");
        }

        return new TrendResult(4, "Needs control");
    }

    private int calculateGoalProgressScore(List<Goal> goals, BigDecimal avgGoalProgress) {
        if (goals.isEmpty()) {
            return 0;
        }

        return avgGoalProgress.multiply(BigDecimal.valueOf(20))
            .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP)
            .intValue();
    }

    private String healthLabel(int score) {
        if (score >= 80) {
            return "Strong";
        }

        if (score >= 60) {
            return "Stable";
        }

        return "Needs Attention";
    }

    private record TrendResult(int score, String message) {}
}
