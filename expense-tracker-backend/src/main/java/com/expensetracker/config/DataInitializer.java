package com.expensetracker.config;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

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
import com.expensetracker.repository.UserRepository;

@Component
public class DataInitializer implements CommandLineRunner {
    private static final String TAG_FIXED = "fixed";
    private static final String TAG_DAILY = "daily";
    private static final String CATEGORY_EDUCATION = "Education";
    private static final String CATEGORY_TRANSPORT = "Transport";
    private static final String CATEGORY_ENTERTAINMENT = "Entertainment";
    private static final String AMOUNT_6000 = "6000.00";

    private final UserRepository userRepository;
    private final ExpenseRepository expenseRepository;
    private final IncomeRepository incomeRepository;
    private final BudgetRepository budgetRepository;
    private final GoalRepository goalRepository;

    public DataInitializer(
        UserRepository userRepository,
        ExpenseRepository expenseRepository,
        IncomeRepository incomeRepository,
        BudgetRepository budgetRepository,
        GoalRepository goalRepository
    ) {
        this.userRepository = userRepository;
        this.expenseRepository = expenseRepository;
        this.incomeRepository = incomeRepository;
        this.budgetRepository = budgetRepository;
        this.goalRepository = goalRepository;
    }

    @Override
    public void run(String... args) {
        Optional<User> existingUser = userRepository.findByEmail("demo@example.com");
        if (existingUser.isPresent()) {
            return;
        }

        User demoUser = new User();
        demoUser.setName("Priya Student");
        demoUser.setEmail("demo@example.com");
        demoUser.setPassword("$2a$10$slYQmyNdGzin7olVN3p5/.r6Bg6Fo/FvJEzRyMOBvhWmljJ3Vxxtu");
        demoUser.setRole("ROLE_USER");
        User savedUser = userRepository.save(demoUser);

        LocalDate today = LocalDate.now();
        String monthStr = today.toString().substring(0, 7);

        Expense hostelRent = new Expense();
        hostelRent.setUser(savedUser);
        hostelRent.setAmount(new BigDecimal("5000.00"));
        hostelRent.setCategory("Rent");
        hostelRent.setDescription("Hostel monthly rent");
        hostelRent.setDate(today.withDayOfMonth(1));
        hostelRent.setPaymentMethod(PaymentMethod.BANK_TRANSFER);
        hostelRent.setTag(TAG_FIXED);
        expenseRepository.save(hostelRent);

        Expense breakfast = new Expense();
        breakfast.setUser(savedUser);
        breakfast.setAmount(new BigDecimal("120.00"));
        breakfast.setCategory("Food");
        breakfast.setDescription("Hostel canteen breakfast");
        breakfast.setDate(today.minusDays(2));
        breakfast.setPaymentMethod(PaymentMethod.CASH);
        breakfast.setTag(TAG_DAILY);
        expenseRepository.save(breakfast);

        Expense lunch = new Expense();
        lunch.setUser(savedUser);
        lunch.setAmount(new BigDecimal("200.00"));
        lunch.setCategory("Food");
        lunch.setDescription("College canteen lunch");
        lunch.setDate(today.minusDays(1));
        lunch.setPaymentMethod(PaymentMethod.UPI);
        lunch.setTag(TAG_DAILY);
        expenseRepository.save(lunch);

        Expense cafeMorning = new Expense();
        cafeMorning.setUser(savedUser);
        cafeMorning.setAmount(new BigDecimal("85.00"));
        cafeMorning.setCategory("Food");
        cafeMorning.setDescription("Coffee and snack");
        cafeMorning.setDate(today.minusDays(3));
        cafeMorning.setPaymentMethod(PaymentMethod.CASH);
        cafeMorning.setTag(TAG_DAILY);
        expenseRepository.save(cafeMorning);

        Expense textbooks = new Expense();
        textbooks.setUser(savedUser);
        textbooks.setAmount(new BigDecimal("1500.00"));
        textbooks.setCategory(CATEGORY_EDUCATION);
        textbooks.setDescription("Semester textbooks");
        textbooks.setDate(today.minusDays(8));
        textbooks.setPaymentMethod(PaymentMethod.CARD);
        textbooks.setTag("study");
        expenseRepository.save(textbooks);

        Expense notesAndPrints = new Expense();
        notesAndPrints.setUser(savedUser);
        notesAndPrints.setAmount(new BigDecimal("350.00"));
        notesAndPrints.setCategory(CATEGORY_EDUCATION);
        notesAndPrints.setDescription("Lecture notes printouts");
        notesAndPrints.setDate(today.minusDays(5));
        notesAndPrints.setPaymentMethod(PaymentMethod.CASH);
        notesAndPrints.setTag("study");
        expenseRepository.save(notesAndPrints);

        Expense busPass = new Expense();
        busPass.setUser(savedUser);
        busPass.setAmount(new BigDecimal("400.00"));
        busPass.setCategory(CATEGORY_TRANSPORT);
        busPass.setDescription("Monthly bus pass");
        busPass.setDate(today.withDayOfMonth(5));
        busPass.setPaymentMethod(PaymentMethod.CASH);
        busPass.setTag(TAG_FIXED);
        expenseRepository.save(busPass);

        Expense autoRide = new Expense();
        autoRide.setUser(savedUser);
        autoRide.setAmount(new BigDecimal("150.00"));
        autoRide.setCategory(CATEGORY_TRANSPORT);
        autoRide.setDescription("Auto rides to college");
        autoRide.setDate(today.minusDays(4));
        autoRide.setPaymentMethod(PaymentMethod.CASH);
        autoRide.setTag("travel");
        expenseRepository.save(autoRide);

        Expense mobileRecharge = new Expense();
        mobileRecharge.setUser(savedUser);
        mobileRecharge.setAmount(new BigDecimal("199.00"));
        mobileRecharge.setCategory("Phone & Data");
        mobileRecharge.setDescription("Mobile recharge");
        mobileRecharge.setDate(today.minusDays(6));
        mobileRecharge.setPaymentMethod(PaymentMethod.UPI);
        mobileRecharge.setTag(TAG_FIXED);
        expenseRepository.save(mobileRecharge);

        Expense movieTickets = new Expense();
        movieTickets.setUser(savedUser);
        movieTickets.setAmount(new BigDecimal("500.00"));
        movieTickets.setCategory(CATEGORY_ENTERTAINMENT);
        movieTickets.setDescription("Movie with friends");
        movieTickets.setDate(today.minusDays(9));
        movieTickets.setPaymentMethod(PaymentMethod.CARD);
        movieTickets.setTag("fun");
        expenseRepository.save(movieTickets);

        Expense gaming = new Expense();
        gaming.setUser(savedUser);
        gaming.setAmount(new BigDecimal("499.00"));
        gaming.setCategory(CATEGORY_ENTERTAINMENT);
        gaming.setDescription("Game subscription 3 months");
        gaming.setDate(today.minusDays(7));
        gaming.setPaymentMethod(PaymentMethod.UPI);
        gaming.setTag("subscription");
        expenseRepository.save(gaming);

        Expense laundry = new Expense();
        laundry.setUser(savedUser);
        laundry.setAmount(new BigDecimal("250.00"));
        laundry.setCategory("Personal Care");
        laundry.setDescription("Laundry and dry cleaning");
        laundry.setDate(today.minusDays(10));
        laundry.setPaymentMethod(PaymentMethod.CASH);
        laundry.setTag("monthly");
        expenseRepository.save(laundry);

        Income scholarship = new Income();
        scholarship.setUser(savedUser);
        scholarship.setAmount(new BigDecimal("15000.00"));
        scholarship.setSource("College Scholarship");
        scholarship.setDate(today.withDayOfMonth(1));
        incomeRepository.save(scholarship);

        Income parentalSupport = new Income();
        parentalSupport.setUser(savedUser);
        parentalSupport.setAmount(new BigDecimal("8000.00"));
        parentalSupport.setSource("Parents");
        parentalSupport.setDate(today.minusDays(15));
        incomeRepository.save(parentalSupport);

        Income internship = new Income();
        internship.setUser(savedUser);
        internship.setAmount(new BigDecimal(AMOUNT_6000));
        internship.setSource("Summer Internship");
        internship.setDate(today.minusDays(3));
        incomeRepository.save(internship);

        Budget foodBudget = new Budget();
        foodBudget.setUser(savedUser);
        foodBudget.setCategory("Food");
        foodBudget.setLimitAmount(new BigDecimal(AMOUNT_6000));
        foodBudget.setMonth(monthStr);
        budgetRepository.save(foodBudget);

        Budget educationBudget = new Budget();
        educationBudget.setUser(savedUser);
        educationBudget.setCategory(CATEGORY_EDUCATION);
        educationBudget.setLimitAmount(new BigDecimal("3000.00"));
        educationBudget.setMonth(monthStr);
        budgetRepository.save(educationBudget);

        Budget entertainmentBudget = new Budget();
        entertainmentBudget.setUser(savedUser);
        entertainmentBudget.setCategory(CATEGORY_ENTERTAINMENT);
        entertainmentBudget.setLimitAmount(new BigDecimal("2000.00"));
        entertainmentBudget.setMonth(monthStr);
        budgetRepository.save(entertainmentBudget);

        Budget transportBudget = new Budget();
        transportBudget.setUser(savedUser);
        transportBudget.setCategory(CATEGORY_TRANSPORT);
        transportBudget.setLimitAmount(new BigDecimal("1500.00"));
        transportBudget.setMonth(monthStr);
        budgetRepository.save(transportBudget);

        Goal emergencyFund = new Goal();
        emergencyFund.setUser(savedUser);
        emergencyFund.setGoalName("Emergency Fund");
        emergencyFund.setTargetAmount(new BigDecimal("25000.00"));
        emergencyFund.setSavedAmount(new BigDecimal("8500.00"));
        emergencyFund.setDeadline(today.plusMonths(6));
        goalRepository.save(emergencyFund);

        Goal laptopSavings = new Goal();
        laptopSavings.setUser(savedUser);
        laptopSavings.setGoalName("New Laptop");
        laptopSavings.setTargetAmount(new BigDecimal("80000.00"));
        laptopSavings.setSavedAmount(new BigDecimal("22000.00"));
        laptopSavings.setDeadline(today.plusMonths(12));
        goalRepository.save(laptopSavings);

        Goal summerTrip = new Goal();
        summerTrip.setUser(savedUser);
        summerTrip.setGoalName("Summer Internship Trip");
        summerTrip.setTargetAmount(new BigDecimal("15000.00"));
        summerTrip.setSavedAmount(new BigDecimal(AMOUNT_6000));
        summerTrip.setDeadline(today.plusMonths(4));
        goalRepository.save(summerTrip);

        Goal certificationCourse = new Goal();
        certificationCourse.setUser(savedUser);
        certificationCourse.setGoalName("Online Certification Course");
        certificationCourse.setTargetAmount(new BigDecimal("12000.00"));
        certificationCourse.setSavedAmount(new BigDecimal("5000.00"));
        certificationCourse.setDeadline(today.plusMonths(3));
        goalRepository.save(certificationCourse);
    }
}
