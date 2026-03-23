package com.expensetracker.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Service;

import com.expensetracker.model.Income;
import com.expensetracker.model.User;
import com.expensetracker.repository.IncomeRepository;

@Service
public class IncomeService {

    private final IncomeRepository incomeRepository;
    private final ActivityService activityService;

    public IncomeService(IncomeRepository incomeRepository, ActivityService activityService) {
        this.incomeRepository = incomeRepository;
        this.activityService = activityService;
    }

    public List<Income> getAllForUser(Long userId) {
        return incomeRepository.findByUserIdOrderByDateDesc(userId);
    }

    public Income create(User user, Income incomeRequest) {
        Income income = new Income();
        income.setUser(user);
        income.setAmount(incomeRequest.getAmount());
        income.setSource(incomeRequest.getSource());
        income.setDate(incomeRequest.getDate());

        Income saved = incomeRepository.save(income);
        activityService.log(user, "INCOME_ADDED", "Added income " + incomeRequest.getAmount() + " from " + incomeRequest.getSource());
        return saved;
    }

    public List<Income> getForMonth(Long userId, LocalDate start, LocalDate end) {
        return incomeRepository.findByUserIdAndDateBetween(userId, start, end);
    }
}
