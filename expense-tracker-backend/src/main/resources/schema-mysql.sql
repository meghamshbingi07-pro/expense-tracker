-- MySQL bootstrap schema for Expense Tracker
-- Run this script manually when using a fresh MySQL database.

CREATE TABLE IF NOT EXISTS users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(120),
    email VARCHAR(180) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS expenses (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    amount DOUBLE,
    category VARCHAR(50),
    description VARCHAR(255),
    date DATE,
    payment_method VARCHAR(30),
    tag VARCHAR(100),
    CONSTRAINT fk_expense_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS income (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    source VARCHAR(100),
    amount DOUBLE,
    date DATE,
    CONSTRAINT fk_income_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS goals (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    goal_name VARCHAR(150),
    target_amount DOUBLE,
    saved_amount DOUBLE,
    deadline DATE,
    CONSTRAINT fk_goal_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS recurring_expenses (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    name VARCHAR(120),
    amount DOUBLE,
    frequency VARCHAR(20),
    next_date DATE,
    category VARCHAR(50),
    description VARCHAR(255),
    payment_method VARCHAR(30),
    tag VARCHAR(100),
    CONSTRAINT fk_recurring_user FOREIGN KEY (user_id) REFERENCES users(id)
);
