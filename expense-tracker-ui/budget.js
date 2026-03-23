const API_BASE = globalThis.expenseAuth?.apiBase() || `http://${globalThis.location.hostname || 'localhost'}:8080/api`;
const BUDGET_API = `${API_BASE}/budgets`;
const EXPENSE_API = `${API_BASE}/expenses`;
const BUDGET_STORAGE_KEY = 'expenseTrackerLocalBudgets';

const sampleBudgets = [
    {id: 'budget-food', month: '2026-03', category: 'Food & Cafeteria', limitAmount: 4500},
    {id: 'budget-transport', month: '2026-03', category: 'Transport', limitAmount: 1600},
    {id: 'budget-books', month: '2026-03', category: 'Books & Supplies', limitAmount: 2500},
    {id: 'budget-entertainment', month: '2026-03', category: 'Entertainment', limitAmount: 1200},
    {id: 'budget-data', month: '2026-03', category: 'Phone & Data', limitAmount: 800}
];

const sampleExpenses = [
    {category: 'Food', amount: 2900, date: '2026-03-04'},
    {category: 'Transport', amount: 900, date: '2026-03-05'},
    {category: 'Books', amount: 1800, date: '2026-03-08'},
    {category: 'Entertainment', amount: 1350, date: '2026-03-12'},
    {category: 'Phone', amount: 650, date: '2026-03-14'},
    {category: 'Food', amount: 980, date: '2026-03-18'}
];

let currentBudgets = [];
let currentExpenses = [];
let currentEditId = null;

function budgetHeaders(includeContentType = false) {
    return globalThis.expenseAuth.authHeaders(includeContentType);
}

function requireAuth() {
    return globalThis.expenseAuth.requireAuth();
}

function logoutAndRedirect() {
    globalThis.expenseAuth.handleUnauthorized();
}

function budgetRequest(url, options = {}) {
    return globalThis.expenseAuth.apiFetch(url, options);
}

function formatCurrency(value) {
    return `₹${Number(value || 0).toLocaleString()}`;
}

function formatMonth(monthString) {
    if (!monthString) {
        return '-';
    }

    const [year, month] = monthString.split('-').map(Number);
    const date = new Date(year, (month || 1) - 1, 1);
    return date.toLocaleDateString([], {month: 'short', year: 'numeric'});
}

function createBudgetId() {
    return `budget-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeBudget(budget) {
    return {
        id: budget.id || createBudgetId(),
        month: budget.month || new Date().toISOString().slice(0, 7),
        category: budget.category || 'General',
        limitAmount: Number(budget.limitAmount || 0)
    };
}

function normalizeExpense(expense) {
    return {
        amount: Number(expense.amount || 0),
        category: expense.category || 'General',
        date: expense.date || new Date().toISOString().slice(0, 10)
    };
}

function readStoredBudgets() {
    try {
        const raw = localStorage.getItem(BUDGET_STORAGE_KEY);
        if (!raw) {
            return [];
        }

        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.map(normalizeBudget) : [];
    } catch {
        return [];
    }
}

function persistBudgets() {
    localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(currentBudgets));
}

function setBudgetStatus(message) {
    const status = document.getElementById('budgetStatusMessage');
    if (status) {
        status.innerText = message;
    }
}

function categoryTokens(value) {
    return String(value || '')
        .toLowerCase()
    .replaceAll('&', ' ')
        .split(/[^a-z0-9]+/)
        .filter((token) => token.length > 2);
}

function categoriesMatch(left, right) {
    const leftTokens = categoryTokens(left);
    const rightTokens = categoryTokens(right);
    return leftTokens.some((token) => rightTokens.includes(token));
}

function spentForBudget(budget) {
    return currentExpenses
        .filter((expense) => String(expense.date || '').slice(0, 7) === budget.month)
        .filter((expense) => categoriesMatch(expense.category, budget.category))
        .reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
}

function budgetUsage(limitAmount, spentAmount) {
    if (!limitAmount) {
        return 0;
    }

    return Math.round((spentAmount / limitAmount) * 100);
}

function budgetStatusMeta(limitAmount, spentAmount) {
    const usage = budgetUsage(limitAmount, spentAmount);
    if (usage > 100) {
        return {label: 'Exceeded', tone: 'warning'};
    }
    if (usage >= 80) {
        return {label: 'Close', tone: 'neutral'};
    }
    return {label: 'Safe', tone: 'good'};
}

function selectedBudgetMonth() {
    return document.getElementById('budgetViewMonth').value || new Date().toISOString().slice(0, 7);
}

function filteredBudgets() {
    const month = selectedBudgetMonth();
    return currentBudgets.filter((budget) => budget.month === month);
}

function renderBudgetSummary(rows) {
    const planned = rows.reduce((sum, item) => sum + Number(item.limitAmount || 0), 0);
    const spent = rows.reduce((sum, item) => sum + spentForBudget(item), 0);
    const overBudget = rows.filter((item) => spentForBudget(item) > Number(item.limitAmount || 0)).length;
    const remaining = planned - spent;

    document.getElementById('budgetPlannedTotal').innerText = formatCurrency(planned);
    document.getElementById('budgetSpentTotal').innerText = formatCurrency(spent);
    document.getElementById('budgetRemainingBuffer').innerText = formatCurrency(remaining);
    document.getElementById('budgetOverLimitCount').innerText = String(overBudget);

    const month = selectedBudgetMonth();
    let insight = `No budgets set for ${formatMonth(month)} yet. Add one to start tracking it.`;

    if (rows.length) {
        if (overBudget) {
            insight = `${overBudget} category budgets are over the limit in ${formatMonth(month)}. Start with the highest usage row below.`;
        } else {
            insight = `Your ${formatMonth(month)} plan is under control. Keep an eye on categories above 80% usage.`;
        }
    }

    document.getElementById('budgetInsight').innerText = insight;
}

function renderBudgets() {
    const body = document.getElementById('budgetRows');
    const rows = filteredBudgets();
    renderBudgetSummary(rows);

    if (!rows.length) {
        body.innerHTML = "<tr><td colspan='8'>No budgets found for this month.</td></tr>";
        return;
    }

    body.innerHTML = rows.map((item) => {
        const spent = spentForBudget(item);
        const remaining = Number(item.limitAmount || 0) - spent;
        const usage = Math.max(0, budgetUsage(Number(item.limitAmount || 0), spent));
        const status = budgetStatusMeta(Number(item.limitAmount || 0), spent);

        return `
            <tr>
                <td>${item.category}</td>
                <td>${formatMonth(item.month)}</td>
                <td>${formatCurrency(item.limitAmount)}</td>
                <td>${formatCurrency(spent)}</td>
                <td>${formatCurrency(remaining)}</td>
                <td>
                    <div class="budget-usage-cell">
                        <div class="progress-bar"><div class="progress-fill" style="width:${Math.min(usage, 100)}%"></div></div>
                        <span>${usage}%</span>
                    </div>
                </td>
                <td><span class="budget-status-badge budget-status-${status.tone}">${status.label}</span></td>
                <td>
                    <div class="goal-actions">
                        <button type="button" class="ghost-btn" data-action="edit" data-id="${item.id}">Edit</button>
                        <button type="button" class="danger-btn" data-action="delete" data-id="${item.id}">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function syncBudgets() {
    persistBudgets();
    renderBudgets();
}

function resetBudgetForm() {
    currentEditId = null;
    document.getElementById('budgetCategory').value = '';
    document.getElementById('budgetLimit').value = '';
    document.getElementById('budgetMonth').value = selectedBudgetMonth();
    document.getElementById('budgetSubmitBtn').innerText = 'Save Budget';
    document.getElementById('budgetFormTitle').innerText = 'Plan A Category Budget';
}

function populateBudgetForm(budget) {
    currentEditId = budget.id;
    document.getElementById('budgetCategory').value = budget.category;
    document.getElementById('budgetLimit').value = budget.limitAmount;
    document.getElementById('budgetMonth').value = budget.month;
    document.getElementById('budgetSubmitBtn').innerText = 'Update Budget';
    document.getElementById('budgetFormTitle').innerText = 'Edit Budget';
}

function saveBudget() {
    const payload = normalizeBudget({
        id: currentEditId || undefined,
        category: document.getElementById('budgetCategory').value.trim(),
        limitAmount: Number(document.getElementById('budgetLimit').value),
        month: document.getElementById('budgetMonth').value
    });

    if (!payload.category || !payload.limitAmount || !payload.month) {
        setBudgetStatus('Please complete category, amount, and month.');
        return;
    }

    if (currentEditId) {
        currentBudgets = currentBudgets.map((budget) => budget.id === currentEditId ? payload : budget);
        setBudgetStatus('Budget updated.');
    } else {
        currentBudgets = [payload, ...currentBudgets];
        setBudgetStatus('Budget created.');
    }

    document.getElementById('budgetViewMonth').value = payload.month;
    syncBudgets();
    resetBudgetForm();

    budgetRequest(BUDGET_API, {
        method: 'POST',
        includeContentType: true,
        body: JSON.stringify(payload)
    }).catch(() => {
        // Local state stays authoritative when the backend is unavailable.
    });
}

function editBudget(id) {
    const budget = currentBudgets.find((item) => item.id === id);
    if (!budget) {
        return;
    }

    populateBudgetForm(budget);
    setBudgetStatus('Editing budget. Update the fields and save.');
}

function deleteBudget(id) {
    const budget = currentBudgets.find((item) => item.id === id);
    if (!budget) {
        return;
    }

    const confirmed = globalThis.confirm(`Delete budget "${budget.category}"?`);
    if (!confirmed) {
        return;
    }

    currentBudgets = currentBudgets.filter((item) => item.id !== id);
    syncBudgets();
    setBudgetStatus('Budget deleted.');
    if (currentEditId === id) {
        resetBudgetForm();
    }
}

function handleBudgetActions(event) {
    const button = event.target.closest('button[data-action]');
    if (!button) {
        return;
    }

    const id = button.dataset.id;
    if (button.dataset.action === 'edit') {
        editBudget(id);
        return;
    }

    if (button.dataset.action === 'delete') {
        deleteBudget(id);
    }
}

async function loadExpenses() {
    try {
        const response = await budgetRequest(EXPENSE_API);
        if (!response.ok) {
            throw new Error('Request failed');
        }

        const data = await response.json();
        currentExpenses = Array.isArray(data) ? data.map(normalizeExpense) : [];
    } catch {
        currentExpenses = sampleExpenses.map(normalizeExpense);
    }
}

async function loadBudgets() {
    const stored = readStoredBudgets();
    if (stored.length) {
        currentBudgets = stored;
        return;
    }

    try {
        const response = await budgetRequest(BUDGET_API);
        if (!response.ok) {
            throw new Error('Request failed');
        }

        const data = await response.json();
        currentBudgets = Array.isArray(data) && data.length ? data.map(normalizeBudget) : sampleBudgets.map(normalizeBudget);
    } catch {
        currentBudgets = sampleBudgets.map(normalizeBudget);
    }

    persistBudgets();
}

document.getElementById('budgetSubmitBtn')?.addEventListener('click', saveBudget);
document.getElementById('budgetCancelBtn')?.addEventListener('click', () => {
    resetBudgetForm();
    setBudgetStatus('Edit cancelled.');
});
document.getElementById('budgetRows')?.addEventListener('click', handleBudgetActions);
document.getElementById('budgetViewMonth')?.addEventListener('change', renderBudgets);

if (requireAuth()) {
    document.getElementById('budgetViewMonth').value = new Date().toISOString().slice(0, 7);
    resetBudgetForm();

    await Promise.all([loadExpenses(), loadBudgets()]);
    renderBudgets();
}
