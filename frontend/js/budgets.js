

async function loadBudgets() {
    try {
        await ensureAuthenticated();
        const catRes = await apiRequest('/categories?type=expense');
        window.state.expenseCategories = catRes.categories || [];

        const res = await apiRequest('/budgets');
        window.state.budgets = res.budgets || [];
        const summary = res.summary || {};

        const totalLimit = document.getElementById('budgetTotalLimit');
        const totalSpent = document.getElementById('budgetTotalSpent');
        const totalRemaining = document.getElementById('budgetTotalRemaining');

        animateCounter(totalLimit, summary.total_budget, true);
        animateCounter(totalSpent, summary.total_spent, true);
        animateCounter(totalRemaining, summary.remaining, true);

        renderBudgetsGrid(window.state.budgets);
    } catch (err) {
        console.error('Failed to load budgets:', err);
    }
}
window.loadBudgets = loadBudgets;

function renderBudgetsGrid(budgets) {
    const grid = document.getElementById('budgetsListGrid');
    if (!grid) return;

    grid.innerHTML = '';
    if (budgets.length === 0) {
        grid.innerHTML = '<p class="text-secondary">No category budget limits set.</p>';
        return;
    }

    budgets.forEach((b, idx) => {
        const pct = Math.min(b.percentage, 100);
        let colorClass = 'progress-green';
        if (b.percentage >= 95) colorClass = 'progress-red';
        else if (b.percentage >= 75) colorClass = 'progress-yellow';

        const card = document.createElement('div');
        card.className = `budget-card stagger-item stagger-${(idx % 4) + 1}`;
        card.innerHTML = `
            <div class="budget-card-header">
                <span class="budget-category-name">${escapeHtml(b.category)}</span>
                <div>
                    ${b.over_budget ? `<span class="over-budget-tag"><i class="fa-solid fa-triangle-exclamation"></i> Over by ${formatRupee(b.over_amount)}</span>` : `<span class="budget-amount">${formatRupee(b.spent)} / ${formatRupee(b.monthly_limit)}</span>`}
                    <button class="btn-icon btn-sm ml-6" title="Edit Budget Limit" onclick="editSingleBudget('${escapeHtml(b.category)}', ${b.monthly_limit})">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                </div>
            </div>
            <div class="progress-track">
                <div class="progress-fill ${colorClass}" style="width: ${pct}%;"></div>
            </div>
            <div class="budget-footer">
                <span>${b.percentage}% used</span>
                <span>Remaining: ${formatRupee(Math.max(0, b.monthly_limit - b.spent))}</span>
            </div>
        `;
        grid.appendChild(card);
    });
}
window.renderBudgetsGrid = renderBudgetsGrid;

async function openSingleBudgetModal(presetCategory = null, presetLimit = null) {
    if (window.state.expenseCategories.length === 0) {
        const catRes = await apiRequest('/categories?type=expense');
        window.state.expenseCategories = catRes.categories || [];
    }

    const select = document.getElementById('singleBudgetCategory');
    const input = document.getElementById('singleBudgetLimit');
    const modal = document.getElementById('singleBudgetModal');

    if (!select || !input || !modal) return;

    select.innerHTML = '';
    window.state.expenseCategories.forEach(c => {
        const escaped = escapeHtml(c.name);
        select.innerHTML += `<option value="${escaped}">${escaped}</option>`;
    });

    if (presetCategory) select.value = presetCategory;
    input.value = presetLimit !== null ? presetLimit : 5000.0;
    modal.classList.remove('hidden');
}
window.openSingleBudgetModal = openSingleBudgetModal;

function editSingleBudget(category, currentLimit) {
    openSingleBudgetModal(category, currentLimit);
}
window.editSingleBudget = editSingleBudget;

function closeSingleBudgetModal() {
    const modal = document.getElementById('singleBudgetModal');
    if (modal) modal.classList.add('hidden');
}
window.closeSingleBudgetModal = closeSingleBudgetModal;

async function handleSingleBudgetSubmit(e) {
    e.preventDefault();
    const category = document.getElementById('singleBudgetCategory').value;
    const limit = parseFloat(document.getElementById('singleBudgetLimit').value) || 0;

    try {
        await apiRequest('/budgets', 'POST', { category, monthly_limit: limit });
        showToast(`Budget for ${category} set to ${formatRupee(limit)}!`, 'success');
        triggerConfetti();
        closeSingleBudgetModal();
        await loadBudgets();
    } catch (err) {
        showToast('Failed to save budget limit: ' + err.message, 'error');
    }
}
window.handleSingleBudgetSubmit = handleSingleBudgetSubmit;

function openBudgetModal() {
    const container = document.getElementById('budgetInputsContainer');
    const modal = document.getElementById('budgetModal');
    if (!container || !modal) return;

    container.innerHTML = '';
    const budgetMap = {};
    window.state.budgets.forEach(b => { budgetMap[b.category] = b.monthly_limit; });

    const categories = window.state.expenseCategories.length ? window.state.expenseCategories.map(c => c.name) : [
        'Food & Dining', 'Rent & Housing', 'Utilities', 'Entertainment', 'Transport', 'Shopping', 'Healthcare', 'Other'
    ];

    categories.forEach(cat => {
        const val = budgetMap[cat] !== undefined ? budgetMap[cat] : 5000.0;
        const row = document.createElement('div');
        row.className = 'budget-input-row';
        row.innerHTML = `
            <label for="budget_${cat}">${escapeHtml(cat)}</label>
            <input type="number" id="budget_${cat}" data-category="${escapeHtml(cat)}" step="500" min="0" value="${val.toFixed(0)}">
        `;
        container.appendChild(row);
    });

    modal.classList.remove('hidden');
}
window.openBudgetModal = openBudgetModal;

function closeBudgetModal() {
    const modal = document.getElementById('budgetModal');
    if (modal) modal.classList.add('hidden');
}
window.closeBudgetModal = closeBudgetModal;

async function handleBudgetSubmit(e) {
    e.preventDefault();
    const container = document.getElementById('budgetInputsContainer');
    if (!container) return;

    const inputs = container.querySelectorAll('input');
    try {
        for (const input of inputs) {
            const category = input.getAttribute('data-category');
            const limit = parseFloat(input.value) || 0;
            await apiRequest('/budgets', 'POST', { category, monthly_limit: limit });
        }
        showToast('All category budget limits updated!', 'success');
        triggerConfetti();
        closeBudgetModal();
        await loadBudgets();
    } catch (err) {
        showToast('Failed to update budgets: ' + err.message, 'error');
    }
}
window.handleBudgetSubmit = handleBudgetSubmit;
