

function initTheme() {
    const currentTheme = window.state.theme || 'light';
    document.documentElement.setAttribute('data-theme', currentTheme);
    updateThemeIcon(currentTheme);
}

function updateThemeIcon(theme) {
    const icon = document.getElementById('themeIcon');
    if (icon) {
        icon.className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    }
}

function toggleTheme() {
    window.state.theme = window.state.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', window.state.theme);
    document.documentElement.setAttribute('data-theme', window.state.theme);
    updateThemeIcon(window.state.theme);
    
    if (window.state.token && typeof loadPageData === 'function') {
        loadPageData(window.state.currentPage);
    }
}
