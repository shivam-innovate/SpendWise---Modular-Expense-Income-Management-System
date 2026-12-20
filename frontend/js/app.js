

async function handleRoute() {
    await ensureAuthenticated();

    const hash = window.location.hash.replace('#', '') || 'dashboard';
    const validPages = ['dashboard', 'expenses', 'income', 'categories', 'budgets', 'reports', 'settings'];
    
    window.state.currentPage = validPages.includes(hash) ? hash : 'dashboard';

    document.querySelectorAll('.nav-item').forEach(item => {
        if (item.getAttribute('data-page') === window.state.currentPage) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    const titleMap = {
        dashboard: 'Dashboard Overview',
        expenses: 'Expenses Management',
        income: 'Income Records',
        categories: 'Categories Management',
        budgets: 'Category Budgets',
        reports: 'Analytics & CSV Export',
        settings: 'Account Settings'
    };

    const pageTitle = document.getElementById('currentPageTitle');
    if (pageTitle) {
        pageTitle.textContent = titleMap[window.state.currentPage];
    }

    document.querySelectorAll('.page-view').forEach(view => {
        view.classList.add('hidden');
        view.classList.remove('fade-in-slide');
    });

    const targetView = document.getElementById(`page${capitalize(window.state.currentPage)}`);
    if (targetView) {
        targetView.classList.remove('hidden');
        void targetView.offsetWidth;
        targetView.classList.add('fade-in-slide');
    }

    closeMobileSidebar();
    const notifDropdown = document.getElementById('notifDropdown');
    if (notifDropdown) notifDropdown.classList.add('hidden');

    await loadPageData(window.state.currentPage);
}
window.handleRoute = handleRoute;

function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}
window.capitalize = capitalize;

async function loadPageData(page) {
    switch (page) {
        case 'dashboard':
            if (typeof loadDashboard === 'function') await loadDashboard();
            break;
        case 'expenses':
            if (typeof loadExpenseCategoriesOptions === 'function') await loadExpenseCategoriesOptions();
            if (typeof loadExpenses === 'function') await loadExpenses();
            break;
        case 'income':
            if (typeof loadIncomeCategoriesOptions === 'function') await loadIncomeCategoriesOptions();
            if (typeof loadIncomes === 'function') await loadIncomes();
            break;
        case 'categories':
            if (typeof loadCategoriesPage === 'function') await loadCategoriesPage();
            break;
        case 'budgets':
            if (typeof loadBudgets === 'function') await loadBudgets();
            break;
        case 'reports':
            if (typeof loadReports === 'function') await loadReports();
            break;
        case 'settings':
            if (typeof loadSettings === 'function') loadSettings();
            break;
    }
}
window.loadPageData = loadPageData;

function setupEventListeners() {
    const themeBtn = document.getElementById('themeToggleBtn');
    const settingsThemeBtn = document.getElementById('settingsThemeToggle');
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
    if (settingsThemeBtn) settingsThemeBtn.addEventListener('click', toggleTheme);

    const mobileBtn = document.getElementById('mobileMenuBtn');
    const closeMobileBtn = document.getElementById('closeSidebarMobileBtn');
    const backdrop = document.getElementById('sidebarBackdrop');
    if (mobileBtn) mobileBtn.addEventListener('click', openMobileSidebar);
    if (closeMobileBtn) closeMobileBtn.addEventListener('click', closeMobileSidebar);
    if (backdrop) backdrop.addEventListener('click', closeMobileSidebar);

    const navSearch = document.getElementById('navSearchInput');
    if (navSearch) {
        navSearch.addEventListener('input', (e) => {
            if (window.location.hash !== '#expenses') {
                window.location.hash = '#expenses';
            }
            const expSearch = document.getElementById('expSearchInput');
            if (expSearch) expSearch.value = e.target.value;
            debounce(loadExpenses, 300)();
        });
    }

    const bellBtn = document.getElementById('notifBellBtn');
    if (bellBtn) {
        bellBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const dropdown = document.getElementById('notifDropdown');
            if (dropdown) dropdown.classList.toggle('hidden');
        });
        document.addEventListener('click', () => {
            const dropdown = document.getElementById('notifDropdown');
            if (dropdown) dropdown.classList.add('hidden');
        });
    }

    const loginTab = document.getElementById('tabLoginBtn');
    const signupTab = document.getElementById('tabSignupBtn');
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');

    if (loginTab && signupTab && loginForm && signupForm) {
        loginTab.addEventListener('click', () => {
            loginTab.classList.add('active');
            signupTab.classList.remove('active');
            loginForm.classList.remove('hidden');
            signupForm.classList.add('hidden');
        });

        signupTab.addEventListener('click', () => {
            signupTab.classList.add('active');
            loginTab.classList.remove('active');
            signupForm.classList.remove('hidden');
            loginForm.classList.add('hidden');
        });

        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            handleLogin(document.getElementById('loginEmail').value.trim(), document.getElementById('loginPassword').value);
        });

        signupForm.addEventListener('submit', (e) => {
            e.preventDefault();
            handleSignup(
                document.getElementById('signupName').value.trim(),
                document.getElementById('signupEmail').value.trim(),
                document.getElementById('signupPassword').value
            );
        });
    }

    const openForgotBtn = document.getElementById('openForgotBtn');
    const closeForgotModalBtn = document.getElementById('closeForgotModalBtn');
    const cancelForgotModalBtn = document.getElementById('cancelForgotModalBtn');
    const forgotForm = document.getElementById('forgotPasswordForm');
    const resetForm = document.getElementById('resetPasswordForm');

    if (openForgotBtn) openForgotBtn.addEventListener('click', (e) => { e.preventDefault(); openForgotPasswordModal(); });
    if (closeForgotModalBtn) closeForgotModalBtn.addEventListener('click', closeForgotPasswordModal);
    if (cancelForgotModalBtn) cancelForgotModalBtn.addEventListener('click', closeForgotPasswordModal);

    if (forgotForm) {
        forgotForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('forgotEmail').value.trim();
            await handleForgotPassword(email);
        });
    }

    if (resetForm) {
        resetForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const token = document.getElementById('resetPasswordToken').value.trim();
            const newPassword = document.getElementById('newPasswordInput').value;
            await handleResetPassword(token, newPassword);
        });
    }

    const headerLogout = document.getElementById('headerLogoutBtn');
    const settingsLogout = document.getElementById('settingsLogoutBtn');
    if (headerLogout) headerLogout.addEventListener('click', handleLogout);
    if (settingsLogout) settingsLogout.addEventListener('click', handleLogout);

    const toggleExp = document.getElementById('chartCategoryToggleExpense');
    const toggleInc = document.getElementById('chartCategoryToggleIncome');
    if (toggleExp && toggleInc) {
        toggleExp.addEventListener('click', () => {
            window.state.dashPieMode = 'expense';
            toggleExp.classList.add('active');
            toggleInc.classList.remove('active');
            loadDashboard();
        });
        toggleInc.addEventListener('click', () => {
            window.state.dashPieMode = 'income';
            toggleInc.classList.add('active');
            toggleExp.classList.remove('active');
            loadDashboard();
        });
    }

    const expSearch = document.getElementById('expSearchInput');
    const expCat = document.getElementById('expCategoryFilter');
    const expTag = document.getElementById('expTagFilter');
    const expStart = document.getElementById('expStartDate');
    const expEnd = document.getElementById('expEndDate');
    const resetExp = document.getElementById('resetFiltersBtn');

    if (expSearch) expSearch.addEventListener('input', debounce(loadExpenses, 300));
    if (expCat) expCat.addEventListener('change', loadExpenses);
    if (expTag) expTag.addEventListener('input', debounce(loadExpenses, 300));
    if (expStart) expStart.addEventListener('change', loadExpenses);
    if (expEnd) expEnd.addEventListener('change', loadExpenses);
    if (resetExp) {
        resetExp.addEventListener('click', () => {
            if (expSearch) expSearch.value = '';
            if (expCat) expCat.value = 'All';
            if (expTag) expTag.value = '';
            if (expStart) expStart.value = '';
            if (expEnd) expEnd.value = '';
            loadExpenses();
        });
    }

    const incSearch = document.getElementById('incSearchInput');
    const incCat = document.getElementById('incCategoryFilter');
    const incTag = document.getElementById('incTagFilter');
    const incStart = document.getElementById('incStartDate');
    const incEnd = document.getElementById('incEndDate');
    const resetInc = document.getElementById('resetIncFiltersBtn');

    if (incSearch) incSearch.addEventListener('input', debounce(loadIncomes, 300));
    if (incCat) incCat.addEventListener('change', loadIncomes);
    if (incTag) incTag.addEventListener('input', debounce(loadIncomes, 300));
    if (incStart) incStart.addEventListener('change', loadIncomes);
    if (incEnd) incEnd.addEventListener('change', loadIncomes);
    if (resetInc) {
        resetInc.addEventListener('click', () => {
            if (incSearch) incSearch.value = '';
            if (incCat) incCat.value = 'All';
            if (incTag) incTag.value = '';
            if (incStart) incStart.value = '';
            if (incEnd) incEnd.value = '';
            loadIncomes();
        });
    }

    const catTabExp = document.getElementById('catTabExpense');
    const catTabInc = document.getElementById('catTabIncome');
    if (catTabExp && catTabInc) {
        catTabExp.addEventListener('click', () => {
            window.state.catTabMode = 'expense';
            catTabExp.classList.add('active');
            catTabInc.classList.remove('active');
            loadCategoriesPage();
        });
        catTabInc.addEventListener('click', () => {
            window.state.catTabMode = 'income';
            catTabInc.classList.add('active');
            catTabExp.classList.remove('active');
            loadCategoriesPage();
        });
    }

    const openAddExp = document.getElementById('openAddExpenseModalBtn');
    const closeAddExp = document.getElementById('closeExpenseModalBtn');
    const cancelAddExp = document.getElementById('cancelExpenseModalBtn');
    const expForm = document.getElementById('expenseForm');

    if (openAddExp) openAddExp.addEventListener('click', openAddExpenseModal);
    if (closeAddExp) closeAddExp.addEventListener('click', closeExpenseModal);
    if (cancelAddExp) cancelAddExp.addEventListener('click', closeExpenseModal);
    if (expForm) expForm.addEventListener('submit', handleExpenseSubmit);

    const openAddInc = document.getElementById('openAddIncomeModalBtn');
    const closeAddInc = document.getElementById('closeIncomeModalBtn');
    const cancelAddInc = document.getElementById('cancelIncomeModalBtn');
    const incForm = document.getElementById('incomeForm');

    if (openAddInc) openAddInc.addEventListener('click', openAddIncomeModal);
    if (closeAddInc) closeAddInc.addEventListener('click', closeIncomeModal);
    if (cancelAddInc) cancelAddInc.addEventListener('click', closeIncomeModal);
    if (incForm) incForm.addEventListener('submit', handleIncomeSubmit);

    const openAddCat = document.getElementById('openAddCategoryModalBtn');
    const closeAddCat = document.getElementById('closeCategoryModalBtn');
    const cancelAddCat = document.getElementById('cancelCategoryModalBtn');
    const catForm = document.getElementById('categoryForm');

    if (openAddCat) openAddCat.addEventListener('click', openAddCategoryModal);
    if (closeAddCat) closeAddCat.addEventListener('click', closeCategoryModal);
    if (cancelAddCat) cancelAddCat.addEventListener('click', closeCategoryModal);
    if (catForm) catForm.addEventListener('submit', handleCategorySubmit);

    const openSingleBudget = document.getElementById('openSingleBudgetModalBtn');
    const closeSingleBudget = document.getElementById('closeSingleBudgetModalBtn');
    const cancelSingleBudget = document.getElementById('cancelSingleBudgetModalBtn');
    const singleBudgetForm = document.getElementById('singleBudgetForm');

    if (openSingleBudget) openSingleBudget.addEventListener('click', () => openSingleBudgetModal());
    if (closeSingleBudget) closeSingleBudget.addEventListener('click', closeSingleBudgetModal);
    if (cancelSingleBudget) cancelSingleBudget.addEventListener('click', closeSingleBudgetModal);
    if (singleBudgetForm) singleBudgetForm.addEventListener('submit', handleSingleBudgetSubmit);

    const openBudget = document.getElementById('openBudgetModalBtn');
    const closeBudget = document.getElementById('closeBudgetModalBtn');
    const cancelBudget = document.getElementById('cancelBudgetModalBtn');
    const budgetForm = document.getElementById('budgetForm');

    if (openBudget) openBudget.addEventListener('click', openBudgetModal);
    if (closeBudget) closeBudget.addEventListener('click', closeBudgetModal);
    if (cancelBudget) cancelBudget.addEventListener('click', closeBudgetModal);
    if (budgetForm) budgetForm.addEventListener('submit', handleBudgetSubmit);

    const exportExp = document.getElementById('exportExpenseCsvBtn');
    const exportInc = document.getElementById('exportIncomeCsvBtn');
    if (exportExp) exportExp.addEventListener('click', () => exportCsvData(0));
    if (exportInc) exportInc.addEventListener('click', () => exportCsvData(1));

    const profileForm = document.getElementById('profileForm');
    if (profileForm) profileForm.addEventListener('submit', handleProfileSubmit);
}
window.setupEventListeners = setupEventListeners;

document.addEventListener('DOMContentLoaded', async () => {
    initTheme();
    setupEventListeners();
    if (typeof setup3DParallax === 'function') setup3DParallax();
    window.addEventListener('hashchange', handleRoute);

    await ensureAuthenticated();
    showMainApp();
});
