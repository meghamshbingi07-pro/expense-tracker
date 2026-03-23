(function () {
    function isCapacitorRuntime() {
        const capacitor = globalThis.Capacitor;
        return Boolean(capacitor && typeof capacitor.getPlatform === 'function' && capacitor.getPlatform() !== 'web');
    }

    function defaultApiHost() {
        if (isCapacitorRuntime()) {
            return '10.0.2.2';
        }
        return globalThis.location.hostname || 'localhost';
    }

    function apiBase() {
        const configuredHost = localStorage.getItem('expenseTrackerApiHost');
        const host = configuredHost?.trim() || defaultApiHost();
        return `http://${host}:8080/api`;
    }

    function authBase() {
        return `${apiBase()}/auth`;
    }

    function getToken() {
        return localStorage.getItem('expenseTrackerToken');
    }

    function isAuthenticated() {
        return Boolean(getToken());
    }

    function redirectToLogin() {
        globalThis.location.href = 'login.html';
    }

    function redirectToHome() {
        globalThis.location.href = 'index.html';
    }

    function clearSession() {
        localStorage.removeItem('expenseTrackerToken');
        localStorage.removeItem('expenseTrackerUser');
    }

    function handleUnauthorized() {
        clearSession();
        redirectToLogin();
    }

    function requireAuth() {
        if (!isAuthenticated()) {
            redirectToLogin();
            return false;
        }
        return true;
    }

    function redirectIfAuthenticated() {
        if (isAuthenticated()) {
            redirectToHome();
            return true;
        }
        return false;
    }

    function authHeaders(includeContentType) {
        const headers = {};
        if (includeContentType) {
            headers['Content-Type'] = 'application/json';
        }

        const token = getToken();
        if (token) {
            headers.Authorization = 'Bearer ' + token;
        }
        return headers;
    }

    function apiFetch(url, options) {
        const resolvedOptions = options || {};
        const finalOptions = {...resolvedOptions};
        const includeContentType = Boolean(resolvedOptions.includeContentType);
        delete finalOptions.includeContentType;

        const headers = authHeaders(includeContentType);
        finalOptions.headers = resolvedOptions.headers ? {...headers, ...resolvedOptions.headers} : headers;

        return fetch(url, finalOptions).then((response) => {
            if (response.status === 401) {
                handleUnauthorized();
                throw new Error('Unauthorized');
            }
            return response;
        });
    }

    function apiJson(url, options) {
        const resolvedOptions = options || {};
        const errorMessage = resolvedOptions.errorMessage || 'Request failed';
        const fetchOptions = {...resolvedOptions};
        delete fetchOptions.errorMessage;

        return apiFetch(url, fetchOptions).then((response) => {
            if (!response.ok) {
                throw new Error(errorMessage);
            }
            return response.json();
        });
    }

    globalThis.expenseAuth = {
        apiBase,
        authBase,
        getToken,
        isAuthenticated,
        redirectToLogin,
        redirectToHome,
        clearSession,
        handleUnauthorized,
        requireAuth,
        redirectIfAuthenticated,
        authHeaders,
        apiFetch,
        apiJson
    };
})();
