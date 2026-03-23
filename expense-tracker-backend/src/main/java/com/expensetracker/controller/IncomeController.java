package com.expensetracker.controller;

import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.expensetracker.dto.CreateIncomeRequest;
import com.expensetracker.model.Income;
import com.expensetracker.model.User;
import com.expensetracker.service.CurrentUserService;
import com.expensetracker.service.IncomeService;

@RestController
@RequestMapping("/api/income")
public class IncomeController {

	private final IncomeService incomeService;
	private final CurrentUserService currentUserService;

	public IncomeController(IncomeService incomeService, CurrentUserService currentUserService) {
		this.incomeService = incomeService;
		this.currentUserService = currentUserService;
	}

	@GetMapping
	public List<Income> getIncome(Authentication authentication) {
		User user = currentUserService.getAuthenticatedUser(authentication);
		return incomeService.getAllForUser(user.getId());
	}

	@PostMapping
	@SuppressWarnings("unused")
	public Income addIncome(Authentication authentication, @RequestBody CreateIncomeRequest incomeRequest) {
		User user = currentUserService.getAuthenticatedUser(authentication);
		Income income = new Income();
		income.setAmount(incomeRequest.getAmount());
		income.setSource(incomeRequest.getSource());
		income.setDate(incomeRequest.getDate());
		return incomeService.create(user, income);
	}
}
