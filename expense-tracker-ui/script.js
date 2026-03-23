const API_BASE = globalThis.expenseAuth?.apiBase() || `http://${globalThis.location.hostname || 'localhost'}:8080/api`;
const API_URL = `${API_BASE}/expenses`;
const INCOME_API_URL = `${API_BASE}/income`;
const BUDGETS_API_URL = `${API_BASE}/budgets`;
const GOALS_API_URL = `${API_BASE}/goals`;

let dailyChart;
let categoryChart;
let allExpenses = [];
let allIncomes = [];
let allBudgets = [];
let allGoals = [];
let autoSeedAttempted = false;

function getAuthHeaders(includeContentType = false) {
    if (globalThis.expenseAuth?.authHeaders) {
        return globalThis.expenseAuth.authHeaders(includeContentType);
    }

    const headers = {};
    if (includeContentType) {
        headers["Content-Type"] = "application/json";
    }
    return headers;
}

function apiFetch(url, options = {}) {
    return globalThis.expenseAuth.apiFetch(url, options);
}

function setupSessionGuards() {
    const protectedPages = ["index.html", "dashboard.html", "expenses.html", "analytics.html", "budgets.html", "goals.html", "reports.html", "settings.html", ""];
    const currentPath = globalThis.location.pathname.split("/").pop() || "";
    const token = globalThis.expenseAuth?.getToken ? globalThis.expenseAuth.getToken() : localStorage.getItem("expenseTrackerToken");

    if (protectedPages.includes(currentPath) && !token) {
        globalThis.location.href = "login.html";
    }

    const logoutBtn = document.querySelector(".logout-btn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            if (globalThis.expenseAuth?.handleUnauthorized) {
                globalThis.expenseAuth.handleUnauthorized();
            } else {
                localStorage.removeItem("expenseTrackerToken");
                localStorage.removeItem("expenseTrackerUser");
                globalThis.location.href = "login.html";
            }
        });
    }

    const profileName = document.querySelector(".profile span");
    if (profileName) {
        profileName.innerText = localStorage.getItem("expenseTrackerUser") || "User";
    }
}

function normalizeExpense(exp) {
    return {
        id: exp.id,
        amount: Number(exp.amount || 0),
        category: exp.category || 'Other',
        description: exp.description || '',
        date: exp.date ? new Date(exp.date) : new Date(),
        paymentMethod: exp.paymentMethod || 'UPI',
        tag: exp.tag || ''
    };
}

function normalizeIncome(inc) {
    return {
        id: inc.id,
        amount: Number(inc.amount || 0),
        source: inc.source || 'Other',
        date: inc.date ? new Date(inc.date) : new Date()
    };
}

function updateKPIs() {
    const totalExpense = allExpenses.reduce((sum, e) => sum + e.amount, 0);
    const totalIncome = allIncomes.reduce((sum, i) => sum + i.amount, 0);
    const savings = totalIncome - totalExpense;

    document.getElementById('totalExpense').innerText = '₹' + totalExpense.toLocaleString('en-IN', {maximumFractionDigits: 0});
    document.getElementById('totalIncome').innerText = '₹' + totalIncome.toLocaleString('en-IN', {maximumFractionDigits: 0});
    document.getElementById('totalSavings').innerText = '₹' + savings.toLocaleString('en-IN', {maximumFractionDigits: 0});

    const healthScore = totalIncome > 0 ? Math.min(100, Math.round((savings / totalIncome) * 100)) : 0;
    document.getElementById('healthScore').innerText = Math.max(0, healthScore) + '%';
}

function updateMonthlyStats() {
    const currentMonth = new Date().toLocaleString('default', {year: 'numeric', month: '2-digit'});
    const monthLabel = new Date().toLocaleString('default', {month: 'long', year: 'numeric'});
    
    document.getElementById('monthLabel').innerText = monthLabel;

    const monthExpenses = allExpenses.filter((e) => e.date.toLocaleString('default', {year: 'numeric', month: '2-digit'}) === currentMonth);
    const monthIncome = allIncomes.filter((i) => i.date.toLocaleString('default', {year: 'numeric', month: '2-digit'}) === currentMonth);

    const monthSpent = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
    const monthIncomeTotal = monthIncome.reduce((sum, i) => sum + i.amount, 0);

    document.getElementById('monthSpent').innerText = '₹' + monthSpent.toLocaleString('en-IN', {maximumFractionDigits: 0});
    document.getElementById('monthIncome').innerText = '₹' + monthIncomeTotal.toLocaleString('en-IN', {maximumFractionDigits: 0});

    updatePrediction(monthExpenses);
}

function predictMonthlyExpense(expenses) {
    const total = expenses.reduce((sum, e) => sum + e.amount, 0);
    const daysPassed = Math.max(1, new Date().getDate());
    return (total / daysPassed) * 30;
}

function updatePrediction(monthExpenses) {
    const predicted = predictMonthlyExpense(monthExpenses);
    const predictedEl = document.getElementById('predictedSpending');
    const noteEl = document.getElementById('predictionNote');

    if (predictedEl) {
        predictedEl.innerText = '₹' + Math.round(predicted).toLocaleString('en-IN', {maximumFractionDigits: 0});
    }

    if (noteEl) {
        if (predicted > 25000) {
            noteEl.innerText = '⚠️ High spending pace detected';
            noteEl.style.color = '#FCA5A5';
        } else if (predicted > 20000) {
            noteEl.innerText = '⚡ Monitor your spending';
            noteEl.style.color = '#FBBF24';
        } else {
            noteEl.innerText = '✅ On track with budget';
            noteEl.style.color = '#86EFAC';
        }
    }
}

function updateBudgetStatus() {
    const currentMonth = new Date().toLocaleString('default', {year: 'numeric', month: '2-digit'});
    const currentMonthExpenses = allExpenses.filter((e) => e.date.toLocaleString('default', {year: 'numeric', month: '2-digit'}) === currentMonth);
    
    let good = 0, warning = 0, over = 0;
    
    allBudgets.forEach((budget) => {
        const budget_month = new Date(budget.month).toLocaleString('default', {year: 'numeric', month: '2-digit'});
        if (budget_month !== currentMonth) return;

        const spent = currentMonthExpenses
            .filter((e) => e.category.toLowerCase() === budget.category.toLowerCase())
            .reduce((sum, e) => sum + e.amount, 0);

        const limit = Number(budget.limitAmount || 0);
        const usagePercent = (spent / limit) * 100;

        if (usagePercent <= 80) good++;
        else if (usagePercent <= 100) warning++;
        else over++;
    });

    document.getElementById('budgetGood').innerText = good.toString();
    document.getElementById('budgetWarning').innerText = warning.toString();
    document.getElementById('budgetOver').innerText = over.toString();
    document.getElementById('budgetCount').innerText = `${good + warning + over} total`;
}

function generateInsights(expenses) {
    const insights = [];

    if (!expenses.length) {
        return ['📊 Add expenses to unlock insights'];
    }

    const total = expenses.reduce((sum, e) => sum + e.amount, 0);
    
    const categoryTotals = {};
    expenses.forEach((e) => {
        categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
    });

    const sorted = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
    
    if (sorted.length) {
        insights.push(`📌 ${sorted[0][0]} is your top expense (₹${Math.round(sorted[0][1]).toLocaleString('en-IN')})`);
    }

    if (total > 15000) {
        insights.push('⚠️ High spending this month compared to average');
    }

    const food = expenses.filter(e => e.category === 'Food').reduce((sum, e) => sum + e.amount, 0);
    if (food > 3000) {
        insights.push('🍔 Food expenses are high - consider meal planning');
    }

    const shopping = expenses.filter(e => e.category === 'Shopping').reduce((sum, e) => sum + e.amount, 0);
    if (shopping > 5000) {
        insights.push('🛒 Discretionary spending is significant');
    }

    return insights.slice(0, 3);
}

function updateInsights() {
    const currentMonth = new Date().toLocaleString('default', {year: 'numeric', month: '2-digit'});
    const monthExpenses = allExpenses.filter((e) => e.date.toLocaleString('default', {year: 'numeric', month: '2-digit'}) === currentMonth);
    
    const insights = generateInsights(monthExpenses);
    const listEl = document.getElementById('insightList');
    
    if (listEl) {
        listEl.innerHTML = insights.map(insight => `<li>${insight}</li>`).join('');
    }
}

function updateQuickGoals() {
    const goalsEl = document.getElementById('quickGoals');
    if (!goalsEl) return;

    if (allGoals.length === 0) {
        goalsEl.innerHTML = '<div class="goal-placeholder">No goals set yet</div>';
        return;
    }

    goalsEl.innerHTML = allGoals.slice(0, 4).map((goal) => {
        const progress = goal.savedAmount ? Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100)) : 0;
        return `
            <div class="goal-item">
                <div class="goal-name">${goal.goalName}</div>
                <div class="goal-progress-mini">
                    <div class="goal-progress-mini-bar" style="width: ${progress}%"></div>
                </div>
                <div style="font-size: 11px; color: var(--muted); margin-top: 4px;">${progress}%</div>
            </div>
        `;
    }).join('');
}

function updateActivityLog() {
    const logEl = document.getElementById('activityLog');
    if (!logEl) return;

    const recent = [
        ...allExpenses.map(e => ({type: 'expense', amount: e.amount, desc: e.description, date: e.date, isExpense: true})),
        ...allIncomes.map(i => ({type: 'income', amount: i.amount, desc: i.source, date: i.date, isExpense: false}))
    ].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 8);

    if (recent.length === 0) {
        logEl.innerHTML = '<li class="loading">No activity yet</li>';
        return;
    }

    logEl.innerHTML = recent.map(item => {
        const time = item.date.toLocaleTimeString('en-IN', {hour: '2-digit', minute: '2-digit'});
        const amount = `₹${Math.round(item.amount).toLocaleString('en-IN')}`;
        const className = item.isExpense ? 'activity-negative' : '';
        return `<li><span>${item.desc}</span><span class="activity-amount ${className}">${item.isExpense ? '-' : '+'} ${amount}</span><span class="activity-time">${time}</span></li>`;
    }).join('');
}

function destroyCharts() {
    if (dailyChart) {
        dailyChart.destroy();
        dailyChart = null;
    }
    if (categoryChart) {
        categoryChart.destroy();
        categoryChart = null;
    }
}

function renderDailyChart() {
    destroyCharts();

    const today = new Date();
    const sevenDaysAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    const daily = {};
    for (let i = 6; i >= 0; i--) {
        const date = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
        const key = date.toLocaleDateString('en-IN', {month: 'short', day: 'numeric'});
        daily[key] = 0;
    }

    allExpenses
        .filter(e => e.date >= sevenDaysAgo && e.date <= today)
        .forEach(e => {
            const key = e.date.toLocaleDateString('en-IN', {month: 'short', day: 'numeric'});
            daily[key] = (daily[key] || 0) + e.amount;
        });

    const ctx = document.getElementById('dailyChart');
    if (!ctx) return;

    try {
        dailyChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: Object.keys(daily),
                datasets: [{
                    label: 'Daily Spending',
                    data: Object.values(daily),
                    borderColor: '#FACC15',
                    backgroundColor: 'rgba(250, 204, 21, 0.1)',
                    fill: true,
                    tension: 0.4,
                    pointRadius: 4,
                    pointBackgroundColor: '#FACC15',
                    pointBorderColor: '#1E3A8A',
                    pointBorderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                devicePixelRatio: Math.max(globalThis.devicePixelRatio || 1, 2),
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { color: '#CBD5E1' },
                        grid: { color: 'rgba(255, 255, 255, 0.05)' }
                    },
                    x: {
                        ticks: { color: '#CBD5E1' },
                        grid: { display: false }
                    }
                }
            }
        });
    } catch (error) {
        console.error('Error rendering daily chart:', error);
    }
}

function renderCategoryChart() {
    const currentMonth = new Date().toLocaleString('default', {year: 'numeric', month: '2-digit'});
    const monthExpenses = allExpenses.filter((e) => e.date.toLocaleString('default', {year: 'numeric', month: '2-digit'}) === currentMonth);

    const categoryTotals = {};
    monthExpenses.forEach(e => {
        categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
    });

    const sorted = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
    const total = sorted.reduce((sum, [, amount]) => sum + amount, 0);

    const legendEl = document.getElementById('categoryLegend');
    const totalEl = document.getElementById('categoryTotal');
    if (totalEl) {
        totalEl.innerText = '₹' + Math.round(total).toLocaleString('en-IN', {maximumFractionDigits: 0});
    }

    const colors = {
        Food: '#3B82F6',
        Transport: '#8B5CF6',
        Bills: '#FB923C',
        Shopping: '#EC4899',
        Education: '#22C55E',
        Other: '#6B7280'
    };

    const ctx = document.getElementById('categoryChart');
    if (!ctx) return;

    try {
        if (legendEl) {
            if (sorted.length === 0) {
                legendEl.innerHTML = '<li><span class="category-name">No category data for this month</span></li>';
            } else {
                legendEl.innerHTML = sorted.map(([cat, amount]) => {
                    const color = colors[cat] || '#6B7280';
                    const percent = total > 0 ? Math.round((amount / total) * 100) : 0;
                    return `
                        <li>
                            <span class="category-legend-main">
                                <span class="category-dot" style="background:${color}"></span>
                                <span class="category-name">${cat}</span>
                            </span>
                            <span class="category-metrics">
                                <span class="category-amount">₹${Math.round(amount).toLocaleString('en-IN')}</span>
                                <span class="category-percent">${percent}%</span>
                            </span>
                        </li>
                    `;
                }).join('');
            }
        }

        categoryChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: sorted.map(([cat]) => cat),
                datasets: [{
                    data: sorted.map(([, amt]) => amt),
                    backgroundColor: sorted.map(([cat]) => colors[cat] || '#6B7280'),
                    borderColor: '#1E293B',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                devicePixelRatio: Math.max(globalThis.devicePixelRatio || 1, 2),
                cutout: '62%',
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    } catch (error) {
        console.error('Error rendering category chart:', error);
    }
}

function safeApiFetch(url) {
    return apiFetch(url).catch((error) => ({ok: false, error}));
}

async function parseListResponse(response, mapper, label) {
    if (!response?.ok) {
        return [];
    }

    try {
        const data = await response.json();
        const rows = Array.isArray(data) ? data : [];
        return mapper ? rows.map((item) => mapper(item)) : rows;
    } catch (error) {
        console.warn(`Error parsing ${label}:`, error);
        return [];
    }
}

function hasNoDashboardData() {
    return allExpenses.length === 0
        && allIncomes.length === 0
        && allBudgets.length === 0
        && allGoals.length === 0;
}

function refreshDashboardView() {
    updateKPIs();
    updateMonthlyStats();
    updateBudgetStatus();
    updateInsights();
    updateQuickGoals();
    updateActivityLog();
    renderDailyChart();
    renderCategoryChart();
}

async function loadData() {

    try {
        const [expRes, incRes, budRes, goalRes] = await Promise.all([
            safeApiFetch(API_URL),
            safeApiFetch(INCOME_API_URL),
            safeApiFetch(BUDGETS_API_URL),
            safeApiFetch(GOALS_API_URL)
        ]);

        allExpenses = await parseListResponse(expRes, normalizeExpense, 'expenses');
        allIncomes = await parseListResponse(incRes, normalizeIncome, 'incomes');
        allBudgets = await parseListResponse(budRes, null, 'budgets');
        allGoals = await parseListResponse(goalRes, null, 'goals');

        if (hasNoDashboardData() && !autoSeedAttempted) {
            autoSeedAttempted = true;
            const seedRes = await apiFetch(`${API_BASE}/sample-data/seed`, {
                method: 'POST'
            }).catch(() => ({ok: false}));

            if (seedRes.ok) {
                return loadData();
            }
        }

        refreshDashboardView();
    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

function openExpenseModal() {
    const modal = document.getElementById('expenseModal');
    if (modal) {
        modal.style.display = 'flex';
        const amountInput = document.getElementById('amount');
        if (amountInput) {
            amountInput.focus();
        }
    }
}

function closeExpenseModal() {
    const modal = document.getElementById('expenseModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function addExpense() {
    const amount = document.getElementById('amount').value.trim();
    const category = document.getElementById('category').value.trim();
    const description = document.getElementById('description').value.trim();
    const date = document.getElementById('date').value.trim();
    const paymentMethod = document.getElementById('paymentMethod').value;
    const tag = document.getElementById('tag').value.trim();

    if (!amount || !category || !description || !date) {
        alert('Please fill all required fields');
        return;
    }

    const payload = {amount: Number(amount), category, description, date, paymentMethod, tag};

    apiFetch(API_URL, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload)
    })
    .then(res => {
        if (!res.ok) throw new Error('Save failed');
        return res.json();
    })
    .then(() => {
        clearExpenseForm();
        closeExpenseModal();
        loadData();
    })
    .catch(() => alert('Unable to save expense'));
}

function clearExpenseForm() {
    document.getElementById('amount').value = '';
    document.getElementById('category').value = '';
    document.getElementById('description').value = '';
    document.getElementById('tag').value = '';
    document.getElementById('date').value = new Date().toISOString().split('T')[0];
    document.getElementById('paymentMethod').value = 'UPI';
}

function toggleAssistant() {
    const panel = document.getElementById('assistantPanel');
    if (panel) {
        panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    }
}

function searchFromNavbar() {
    const searchBox = document.getElementById('topSearchBox');
    if (searchBox) {
        const query = searchBox.value.toLowerCase();
        console.log('Search:', query);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    setupSessionGuards();
    
    const dateEl = document.getElementById('date');
    if (dateEl) {
        dateEl.value = new Date().toISOString().split('T')[0];
    }
    
    loadData();
    
    const modal = document.getElementById('expenseModal');
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeExpenseModal();
            }
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeExpenseModal();
        }
    });
});
