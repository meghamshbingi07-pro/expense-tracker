const SETTINGS_KEYS = {
    compactMode: 'expenseTrackerCompactMode',
    budgetAlerts: 'expenseTrackerBudgetAlerts',
    goalReminders: 'expenseTrackerGoalReminders',
    monthlyBudget: 'expenseTrackerMonthlyBudget',
    apiHost: 'expenseTrackerApiHost'
};

const defaultSettings = {
    compactMode: true,
    budgetAlerts: true,
    goalReminders: true,
    monthlyBudget: 20000
};

function getSavedBoolean(key, fallback) {
    const value = localStorage.getItem(key);
    if (value === null) {
        return fallback;
    }
    return value === 'true';
}

function getSavedNumber(key, fallback) {
    const value = Number(localStorage.getItem(key));
    return Number.isFinite(value) && value > 0 ? value : fallback;
}

function setStatus(message) {
    const status = document.getElementById('settingsStatus');
    if (status) {
        status.innerText = message;
    }
}

function requireAuth() {
    if (globalThis.expenseAuth?.requireAuth) {
        return globalThis.expenseAuth.requireAuth();
    }

    if (!localStorage.getItem('expenseTrackerToken')) {
        globalThis.location.href = 'login.html';
        return false;
    }

    return true;
}

function populateProfile() {
    const userName = localStorage.getItem('expenseTrackerUser') || 'Student User';
    const normalized = userName.trim();
    const initials = normalized
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || '')
        .join('') || 'SU';

    document.getElementById('currentUser').innerText = userName;
    document.getElementById('settingsAvatar').innerText = initials;
    document.getElementById('settingsEmail').innerText = `${normalized.toLowerCase().replaceAll(' ', '.')}@campus.edu`;
}

function loadPreferences() {
    document.getElementById('compactModeToggle').checked = getSavedBoolean(SETTINGS_KEYS.compactMode, defaultSettings.compactMode);
    document.getElementById('budgetAlertsToggle').checked = getSavedBoolean(SETTINGS_KEYS.budgetAlerts, defaultSettings.budgetAlerts);
    document.getElementById('goalRemindersToggle').checked = getSavedBoolean(SETTINGS_KEYS.goalReminders, defaultSettings.goalReminders);
    document.getElementById('monthlyBudgetSetting').value = getSavedNumber(SETTINGS_KEYS.monthlyBudget, defaultSettings.monthlyBudget);
    document.getElementById('apiHostSetting').value = localStorage.getItem(SETTINGS_KEYS.apiHost) || '';
}

function savePreferences() {
    localStorage.setItem(SETTINGS_KEYS.compactMode, String(document.getElementById('compactModeToggle').checked));
    localStorage.setItem(SETTINGS_KEYS.budgetAlerts, String(document.getElementById('budgetAlertsToggle').checked));
    localStorage.setItem(SETTINGS_KEYS.goalReminders, String(document.getElementById('goalRemindersToggle').checked));
    localStorage.setItem(SETTINGS_KEYS.monthlyBudget, String(Number(document.getElementById('monthlyBudgetSetting').value) || defaultSettings.monthlyBudget));
    setStatus('Preferences saved. Your student setup is updated.');
}

function saveApiHost() {
    const apiHostInput = document.getElementById('apiHostSetting');
    const host = apiHostInput?.value?.trim() || '';

    if (host) {
        localStorage.setItem(SETTINGS_KEYS.apiHost, host);
        setStatus(`API host saved: ${host}`);
    } else {
        localStorage.removeItem(SETTINGS_KEYS.apiHost);
        setStatus('API host cleared. Default host will be used.');
    }
}

function resetPreferences() {
    Object.entries(SETTINGS_KEYS).forEach(([, key]) => localStorage.removeItem(key));
    loadPreferences();
    setStatus('Preferences reset to the default student setup.');
}

function logoutUser() {
    if (globalThis.expenseAuth?.handleUnauthorized) {
        globalThis.expenseAuth.handleUnauthorized();
        return;
    }

    localStorage.removeItem('expenseTrackerToken');
    localStorage.removeItem('expenseTrackerUser');
    globalThis.location.href = 'login.html';
}

document.getElementById('savePreferencesBtn')?.addEventListener('click', savePreferences);
document.getElementById('saveApiHostBtn')?.addEventListener('click', saveApiHost);
document.getElementById('resetSettingsBtn')?.addEventListener('click', resetPreferences);
document.getElementById('logoutBtn')?.addEventListener('click', logoutUser);

if (requireAuth()) {
    populateProfile();
    loadPreferences();
}