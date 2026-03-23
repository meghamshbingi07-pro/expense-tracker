const API_BASE = globalThis.expenseAuth?.apiBase() || `http://${globalThis.location.hostname || 'localhost'}:8080/api`;
const EXPENSE_API = `${API_BASE}/expenses`;
const INCOME_API = `${API_BASE}/income`;

const sampleExpenses = [
    {amount: 450, category: 'Food', date: '2026-03-03', description: 'Lunch'},
    {amount: 1200, category: 'Books', date: '2026-03-05', description: 'Course books'},
    {amount: 300, category: 'Transport', date: '2026-03-06', description: 'Metro'},
    {amount: 600, category: 'Entertainment', date: '2026-03-09', description: 'Movie'},
    {amount: 2200, category: 'Rent', date: '2026-03-10', description: 'Hostel share'},
    {amount: 380, category: 'Food', date: '2026-03-12', description: 'Snacks'},
    {amount: 250, category: 'Transport', date: '2026-03-14', description: 'Cab'},
    {amount: 900, category: 'Food', date: '2026-03-17', description: 'Weekend outing'},
    {amount: 700, category: 'Phone & Data', date: '2026-03-18', description: 'Recharge'},
    {amount: 500, category: 'Books', date: '2026-02-20', description: 'Printouts'},
    {amount: 1800, category: 'Rent', date: '2026-02-02', description: 'Hostel share'},
    {amount: 750, category: 'Food', date: '2026-02-07', description: 'Cafe'},
    {amount: 420, category: 'Transport', date: '2026-02-13', description: 'Bus pass'}
];

const sampleIncomes = [
    {amount: 12000, source: 'Parents', date: '2026-03-01'},
    {amount: 6000, source: 'Part-time Work', date: '2026-03-15'},
    {amount: 15000, source: 'Parents', date: '2026-02-01'}
];

let expenses = [];
let incomes = [];
const chartInstances = {};

function headers() {
    return globalThis.expenseAuth.authHeaders(false);
}

function requireAuth() {
    return globalThis.expenseAuth.requireAuth();
}

function logoutAndRedirect() {
    globalThis.expenseAuth.handleUnauthorized();
}

function normalizeExpense(expense) {
    return {
        amount: Number(expense.amount || 0),
        category: expense.category || 'General',
        date: expense.date || new Date().toISOString().slice(0, 10),
        description: expense.description || ''
    };
}

function normalizeIncome(income) {
    return {
        amount: Number(income.amount || 0),
        source: income.source || 'Income',
        date: income.date || new Date().toISOString().slice(0, 10)
    };
}

async function fetchJson(url) {
    return globalThis.expenseAuth.apiJson(url, {errorMessage: 'Request failed'});
}

function monthKey(dateString) {
    return String(dateString || '').slice(0, 7);
}

function monthLabel(value) {
    if (!value || value === 'all') {
        return 'All Months';
    }
    const [year, month] = value.split('-').map(Number);
    return new Date(year, (month || 1) - 1, 1).toLocaleDateString([], {month: 'short', year: 'numeric'});
}

function formatCurrency(value) {
    return `₹${Number(value || 0).toLocaleString()}`;
}

function groupByCategory(rows) {
    return rows.reduce((accumulator, row) => {
        const category = row.category || 'General';
        accumulator[category] = (accumulator[category] || 0) + Number(row.amount || 0);
        return accumulator;
    }, {});
}

function latestSevenDaySeries(rows) {
    const totals = rows.reduce((accumulator, row) => {
        const key = row.date;
        accumulator[key] = (accumulator[key] || 0) + Number(row.amount || 0);
        return accumulator;
    }, {});

    const dates = Object.keys(totals).sort((left, right) => left.localeCompare(right)).slice(-7);
    if (!dates.length) {
        return {labels: ['Day 1'], values: [0]};
    }

    return {
        labels: dates.map((date) => new Date(date).toLocaleDateString([], {day: '2-digit', month: 'short'})),
        values: dates.map((date) => totals[date])
    };
}

function weeklySeries(rows, selectedMonth) {
    const filtered = selectedMonth === 'all' ? rows : rows.filter((row) => monthKey(row.date) === selectedMonth);
    const buckets = [0, 0, 0, 0, 0];

    filtered.forEach((row) => {
        const date = new Date(row.date);
        const weekIndex = Math.min(4, Math.floor((date.getDate() - 1) / 7));
        buckets[weekIndex] += Number(row.amount || 0);
    });

    return {
        labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5'],
        values: buckets
    };
}

function destroyChart(id) {
    if (chartInstances[id]) {
        chartInstances[id].destroy();
    }
}

function renderChart(id, config) {
    const ctx = document.getElementById(id);
    if (!ctx) {
        return;
    }

    destroyChart(id);
    chartInstances[id] = new Chart(ctx, config);
}

function renderBar(id, labels, values, color) {
    renderChart(id, {
        type: 'bar',
        data: {
            labels,
            datasets: [{data: values, backgroundColor: color, borderRadius: 8}]
        },
        options: {responsive: true, maintainAspectRatio: false, plugins: {legend: {display: false}}}
    });
}

function renderLine(id, labels, values, color) {
    renderChart(id, {
        type: 'line',
        data: {
            labels,
            datasets: [{data: values, borderColor: color, backgroundColor: `${color}33`, fill: true, tension: 0.35}]
        },
        options: {responsive: true, maintainAspectRatio: false, plugins: {legend: {display: false}}}
    });
}

function selectedFilters() {
    return {
        month: document.getElementById('analyticsMonthFilter').value || 'all',
        category: document.getElementById('analyticsCategoryFilter').value || 'all'
    };
}

function filteredExpenses() {
    const filters = selectedFilters();
    return expenses.filter((expense) => {
        const monthMatch = filters.month === 'all' || monthKey(expense.date) === filters.month;
        const categoryMatch = filters.category === 'all' || expense.category === filters.category;
        return monthMatch && categoryMatch;
    });
}

function filteredIncomes() {
    const filters = selectedFilters();
    return incomes.filter((income) => filters.month === 'all' || monthKey(income.date) === filters.month);
}

function healthScore(expenseTotal, incomeTotal, categoryTotals) {
    if (!incomeTotal) {
        return 62;
    }

    const savingsRatio = Math.max(0, (incomeTotal - expenseTotal) / incomeTotal);
    const largestCategory = Math.max(0, ...Object.values(categoryTotals));
    const concentrationPenalty = expenseTotal ? largestCategory / expenseTotal : 0;
    const score = 55 + savingsRatio * 35 - concentrationPenalty * 20;
    return Math.max(35, Math.min(96, Math.round(score)));
}

function analyticsInsight(expenseRows, incomeTotal, categoryTotals) {
    if (!expenseRows.length) {
        return 'No spending data found for the current filter. Try another month or category.';
    }

    const expenseTotal = expenseRows.reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const sortedCategories = Object.entries(categoryTotals).sort((left, right) => right[1] - left[1]);
    const [topCategory, topAmount] = sortedCategories[0] || ['General', 0];
    const savings = incomeTotal - expenseTotal;

    if (savings < 0) {
        return `${topCategory} is absorbing ${formatCurrency(topAmount)} and pushing spending above income. Tighten that category first.`;
    }

    if (sortedCategories.length > 1 && topAmount > sortedCategories[1][1] * 1.6) {
        return `${topCategory} is clearly dominating this view. Rebalancing it would improve your savings margin quickly.`;
    }

    return `You still have ${formatCurrency(savings)} left after expenses. ${topCategory} is the biggest spending bucket in this view.`;
}

function populateFilters() {
    const monthSelect = document.getElementById('analyticsMonthFilter');
    const categorySelect = document.getElementById('analyticsCategoryFilter');
    const months = [...new Set(expenses.map((expense) => monthKey(expense.date)).concat(incomes.map((income) => monthKey(income.date))))]
        .filter(Boolean)
        .sort((left, right) => right.localeCompare(left));
    const categories = [...new Set(expenses.map((expense) => expense.category))].sort((left, right) => left.localeCompare(right));

    monthSelect.innerHTML = ['<option value="all">All Months</option>', ...months.map((month) => `<option value="${month}">${monthLabel(month)}</option>`)].join('');
    categorySelect.innerHTML = ['<option value="all">All Categories</option>', ...categories.map((category) => `<option value="${category}">${category}</option>`)].join('');
    monthSelect.value = months[0] || 'all';
}

function renderAnalytics() {
    const expenseRows = filteredExpenses();
    const incomeRows = filteredIncomes();
    const categoryTotals = groupByCategory(expenseRows);
    const expenseTotal = expenseRows.reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const incomeTotal = incomeRows.reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const savings = incomeTotal - expenseTotal;
    const topCategory = Object.entries(categoryTotals).sort((left, right) => right[1] - left[1])[0]?.[0] || 'No category';
    const daily = latestSevenDaySeries(expenseRows);
    const weekly = weeklySeries(expenseRows, selectedFilters().month);
    const score = healthScore(expenseTotal, incomeTotal, categoryTotals);
    const insight = analyticsInsight(expenseRows, incomeTotal, categoryTotals);

    document.getElementById('healthScore').innerText = `${score} / 100`;
    document.getElementById('smartInsight').innerText = insight;
    document.getElementById('analyticsSelectedSpend').innerText = formatCurrency(expenseTotal);
    document.getElementById('analyticsSelectedIncome').innerText = formatCurrency(incomeTotal);
    document.getElementById('analyticsTopCategory').innerText = topCategory;
    document.getElementById('analyticsTransactionCount').innerText = String(expenseRows.length);

    const categoryLabels = Object.keys(categoryTotals);
    const categoryValues = categoryLabels.map((key) => categoryTotals[key]);
    const weeklyActiveBuckets = weekly.values.filter((value) => value > 0).length;
    const projectedSpend = weekly.values.reduce((sum, value) => sum + value, 0) / Math.max(1, weeklyActiveBuckets) * 4;

    renderBar('incomeExpenseChart', ['Income', 'Expenses', 'Savings'], [incomeTotal, expenseTotal, Math.max(0, savings)], '#38bdf8');
    renderBar('categoryTrendChart', categoryLabels.length ? categoryLabels : ['No Data'], categoryValues.length ? categoryValues : [0], '#f59e0b');
    renderLine('dailyChart', daily.labels, daily.values, '#22c55e');
    renderLine('weeklyChart', weekly.labels, weekly.values, '#8b5cf6');
    renderBar('savingsRateChart', ['Current Savings', 'Projected Spend'], [Math.max(0, savings), Math.round(projectedSpend || 0)], '#fb7185');
}

async function loadData() {
    try {
        const [expenseData, incomeData] = await Promise.all([
            fetchJson(EXPENSE_API),
            fetchJson(INCOME_API)
        ]);
        expenses = Array.isArray(expenseData) ? expenseData.map(normalizeExpense) : [];
        incomes = Array.isArray(incomeData) ? incomeData.map(normalizeIncome) : [];
    } catch {
        expenses = sampleExpenses.map(normalizeExpense);
        incomes = sampleIncomes.map(normalizeIncome);
    }
}

if (requireAuth()) {
    await loadData();
    populateFilters();
    renderAnalytics();

    document.getElementById('analyticsMonthFilter')?.addEventListener('change', renderAnalytics);
    document.getElementById('analyticsCategoryFilter')?.addEventListener('change', renderAnalytics);
}
