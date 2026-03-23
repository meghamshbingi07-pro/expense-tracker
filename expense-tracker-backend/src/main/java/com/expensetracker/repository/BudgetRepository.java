package com.expensetracker.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.expensetracker.model.Budget;

public interface BudgetRepository extends JpaRepository<Budget, Long> {
    List<Budget> findByUserIdOrderByMonthDesc(Long userId);

    Optional<Budget> findByUserIdAndCategoryAndMonth(Long userId, String category, String month);
}
