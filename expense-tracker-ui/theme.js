function applyGlobalTheme(theme) {
    if (theme === "light") {
        document.documentElement.classList.add("light-mode");
        document.body.classList.add("light-mode");
        document.body.classList.remove("dark");
        localStorage.setItem("theme", "light");
    } else {
        document.documentElement.classList.remove("light-mode");
        document.body.classList.remove("light-mode");
        document.body.classList.add("dark");
        localStorage.setItem("theme", "dark");
    }

    if (typeof globalThis.applyTheme === "function") {
        globalThis.applyTheme(theme);
    }

    const toggleButton = document.getElementById("themeToggle");
    if (toggleButton) {
        toggleButton.textContent = theme === "light" ? "☀ Switch to Dark" : "🌙 Switch to Light";
    }

    document.dispatchEvent(new CustomEvent("theme-changed", {detail: {theme}}));
}

function applyViewportMode(mode) {
    const isMobilePreview = mode === "mobile";
    document.documentElement.dataset.viewportMode = isMobilePreview ? "mobile" : "desktop";
    document.body.dataset.viewportMode = isMobilePreview ? "mobile" : "desktop";
    document.documentElement.classList.toggle("mobile-preview", isMobilePreview);
    document.body.classList.toggle("mobile-preview", isMobilePreview);
    if (!isMobilePreview) {
        document.body.classList.remove("show-mobile-sidebar");
    }
    localStorage.setItem("viewportMode", isMobilePreview ? "mobile" : "desktop");

    const toggleButton = document.getElementById("viewportModeToggle");
    if (toggleButton) {
        toggleButton.textContent = isMobilePreview ? "Desktop View" : "Mobile View";
        toggleButton.setAttribute("aria-pressed", String(isMobilePreview));
    }

    const sidebarToggleButton = document.getElementById("mobileSidebarToggle");
    if (sidebarToggleButton) {
        sidebarToggleButton.textContent = "☰ Menu";
    }

    syncViewportControls(isMobilePreview);
}

function syncViewportControls(isMobilePreview) {
    const mobileNav = document.getElementById("mobilePreviewNav");

    pinViewportControls();

    if (mobileNav) {
        mobileNav.style.display = isMobilePreview ? "flex" : "none";
    }
}

function pinViewportControls() {
    const viewportButton = document.getElementById("viewportModeToggle");
    if (viewportButton) {
        viewportButton.style.position = "fixed";
        viewportButton.style.left = "16px";
        viewportButton.style.bottom = "16px";
        viewportButton.style.top = "auto";
        viewportButton.style.right = "auto";
        viewportButton.style.zIndex = "2147483645";
        viewportButton.style.display = "inline-flex";
    }

    const sidebarButton = document.getElementById("mobileSidebarToggle");
    if (sidebarButton) {
        sidebarButton.style.position = "fixed";
        sidebarButton.style.left = "146px";
        sidebarButton.style.bottom = "16px";
        sidebarButton.style.top = "auto";
        sidebarButton.style.right = "auto";
        sidebarButton.style.zIndex = "2147483646";
        sidebarButton.style.display = "inline-flex";
    }
}

function ensureViewportControlDock() {
    let dock = document.getElementById("viewportControlDock");
    if (!dock) {
        dock = document.createElement("div");
        dock.id = "viewportControlDock";
        dock.className = "viewport-control-dock";
        document.body.appendChild(dock);
    }
    return dock;
}

function getSavedViewportMode() {
    const savedViewportMode = localStorage.getItem("viewportMode") || "desktop";
    return savedViewportMode === "mobile" ? "mobile" : "desktop";
}

function enforceViewportState() {
    applyViewportMode(getSavedViewportMode());
}

function watchViewportClassDrift() {
    if (!document.body || !globalThis.MutationObserver) {
        return;
    }

    const observer = new globalThis.MutationObserver(() => {
        const expectedMobile = getSavedViewportMode() === "mobile";
        const hasMobileClass = document.body.classList.contains("mobile-preview");
        if (expectedMobile !== hasMobileClass) {
            applyViewportMode(expectedMobile ? "mobile" : "desktop");
        }
    });

    observer.observe(document.body, {attributes: true, attributeFilter: ["class"]});
}

function toggleViewportMode() {
    const nextMode = document.body.classList.contains("mobile-preview") ? "desktop" : "mobile";
    applyViewportMode(nextMode);
}

function ensureViewportToggleButton() {
    if (document.getElementById("viewportModeToggle")) {
        return;
    }

    const button = document.createElement("button");
    button.type = "button";
    button.id = "viewportModeToggle";
    button.className = "viewport-mode-toggle";
    button.setAttribute("aria-label", "Toggle mobile preview");
    button.addEventListener("click", toggleViewportMode);
    document.body.appendChild(button);
    pinViewportControls();
}

function ensureMobilePreviewNav() {
    if (document.getElementById("mobilePreviewNav")) {
        return;
    }

    const sidebarLinks = Array.from(document.querySelectorAll(".sidebar a"));
    if (!sidebarLinks.length) {
        return;
    }

    const nav = document.createElement("nav");
    nav.id = "mobilePreviewNav";
    nav.className = "mobile-preview-nav";
    nav.setAttribute("aria-label", "Mobile preview navigation");

    const currentPath = (globalThis.location.pathname.split("/").pop() || "index.html").toLowerCase();

    sidebarLinks.forEach((link) => {
        const href = link.getAttribute("href") || "#";
        const item = document.createElement("a");
        item.href = href;
        item.textContent = link.textContent?.trim() || href;
        const linkPath = href.toLowerCase();

        if (linkPath === currentPath || (currentPath === "" && linkPath === "index.html")) {
            item.classList.add("active");
        }

        nav.appendChild(item);
    });

    document.body.appendChild(nav);
}

function closeMobileSidebar() {
    document.body.classList.remove("show-mobile-sidebar");
}

function toggleMobileSidebar() {
    if (!document.body.classList.contains("mobile-preview")) {
        return;
    }
    document.body.classList.toggle("show-mobile-sidebar");
}

function ensureMobileSidebarControls() {
    if (!document.querySelector(".sidebar")) {
        return;
    }

    if (!document.getElementById("mobileSidebarToggle")) {
        const button = document.createElement("button");
        button.type = "button";
        button.id = "mobileSidebarToggle";
        button.className = "mobile-sidebar-toggle";
        button.textContent = "☰ Menu";
        button.setAttribute("aria-label", "Open sidebar menu");
        button.addEventListener("click", () => {
            if (!document.body.classList.contains("mobile-preview")) {
                applyViewportMode("mobile");
                document.body.classList.add("show-mobile-sidebar");
                return;
            }
            toggleMobileSidebar();
        });
        document.body.appendChild(button);
        pinViewportControls();
    }

    if (!document.getElementById("mobileSidebarBackdrop")) {
        const backdrop = document.createElement("button");
        backdrop.type = "button";
        backdrop.id = "mobileSidebarBackdrop";
        backdrop.className = "mobile-sidebar-backdrop";
        backdrop.setAttribute("aria-label", "Close sidebar menu");
        backdrop.addEventListener("click", closeMobileSidebar);
        document.body.appendChild(backdrop);
    }

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeMobileSidebar();
        }
    });

    document.addEventListener("click", (event) => {
        const target = event.target;
        if (!(target instanceof Element)) {
            return;
        }
        if (target.closest(".sidebar a") || target.closest(".mobile-preview-nav a")) {
            closeMobileSidebar();
        }
    });
}

function ensureGlobalMenuButton() {
    if (!document.querySelector(".sidebar")) {
        return;
    }

    if (document.getElementById("globalMenuButton")) {
        return;
    }

    const button = document.createElement("button");
    button.type = "button";
    button.id = "globalMenuButton";
    button.textContent = "☰ Menu";
    button.setAttribute("aria-label", "Open sidebar menu");
    button.style.position = "fixed";
    button.style.left = "146px";
    button.style.bottom = "16px";
    button.style.zIndex = "2147483647";
    button.style.display = "inline-flex";
    button.style.alignItems = "center";
    button.style.justifyContent = "center";
    button.style.border = "1px solid rgba(148, 163, 184, 0.55)";
    button.style.background = "#0f172a";
    button.style.color = "#ffffff";
    button.style.borderRadius = "999px";
    button.style.padding = "10px 14px";
    button.style.fontWeight = "700";
    button.style.fontSize = "12px";
    button.style.letterSpacing = "0.2px";
    button.style.boxShadow = "0 8px 20px rgba(2, 6, 23, 0.45)";
    button.addEventListener("click", () => {
        if (!document.body.classList.contains("mobile-preview")) {
            applyViewportMode("mobile");
            document.body.classList.add("show-mobile-sidebar");
            return;
        }
        toggleMobileSidebar();
    });

    document.body.appendChild(button);
}

function toggleGlobalTheme() {
    const nextTheme = document.body.classList.contains("light-mode") ? "dark" : "light";
    applyGlobalTheme(nextTheme);
}

globalThis.toggleThemeMode = function () {
    toggleGlobalTheme();
};

document.addEventListener("DOMContentLoaded", () => {
    const savedTheme = localStorage.getItem("theme") || "dark";
    applyGlobalTheme(savedTheme === "light" ? "light" : "dark");

    ensureViewportToggleButton();
    ensureViewportControlDock();
    ensureMobilePreviewNav();
    ensureMobileSidebarControls();
    ensureGlobalMenuButton();
    enforceViewportState();
    watchViewportClassDrift();

    setTimeout(enforceViewportState, 0);
    globalThis.addEventListener("load", enforceViewportState, {once: true});

    const toggleButton = document.getElementById("themeToggle");
    if (toggleButton) {
        toggleButton.addEventListener("click", toggleGlobalTheme);
    }
});
