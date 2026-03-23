const API_BASE = globalThis.expenseAuth?.apiBase() || `http://${globalThis.location.hostname || 'localhost'}:8080/api`;
const GOAL_API = `${API_BASE}/goals`;
const GOAL_STORAGE_KEY = 'expenseTrackerLocalGoals';

const sampleGoals = [
    {id: 'goal-emergency', goalName: 'Emergency Fund', targetAmount: 10000, savedAmount: 4200, deadline: '2026-06-30'},
    {id: 'goal-books', goalName: 'Semester Books', targetAmount: 3500, savedAmount: 2100, deadline: '2026-04-15'},
    {id: 'goal-trip', goalName: 'Weekend Trip', targetAmount: 6000, savedAmount: 1800, deadline: '2026-07-20'},
    {id: 'goal-laptop', goalName: 'Laptop Upgrade', targetAmount: 45000, savedAmount: 12000, deadline: '2026-12-15'}
];

let currentGoals = [];
let currentEditId = null;

function goalHeaders(includeContentType = false) {
    return globalThis.expenseAuth.authHeaders(includeContentType);
}

function requireAuth() {
    return globalThis.expenseAuth.requireAuth();
}

function logoutAndRedirect() {
    globalThis.expenseAuth.handleUnauthorized();
}

function goalRequest(url, options = {}) {
    return globalThis.expenseAuth.apiFetch(url, options);
}

function formatCurrency(value) {
    return `₹${Number(value || 0).toLocaleString()}`;
}

function formatDeadline(dateString) {
    if (!dateString) {
        return 'Flexible';
    }

    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) {
        return dateString;
    }

    return date.toLocaleDateString([], {day: '2-digit', month: 'short', year: 'numeric'});
}

function createGoalId() {
    return `goal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeGoal(goal) {
    return {
        id: goal.id || createGoalId(),
        goalName: goal.goalName || 'Untitled Goal',
        targetAmount: Number(goal.targetAmount || 0),
        savedAmount: Number(goal.savedAmount || 0),
        deadline: goal.deadline || ''
    };
}

function readStoredGoals() {
    try {
        const raw = localStorage.getItem(GOAL_STORAGE_KEY);
        if (!raw) {
            return [];
        }

        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.map(normalizeGoal) : [];
    } catch {
        return [];
    }
}

function persistGoals() {
    localStorage.setItem(GOAL_STORAGE_KEY, JSON.stringify(currentGoals));
}

function setGoalStatus(message) {
    const status = document.getElementById('goalStatusMessage');
    if (status) {
        status.innerText = message;
    }
}

function progressPercent(goal) {
    const target = Number(goal.targetAmount || 0);
    const saved = Number(goal.savedAmount || 0);
    if (!target) {
        return 0;
    }
    return Math.min(100, Math.round((saved / target) * 100));
}

function daysRemaining(goal) {
    if (!goal.deadline) {
        return null;
    }

    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const due = new Date(goal.deadline);
    if (Number.isNaN(due.getTime())) {
        return null;
    }

    const diff = due.getTime() - todayStart.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function monthlyNeeded(goal) {
    const remaining = Math.max(0, Number(goal.targetAmount || 0) - Number(goal.savedAmount || 0));
    const days = daysRemaining(goal);

    if (!days || days <= 0) {
        return remaining;
    }

    const months = Math.max(1, days / 30);
    return Math.ceil(remaining / months);
}

function getGoalStatus(goal) {
    const pct = progressPercent(goal);
    const days = daysRemaining(goal);

    if (pct >= 100) {
        return {label: 'Completed', tone: 'complete'};
    }

    if (days !== null && days <= 14 && pct < 70) {
        return {label: 'Needs Attention', tone: 'warning'};
    }

    if (pct >= 60) {
        return {label: 'On Track', tone: 'good'};
    }

    return {label: 'In Progress', tone: 'neutral'};
}

function resetGoalForm() {
    currentEditId = null;
    document.getElementById('goalName').value = '';
    document.getElementById('goalTarget').value = '';
    document.getElementById('goalSaved').value = '';
    document.getElementById('goalDeadline').value = '';
    document.getElementById('goalSubmitBtn').innerText = 'Create Goal';
    document.getElementById('goalFormTitle').innerText = 'Add A New Goal';
}

function populateForm(goal) {
    currentEditId = goal.id;
    document.getElementById('goalName').value = goal.goalName;
    document.getElementById('goalTarget').value = goal.targetAmount;
    document.getElementById('goalSaved').value = goal.savedAmount;
    document.getElementById('goalDeadline').value = goal.deadline || '';
    document.getElementById('goalSubmitBtn').innerText = 'Update Goal';
    document.getElementById('goalFormTitle').innerText = 'Edit Goal';
    document.getElementById('goalName').focus();
}

function renderGoalSummary(goals) {
    const totalSaved = goals.reduce((sum, goal) => sum + Number(goal.savedAmount || 0), 0);
    const completed = goals.filter((goal) => progressPercent(goal) >= 100).length;
    const active = goals.length - completed;
    const datedGoals = goals
        .map((goal) => ({goal, days: daysRemaining(goal)}))
        .filter((entry) => Number.isFinite(entry.days) && entry.days >= 0)
        .sort((left, right) => left.days - right.days);
    const nearest = datedGoals[0]?.goal;

    document.getElementById('activeGoalsCount').innerText = String(active);
    document.getElementById('totalGoalsSaved').innerText = formatCurrency(totalSaved);
    document.getElementById('nearestGoalDeadline').innerText = nearest ? formatDeadline(nearest.deadline) : 'No deadline';
    document.getElementById('completedGoalsCount').innerText = String(completed);
}

function renderGoals(goals) {
    const container = document.getElementById('goalCards');

    if (!goals.length) {
        renderGoalSummary([]);
        container.innerHTML = '<div class="settings-card">No goals yet. Add one to start tracking progress.</div>';
        return;
    }

    renderGoalSummary(goals);

    container.innerHTML = goals.map((goal) => {
        const pct = progressPercent(goal);
        const remaining = Math.max(0, Number(goal.targetAmount || 0) - Number(goal.savedAmount || 0));
        const days = daysRemaining(goal);
        const status = getGoalStatus(goal);
        let daysLabel = 'Flexible deadline';
        if (days !== null) {
            daysLabel = days < 0 ? 'Deadline passed' : `${days} days left`;
        }

        return `
            <article class="goal-card" data-goal-id="${goal.id}">
                <div class="goal-card-header">
                    <div>
                        <h3>${goal.goalName}</h3>
                        <p class="goal-deadline">${formatDeadline(goal.deadline)}</p>
                    </div>
                    <span class="goal-status-badge goal-status-${status.tone}">${status.label}</span>
                </div>

                <div class="goal-primary-metric">
                    <span>${formatCurrency(goal.savedAmount)}</span>
                    <small>saved of ${formatCurrency(goal.targetAmount)}</small>
                </div>

                <div class="goal-progress-row">
                    <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
                    <strong>${pct}%</strong>
                </div>

                <div class="goal-detail-list">
                    <div><span>Remaining</span><strong>${formatCurrency(remaining)}</strong></div>
                    <div><span>Deadline</span><strong>${daysLabel}</strong></div>
                    <div><span>Needed per month</span><strong>${formatCurrency(monthlyNeeded(goal))}</strong></div>
                </div>

                <div class="goal-actions">
                    <button type="button" class="ghost-btn" data-action="edit" data-id="${goal.id}">Edit</button>
                    <button type="button" class="ghost-btn" data-action="add-savings" data-id="${goal.id}">Add Savings</button>
                    <button type="button" class="danger-btn" data-action="delete" data-id="${goal.id}">Delete</button>
                </div>
            </article>
        `;
    }).join('');
}

function syncGoalCards() {
    persistGoals();
    renderGoals(currentGoals);
}

function handleSaveGoal() {
    const payload = normalizeGoal({
        id: currentEditId || undefined,
        goalName: document.getElementById('goalName').value.trim(),
        targetAmount: Number(document.getElementById('goalTarget').value),
        savedAmount: Number(document.getElementById('goalSaved').value || 0),
        deadline: document.getElementById('goalDeadline').value
    });

    if (!payload.goalName || !payload.targetAmount || !payload.deadline) {
        setGoalStatus('Please complete the goal name, target amount, and deadline.');
        return;
    }

    if (currentEditId) {
        currentGoals = currentGoals.map((goal) => goal.id === currentEditId ? payload : goal);
        setGoalStatus('Goal updated.');
    } else {
        currentGoals = [payload, ...currentGoals];
        setGoalStatus('Goal created.');
    }

    syncGoalCards();
    resetGoalForm();

    goalRequest(GOAL_API, {
        method: 'POST',
        includeContentType: true,
        body: JSON.stringify(payload)
    }).catch(() => {
        // Local goal state remains the primary UI source when backend sync is unavailable.
    });
}

function editGoal(id) {
    const goal = currentGoals.find((item) => item.id === id);
    if (!goal) {
        return;
    }

    populateForm(goal);
    setGoalStatus('Editing goal. Update the fields and save.');
}

function addSavings(id) {
    const goal = currentGoals.find((item) => item.id === id);
    if (!goal) {
        return;
    }

    const input = globalThis.prompt(`Add savings for ${goal.goalName}`, '500');
    const amount = Number(input);
    if (!amount || amount <= 0) {
        return;
    }

    goal.savedAmount = Number(goal.savedAmount || 0) + amount;
    syncGoalCards();
    setGoalStatus(`Added ${formatCurrency(amount)} to ${goal.goalName}.`);
}

function deleteGoal(id) {
    const goal = currentGoals.find((item) => item.id === id);
    if (!goal) {
        return;
    }

    const confirmed = globalThis.confirm(`Delete goal "${goal.goalName}"?`);
    if (!confirmed) {
        return;
    }

    currentGoals = currentGoals.filter((item) => item.id !== id);
    syncGoalCards();
    setGoalStatus('Goal deleted.');

    if (currentEditId === id) {
        resetGoalForm();
    }
}

function handleGoalCardActions(event) {
    const button = event.target.closest('button[data-action]');
    if (!button) {
        return;
    }

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === 'edit') {
        editGoal(id);
        return;
    }

    if (action === 'add-savings') {
        addSavings(id);
        return;
    }

    if (action === 'delete') {
        deleteGoal(id);
    }
}

async function loadGoals() {
    const storedGoals = readStoredGoals();
    if (storedGoals.length) {
        currentGoals = storedGoals;
        renderGoals(currentGoals);
        return;
    }

    try {
        const response = await goalRequest(GOAL_API);
        if (!response.ok) {
            throw new Error('Request failed');
        }

        const data = await response.json();
        currentGoals = Array.isArray(data) && data.length ? data.map(normalizeGoal) : sampleGoals.map(normalizeGoal);
    } catch {
        currentGoals = sampleGoals.map(normalizeGoal);
    }

    syncGoalCards();
}

document.getElementById('goalSubmitBtn')?.addEventListener('click', handleSaveGoal);
document.getElementById('goalCancelBtn')?.addEventListener('click', () => {
    resetGoalForm();
    setGoalStatus('Edit cancelled.');
});
document.getElementById('goalCards')?.addEventListener('click', handleGoalCardActions);

if (requireAuth()) {
    await loadGoals();
}
