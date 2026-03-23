const API_BASE = globalThis.expenseAuth?.apiBase() || `http://${globalThis.location.hostname || 'localhost'}:8080/api`;
const REPORT_API = `${API_BASE}/reports/monthly`;

const sampleReport = {
    month: 'March 2026',
    totalExpense: 12450,
    totalIncome: 18000,
    savings: 5550,
    topCategory: 'Rent',
    categoryTotals: {
        Rent: 4200,
        Food: 3200,
        Books: 2100,
        Entertainment: 1500,
        Transport: 1450
    }
};

function reportHeaders() {
    return globalThis.expenseAuth.authHeaders(false);
}

function requireAuth() {
    return globalThis.expenseAuth.requireAuth();
}

function logoutAndRedirect() {
    globalThis.expenseAuth.handleUnauthorized();
}

function reportRequest(url, options = {}) {
    return globalThis.expenseAuth.apiFetch(url, options);
}

function formatCurrency(value) {
    return `₹${Number(value || 0).toLocaleString()}`;
}

function buildInsight(report) {
    const income = Number(report.totalIncome || 0);
    const savings = Number(report.savings || 0);
    const savingsRate = income ? Math.round((savings / income) * 100) : 0;

    if (savingsRate >= 30) {
        return `Strong month. You saved ${savingsRate}% of income while keeping ${report.topCategory || 'your largest category'} under control.`;
    }

    if (savings > 0) {
        return `You stayed positive with ${formatCurrency(savings)} left after expenses. Watch ${report.topCategory || 'your largest category'} next month to improve savings.`;
    }

    return `Expenses are ahead of income this month. Start by trimming ${report.topCategory || 'the highest category'} and resetting weekly limits.`;
}

function renderReport(report) {
    const totals = report.categoryTotals || {};
    const rows = Object.entries(totals).sort((left, right) => Number(right[1]) - Number(left[1]));
    const totalExpense = Number(report.totalExpense || 0);

    document.getElementById('reportMonth').innerText = report.month || '-';
    document.getElementById('reportExpense').innerText = formatCurrency(report.totalExpense);
    document.getElementById('reportIncome').innerText = formatCurrency(report.totalIncome);
    document.getElementById('reportSavings').innerText = formatCurrency(report.savings);
    document.getElementById('reportTopCategory').innerText = report.topCategory || 'No category data';
    document.getElementById('reportInsight').innerText = buildInsight(report);

    document.getElementById('reportRows').innerHTML = rows.length
        ? rows.map(([category, amount]) => {
            const share = totalExpense ? `${Math.round((Number(amount) / totalExpense) * 100)}%` : '0%';
            return `
                <tr>
                    <td>${category}</td>
                    <td>${formatCurrency(amount)}</td>
                    <td>${share}</td>
                </tr>
            `;
        }).join('')
        : '<tr><td colspan="3">No category totals available for this month.</td></tr>';
}

async function loadReport() {
    try {
        const response = await reportRequest(REPORT_API);
        if (!response.ok) {
            throw new Error('Request failed');
        }

        const data = await response.json();
        const hasData = data && (data.month || Object.keys(data.categoryTotals || {}).length);
        renderReport(hasData ? data : sampleReport);
    } catch {
        renderReport(sampleReport);
    }
}

if (requireAuth()) {
    document.getElementById('refreshReportBtn')?.addEventListener('click', loadReport);
    await loadReport();
}