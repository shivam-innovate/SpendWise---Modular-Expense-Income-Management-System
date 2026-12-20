

async function loadExpenseCategoriesOptions() {
    try {
        await ensureAuthenticated();
        const res = await apiRequest('/categories?type=expense');
        window.state.expenseCategories = res.categories || [];

        const categoryFilter = document.getElementById('expCategoryFilter');
        const expenseCategorySelect = document.getElementById('expenseCategory');

        if (!categoryFilter) return;

        const previousFilter = categoryFilter.value || 'All';
        let filterHtml = '<option value="All">All Categories</option>';
        let modalHtml = '';

        window.state.expenseCategories.forEach(c => {
            const escapedName = escapeHtml(c.name);
            filterHtml += `<option value="${escapedName}">${escapedName}</option>`;
            modalHtml += `<option value="${escapedName}">${escapedName}</option>`;
        });

        categoryFilter.innerHTML = filterHtml;
        if (expenseCategorySelect) expenseCategorySelect.innerHTML = modalHtml;

        if (previousFilter && Array.from(categoryFilter.options).some(o => o.value === previousFilter)) {
            categoryFilter.value = previousFilter;
        } else {
            categoryFilter.value = 'All';
        }
    } catch (err) {
        console.error('Failed to load expense categories:', err);
    }
}
window.loadExpenseCategoriesOptions = loadExpenseCategoriesOptions;

async function loadExpenses() {
    try {
        await ensureAuthenticated();
        const categoryFilter = document.getElementById('expCategoryFilter');
        const searchInput = document.getElementById('expSearchInput');
        const tagFilter = document.getElementById('expTagFilter');
        const startDateInput = document.getElementById('expStartDate');
        const endDateInput = document.getElementById('expEndDate');

        const category = categoryFilter ? categoryFilter.value : 'All';
        const search = searchInput ? searchInput.value.trim() : '';
        const tag = tagFilter ? tagFilter.value.trim() : '';
        const startDate = startDateInput ? startDateInput.value : '';
        const endDate = endDateInput ? endDateInput.value : '';

        let queryParams = [];
        if (category && category !== 'All') queryParams.push(`category=${encodeURIComponent(category)}`);
        if (search) queryParams.push(`search=${encodeURIComponent(search)}`);
        if (tag) queryParams.push(`tag=${encodeURIComponent(tag)}`);
        if (startDate) queryParams.push(`start_date=${encodeURIComponent(startDate)}`);
        if (endDate) queryParams.push(`end_date=${encodeURIComponent(endDate)}`);

        const queryString = queryParams.length ? `?${queryParams.join('&')}` : '';

        const res = await apiRequest(`/expenses${queryString}`);
        window.state.expenses = res.expenses || [];
        renderExpenseTable(window.state.expenses);
    } catch (err) {
        console.error('Failed to load expenses:', err);
    }
}
window.loadExpenses = loadExpenses;

function renderExpenseTable(expenses) {
    const tbody = document.getElementById('expensesTableBody');
    const noMsg = document.getElementById('noExpensesMessage');
    if (!tbody) return;

    tbody.innerHTML = '';
    if (expenses.length === 0) {
        if (noMsg) noMsg.classList.remove('hidden');
        return;
    }

    if (noMsg) noMsg.classList.add('hidden');
    expenses.forEach((exp, idx) => {
        const tr = document.createElement('tr');
        tr.className = `stagger-item stagger-${(idx % 4) + 1}`;
        const modeIcon = getPaymentModeIcon(exp.payment_mode);
        const recurringBadge = exp.is_recurring 
            ? `<span class="recurring-badge"><i class="fa-solid fa-rotate"></i> ${escapeHtml(exp.frequency || 'Monthly')}</span>`
            : '';
        const tagsHtml = (exp.tags || '').split(',').filter(t => t.trim()).map(t => `<span class="tag-chip">#${escapeHtml(t.trim())}</span>`).join('');

        tr.innerHTML = `
            <td>${escapeHtml(exp.date)}</td>
            <td><span class="mode-badge">${modeIcon} ${escapeHtml(exp.payment_mode || 'UPI')}</span> ${recurringBadge}</td>
            <td><span class="category-badge" style="background-color: var(--primary-light); color: var(--primary-color);">${escapeHtml(exp.category)}</span></td>
            <td><div>${escapeHtml(exp.note || '-')}</div><div>${tagsHtml}</div></td>
            <td class="text-right amount-text">-${formatRupee(exp.amount)}</td>
            <td class="text-center">
                <button class="btn-icon" title="Edit" onclick="editExpense(${exp.id})"><i class="fa-solid fa-pen-to-square"></i></button>
                <button class="btn-icon btn-icon-danger" title="Delete" onclick="deleteExpense(${exp.id})"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}
window.renderExpenseTable = renderExpenseTable;

async function openAddExpenseModal() {
    await loadExpenseCategoriesOptions();
    const title = document.getElementById('expenseModalTitle');
    const idInput = document.getElementById('expenseIdInput');
    const form = document.getElementById('expenseForm');
    const modeSelect = document.getElementById('expensePaymentMode');
    const dateInput = document.getElementById('expenseDate');
    const modal = document.getElementById('expenseModal');

    if (title) title.innerHTML = '<i class="fa-solid fa-plus-circle"></i> Add New Expense';
    if (idInput) idInput.value = '';
    if (form) form.reset();
    if (modeSelect) modeSelect.value = 'UPI';
    if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];
    if (modal) modal.classList.remove('hidden');
}
window.openAddExpenseModal = openAddExpenseModal;

async function editExpense(id) {
    const exp = window.state.expenses.find(item => item.id === id);
    if (!exp) return;

    await loadExpenseCategoriesOptions();
    const title = document.getElementById('expenseModalTitle');
    const idInput = document.getElementById('expenseIdInput');
    const amountInput = document.getElementById('expenseAmount');
    const catSelect = document.getElementById('expenseCategory');
    const modeSelect = document.getElementById('expensePaymentMode');
    const dateInput = document.getElementById('expenseDate');
    const recCheck = document.getElementById('expenseIsRecurring');
    const freqSelect = document.getElementById('expenseFrequency');
    const tagsInput = document.getElementById('expenseTags');
    const noteInput = document.getElementById('expenseNote');
    const modal = document.getElementById('expenseModal');

    if (title) title.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Edit Expense';
    if (idInput) idInput.value = exp.id;
    if (amountInput) amountInput.value = exp.amount;
    if (catSelect) catSelect.value = exp.category;
    if (modeSelect) modeSelect.value = exp.payment_mode || 'UPI';
    if (dateInput) dateInput.value = exp.date;
    if (recCheck) recCheck.checked = Boolean(exp.is_recurring);
    if (freqSelect) freqSelect.value = exp.frequency || 'monthly';
    if (tagsInput) tagsInput.value = exp.tags || '';
    if (noteInput) noteInput.value = exp.note || '';

    if (modal) modal.classList.remove('hidden');
}
window.editExpense = editExpense;

function closeExpenseModal() {
    const modal = document.getElementById('expenseModal');
    if (modal) modal.classList.add('hidden');
}
window.closeExpenseModal = closeExpenseModal;

async function handleExpenseSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('expenseIdInput').value;
    const amount = parseFloat(document.getElementById('expenseAmount').value);
    const category = document.getElementById('expenseCategory').value;
    const payment_mode = document.getElementById('expensePaymentMode').value;
    const date = document.getElementById('expenseDate').value;
    const is_recurring = document.getElementById('expenseIsRecurring').checked ? 1 : 0;
    const frequency = document.getElementById('expenseFrequency').value;
    const tags = document.getElementById('expenseTags').value.trim();
    const note = document.getElementById('expenseNote').value.trim();

    const payload = { is_income: 0, amount, category, payment_mode, date, is_recurring, frequency, tags, note };

    try {
        if (id) {
            await apiRequest(`/expenses/${id}`, 'PUT', payload);
            showToast('Expense updated successfully!', 'success');
        } else {
            await apiRequest('/expenses', 'POST', payload);
            showToast('Expense added successfully!', 'success');
            triggerConfetti();
        }
        closeExpenseModal();
        await loadExpenses();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
window.handleExpenseSubmit = handleExpenseSubmit;

async function deleteExpense(id) {
    if (!confirm('Are you sure you want to delete this expense?')) return;
    try {
        await apiRequest(`/expenses/${id}`, 'DELETE');
        showToast('Expense deleted successfully!', 'success');
        await loadExpenses();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
window.deleteExpense = deleteExpense;
