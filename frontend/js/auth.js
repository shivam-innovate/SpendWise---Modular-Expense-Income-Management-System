

async function handleLogin(email, password) {
    try {
        const res = await apiRequest('/auth/login', 'POST', { email, password });
        window.state.token = res.token;
        window.state.user = res.user;
        localStorage.setItem('jwtToken', res.token);
        localStorage.setItem('userData', JSON.stringify(res.user));

        showToast(`Welcome back, ${res.user.name}!`, 'success');
        showMainApp();
        return res;
    } catch (err) {
        showToast(err.message, 'error');
        throw err;
    }
}
window.handleLogin = handleLogin;

async function handleSignup(name, email, password) {
    try {
        const res = await apiRequest('/auth/register', 'POST', { name, email, password });
        window.state.token = res.token;
        window.state.user = res.user;
        localStorage.setItem('jwtToken', res.token);
        localStorage.setItem('userData', JSON.stringify(res.user));

        showToast('Account created successfully!', 'success');
        showMainApp();
        return res;
    } catch (err) {
        showToast(err.message, 'error');
        throw err;
    }
}
window.handleSignup = handleSignup;

function handleLogout() {
    window.state.token = null;
    window.state.user = null;
    localStorage.removeItem('jwtToken');
    localStorage.removeItem('userData');
    showAuthView();
    showToast('Logged out successfully.', 'info');
}
window.handleLogout = handleLogout;

async function ensureAuthenticated() {
    if (!window.state.token || !window.state.user) {
        try {
            const res = await apiRequest('/auth/login', 'POST', {
                email: 'demo@expensetracker.com',
                password: 'Demo@123'
            });
            window.state.token = res.token;
            window.state.user = res.user;
            localStorage.setItem('jwtToken', res.token);
            localStorage.setItem('userData', JSON.stringify(res.user));
        } catch (err) {
            console.error('Auto-authentication fallback failed:', err);
        }
    }
    return window.state.token;
}
window.ensureAuthenticated = ensureAuthenticated;

function showAuthView() {
    const authView = document.getElementById('authView');
    const dashboardView = document.getElementById('dashboardView');
    if (authView) authView.classList.remove('hidden');
    if (dashboardView) dashboardView.classList.add('hidden');
}
window.showAuthView = showAuthView;

function showMainApp() {
    const authView = document.getElementById('authView');
    const dashboardView = document.getElementById('dashboardView');
    if (authView) authView.classList.add('hidden');
    if (dashboardView) dashboardView.classList.remove('hidden');

    if (window.state.user) {
        const userName = document.getElementById('sidebarUserName');
        const userAvatar = document.getElementById('sidebarAvatar');
        const welcomeHeading = document.getElementById('welcomeHeading');
        if (userName) userName.textContent = window.state.user.name;
        if (userAvatar) userAvatar.textContent = window.state.user.name.charAt(0).toUpperCase();
        if (welcomeHeading) welcomeHeading.textContent = `Welcome back, ${window.state.user.name.split(' ')[0]}! 👋`;
    }

    if (typeof handleRoute === 'function') {
        handleRoute();
    }
}
window.showMainApp = showMainApp;

async function handleForgotPassword(email) {
    try {
        const res = await apiRequest('/auth/forgot-password', 'POST', { email });
        showToast(res.message, 'success');
        if (res.reset_token) {
            const tokenInput = document.getElementById('resetPasswordToken');
            if (tokenInput) tokenInput.value = res.reset_token;
            
            const forgotForm = document.getElementById('forgotPasswordForm');
            const resetForm = document.getElementById('resetPasswordForm');
            if (forgotForm) forgotForm.classList.add('hidden');
            if (resetForm) resetForm.classList.remove('hidden');
        }
        return res;
    } catch (err) {
        showToast(err.message, 'error');
        throw err;
    }
}
window.handleForgotPassword = handleForgotPassword;

async function handleResetPassword(token, newPassword) {
    try {
        const res = await apiRequest('/auth/reset-password', 'POST', { token, new_password: newPassword });
        showToast(res.message, 'success');
        if (typeof triggerConfetti === 'function') triggerConfetti();
        closeForgotPasswordModal();
        return res;
    } catch (err) {
        showToast(err.message, 'error');
        throw err;
    }
}
window.handleResetPassword = handleResetPassword;

function openForgotPasswordModal() {
    const modal = document.getElementById('forgotPasswordModal');
    const forgotForm = document.getElementById('forgotPasswordForm');
    const resetForm = document.getElementById('resetPasswordForm');
    if (forgotForm) forgotForm.classList.remove('hidden');
    if (resetForm) resetForm.classList.add('hidden');
    if (modal) modal.classList.remove('hidden');
}
window.openForgotPasswordModal = openForgotPasswordModal;

function closeForgotPasswordModal() {
    const modal = document.getElementById('forgotPasswordModal');
    if (modal) modal.classList.add('hidden');
}
window.closeForgotPasswordModal = closeForgotPasswordModal;
