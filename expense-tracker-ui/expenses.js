const API_BASE = globalThis.expenseAuth?.apiBase() || `http://${globalThis.location.hostname || 'localhost'}:8080/api`;
const API_URL = `${API_BASE}/expenses`;

let expenses = [];
let filteredExpenses = [];
let page = 1;
const pageSize = 10;
let editId = null;

function requireAuth() {
    return globalThis.expenseAuth.requireAuth();
}

function logoutUser() {
    globalThis.expenseAuth.handleUnauthorized();
}

function request(url, options = {}) {
    return globalThis.expenseAuth.apiFetch(url, options);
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

function loadExpenses() {
    request(API_URL)
        .then((res) => {
            if (!res.ok) {
                throw new Error('Unable to load expenses');
            }
            return res.json();
        })
        .then((data) => {
            expenses = Array.isArray(data) ? data.map(normalizeExpense) : [];
            updateSummary();
            applyFilters();
        })
        .catch(() => {
            document.getElementById('transactionList').innerHTML = '<div class="no-transactions"><div class="no-transactions-emoji">💸</div><div class="no-transactions-text">Unable to load expenses</div></div>';
        });
}

function updateSummary() {
    const totalSpent = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    document.getElementById('totalSpent').innerText = '₹' + totalSpent.toLocaleString('en-IN', {maximumFractionDigits: 0});

    const currentMonth = new Date().toLocaleString('default', {year: 'numeric', month: '2-digit'});
    const monthSpent = expenses
        .filter((exp) => exp.date.toLocaleString('default', {year: 'numeric', month: '2-digit'}) === currentMonth)
        .reduce((sum, exp) => sum + exp.amount, 0);
    document.getElementById('monthSpent').innerText = '₹' + monthSpent.toLocaleString('en-IN', {maximumFractionDigits: 0});

    const categorySpend = {};
    expenses.forEach((exp) => {
        categorySpend[exp.category] = (categorySpend[exp.category] || 0) + exp.amount;
    });
    const topCategory = Object.keys(categorySpend).reduce((max, cat) => categorySpend[cat] > categorySpend[max] ? cat : max, Object.keys(categorySpend)[0] || 'None');
    document.getElementById('topCategory').innerText = topCategory;

    document.getElementById('transactionCount').innerText = expenses.length.toString();
}

function saveExpense() {
    const amountVal = document.getElementById('amount').value.trim();
    const categoryVal = document.getElementById('category').value.trim();
    const descVal = document.getElementById('description').value.trim();
    const dateVal = document.getElementById('date').value.trim();

    if (!amountVal || !categoryVal || !descVal || !dateVal) {
        showFormStatus('Please fill all required fields', true);
        return;
    }

    const payload = {
        amount: Number(amountVal),
        category: categoryVal,
        description: descVal,
        date: dateVal,
        paymentMethod: document.getElementById('paymentMethod').value,
        tag: document.getElementById('tag').value
    };

    const url = editId ? `${API_URL}/${editId}` : API_URL;
    const method = editId ? 'PUT' : 'POST';

    request(url, {
        method,
        includeContentType: true,
        body: JSON.stringify(payload)
    })
        .then((res) => {
            if (!res.ok) {
                throw new Error('Save failed');
            }
            return res.json();
        })
        .then(() => {
            editId = null;
            document.getElementById('saveButton').innerText = 'Add Expense';
            showFormStatus('Expense saved successfully!', false);
            clearForm();
            loadExpenses();
        })
        .catch((err) => {
            showFormStatus('Unable to save expense: ' + err.message, true);
        });
}

function showFormStatus(message, isError = false) {
    const statusEl = document.getElementById('formStatus');
    statusEl.innerText = message;
    statusEl.className = 'form-status' + (isError ? ' error' : '');
    statusEl.style.display = 'block';
    setTimeout(() => {
        statusEl.style.display = 'none';
    }, 4000);
}

function clearForm() {
    document.getElementById('amount').value = '';
    document.getElementById('description').value = '';
    document.getElementById('tag').value = '';
    document.getElementById('category').value = '';
    document.getElementById('date').value = new Date().toISOString().split('T')[0];
    document.getElementById('paymentMethod').value = 'UPI';
    editId = null;
    document.getElementById('saveButton').innerText = 'Add Expense';
}

function deleteExpense(id) {
    if (!confirm('Delete this expense?')) {
        return;
    }

    request(`${API_URL}/${id}`, {method: 'DELETE'})
        .then((res) => {
            if (!res.ok) {
                throw new Error('Delete failed');
            }
            loadExpenses();
        })
        .catch(() => alert('Unable to delete expense'));
}

function editExpense(id) {
    const selected = expenses.find((item) => item.id === id);
    if (!selected) {
        return;
    }

    editId = id;
    document.getElementById('amount').value = selected.amount;
    document.getElementById('category').value = selected.category;
    document.getElementById('description').value = selected.description;
    document.getElementById('date').value = selected.date.toISOString().split('T')[0];
    document.getElementById('paymentMethod').value = selected.paymentMethod || 'UPI';
    document.getElementById('tag').value = selected.tag || '';
    document.getElementById('saveButton').innerText = 'Update Expense';
    window.scrollTo({top: 0, behavior: 'smooth'});
}

function dateInRange(date, period) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expDate = new Date(date);
    expDate.setHours(0, 0, 0, 0);

    switch (period) {
        case 'today': {
            return expDate.getTime() === today.getTime();
        }
        case 'week': {
            const weekAgo = new Date(today);
            weekAgo.setDate(weekAgo.getDate() - 7);
            return expDate >= weekAgo && expDate <= today;
        }
        case 'month': {
            return expDate.getFullYear() === today.getFullYear() && expDate.getMonth() === today.getMonth();
        }
        default:
            return true;
    }
}

function applyFilters() {
    const query = document.getElementById('searchText').value.trim().toLowerCase();
    const category = document.getElementById('categoryFilter').value;
    const period = document.getElementById('periodFilter').value;
    const sortMode = document.getElementById('sortBy').value;

    filteredExpenses = expenses.filter((item) => {
        const categoryMatch = category === 'all' || item.category === category;
        const periodMatch = dateInRange(item.date, period);
        const text = `${item.category} ${item.description} ${item.tag || ''}`.toLowerCase();
        const queryMatch = !query || text.includes(query);
        return categoryMatch && periodMatch && queryMatch;
    });

    const [key, dir] = sortMode.split('-');
    filteredExpenses.sort((a, b) => {
        if (key === 'amount') {
            const left = Number(a.amount);
            const right = Number(b.amount);
            return dir === 'asc' ? left - right : right - left;
        } else {
            const left = a.date.getTime();
            const right = b.date.getTime();
            return dir === 'asc' ? left - right : right - left;
        }
    });

    page = 1;
    renderPage();
    updateTransactionNote();
}

function updateTransactionNote() {
    const note = document.getElementById('transactionNote');
    if (filteredExpenses.length === 0) {
        note.innerText = 'No transactions found';
    } else {
        const suffix = filteredExpenses.length === 1 ? '' : 's';
        note.innerText = `Showing ${filteredExpenses.length} transaction${suffix}`;
    }
}

function renderPage() {
    const container = document.getElementById('transactionList');
    const start = (page - 1) * pageSize;
    const rows = filteredExpenses.slice(start, start + pageSize);

    if (rows.length === 0) {
        container.innerHTML = '<div class="no-transactions"><div class="no-transactions-emoji">📭</div><div class="no-transactions-text">No transactions found</div></div>';
    } else {
        container.innerHTML = rows.map((item) => `
            <div class="transaction-item">
                <div class="transaction-date">${item.date.toLocaleDateString('en-IN')}</div>
                <div class="transaction-description">
                    <div class="transaction-desc-text">${item.description}</div>
                    <div class="transaction-desc-tag">${item.tag ? '#' + item.tag : '—'}</div>
                </div>
                <div class="transaction-amount">₹${item.amount.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
                <div class="transaction-category category-${item.category}">${item.category}</div>
                <div class="transaction-payment">${item.paymentMethod}</div>
                <div class="transaction-actions">
                    <button class="action-btn edit-btn" onclick="editExpense(${item.id})">Edit</button>
                    <button class="action-btn delete-btn" onclick="deleteExpense(${item.id})">Delete</button>
                </div>
            </div>
        `).join('');
    }

    const totalPages = Math.max(1, Math.ceil(filteredExpenses.length / pageSize));
    document.getElementById('pageInfo').innerText = `Page ${page} of ${totalPages}`;
}

function prevPage() {
    page = Math.max(1, page - 1);
    renderPage();
}

function nextPage() {
    const totalPages = Math.max(1, Math.ceil(filteredExpenses.length / pageSize));
    page = Math.min(totalPages, page + 1);
    renderPage();
}

if (requireAuth()) {
    document.getElementById('date').value = new Date().toISOString().split('T')[0];
    loadExpenses();
}
