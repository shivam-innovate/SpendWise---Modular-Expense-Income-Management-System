

async function loadIncomeCategoriesOptions() {
    try {
        await ensureAuthenticated();
        const res = await apiRequest('/categories?type=income');
        window.state.incomeCategories = res.categories || [];

        const categoryFilter = document.getElementById('incCategoryFilter');
        const incomeCategorySelect = document.getElementById('incomeCategory');

        if (!categoryFilter) return;

        const previousFilter = categoryFilter.value || 'All';
        let filterHtml = '<option value="All">All Income Categories</option>';
        let modalHtml = '';

        window.state.incomeCategories.forEach(c => {
            const escapedName = escapeHtml(c.name);
            filterHtml += `<option value="${escapedName}">${escapedName}</option>`;
            modalHtml += `<option value="${escapedName}">${escapedName}</option>`;
        });

        categoryFilter.innerHTML = filterHtml;
        if (incomeCategorySelect) incomeCategorySelect.innerHTML = modalHtml;

        if (previousFilter && Array.from(categoryFilter.options).some(o => o.value === previousFilter)) {
            categoryFilter.value = previousFilter;
        } else {
            categoryFilter.value = 'All';
        }
    } catch (err) {
        console.error('Failed to load income categories:', err);
    }
}
window.loadIncomeCategoriesOptions = loadIncomeCategoriesOptions;

async function loadIncomes() {
    try {
        await ensureAuthenticated();
        const categoryFilter = document.getElementById('incCategoryFilter');
        const searchInput = document.getElementById('incSearchInput');
        const tagFilter = document.getElementById('incTagFilter');
        const startDateInput = document.getElementById('incStartDate');
        const endDateInput = document.getElementById('incEndDate');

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

        const res = await apiRequest(`/incomes${queryString}`);
        window.state.incomes = res.incomes || [];
        renderIncomeTable(window.state.incomes);
    } catch (err) {
        console.error('Failed to load incomes:', err);
    }
}
window.loadIncomes = loadIncomes;

function renderIncomeTable(incomes) {
    const tbody = document.getElementById('incomesTableBody');
    const noMsg = document.getElementById('noIncomesMessage');
    if (!tbody) return;

    tbody.innerHTML = '';
    if (incomes.length === 0) {
        if (noMsg) noMsg.classList.remove('hidden');
        return;
    }

    if (noMsg) noMsg.classList.add('hidden');
    incomes.forEach((inc, idx) => {
        const tr = document.createElement('tr');
        tr.className = `stagger-item stagger-${(idx % 4) + 1}`;
        const modeIcon = getPaymentModeIcon(inc.payment_mode);
        const recurringBadge = inc.is_recurring 
            ? `<span class="recurring-badge"><i class="fa-solid fa-rotate"></i> ${escapeHtml(inc.frequency || 'Monthly')}</span>`
            : '';
        const tagsHtml = (inc.tags || '').split(',').filter(t => t.trim()).map(t => `<span class="tag-chip">#${escapeHtml(t.trim())}</span>`).join('');

        tr.innerHTML = `
            <td>${escapeHtml(inc.date)}</td>
            <td><span class="mode-badge">${modeIcon} ${escapeHtml(inc.payment_mode || 'Net Banking')}</span> ${recurringBadge}</td>
            <td><span class="category-badge" style="background-color: var(--success-light); color: var(--success-color);">${escapeHtml(inc.category)}</span></td>
            <td><div>${escapeHtml(inc.note || '-')}</div><div>${tagsHtml}</div></td>
            <td class="text-right amount-text text-success">+${formatRupee(inc.amount)}</td>
            <td class="text-center">
                <button class="btn-icon" title="Edit" onclick="editIncome(${inc.id})"><i class="fa-solid fa-pen-to-square"></i></button>
                <button class="btn-icon btn-icon-danger" title="Delete" onclick="deleteIncome(${inc.id})"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}
window.renderIncomeTable = renderIncomeTable;

async function openAddIncomeModal() {
    await loadIncomeCategoriesOptions();
    const title = document.getElementById('incomeModalTitle');
    const idInput = document.getElementById('incomeIdInput');
    const form = document.getElementById('incomeForm');
    const modeSelect = document.getElementById('incomePaymentMode');
    const dateInput = document.getElementById('incomeDate');
    const modal = document.getElementById('incomeModal');

    if (title) title.innerHTML = '<i class="fa-solid fa-sack-dollar"></i> Add New Income';
    if (idInput) idInput.value = '';
    if (form) form.reset();
    if (modeSelect) modeSelect.value = 'Net Banking';
    if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];
    if (modal) modal.classList.remove('hidden');
}
window.openAddIncomeModal = openAddIncomeModal;

async function editIncome(id) {
    const inc = window.state.incomes.find(item => item.id === id);
    if (!inc) return;

    await loadIncomeCategoriesOptions();
    const title = document.getElementById('incomeModalTitle');
    const idInput = document.getElementById('incomeIdInput');
    const amountInput = document.getElementById('incomeAmount');
    const catSelect = document.getElementById('incomeCategory');
    const modeSelect = document.getElementById('incomePaymentMode');
    const dateInput = document.getElementById('incomeDate');
    const recCheck = document.getElementById('incomeIsRecurring');
    const freqSelect = document.getElementById('incomeFrequency');
    const tagsInput = document.getElementById('incomeTags');
    const noteInput = document.getElementById('incomeNote');
    const modal = document.getElementById('incomeModal');

    if (title) title.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Edit Income';
    if (idInput) idInput.value = inc.id;
    if (amountInput) amountInput.value = inc.amount;
    if (catSelect) catSelect.value = inc.category;
    if (modeSelect) modeSelect.value = inc.payment_mode || 'Net Banking';
    if (dateInput) dateInput.value = inc.date;
    if (recCheck) recCheck.checked = Boolean(inc.is_recurring);
    if (freqSelect) freqSelect.value = inc.frequency || 'monthly';
    if (tagsInput) tagsInput.value = inc.tags || '';
    if (noteInput) noteInput.value = inc.note || '';

    if (modal) modal.classList.remove('hidden');
}
window.editIncome = editIncome;

function closeIncomeModal() {
    const modal = document.getElementById('incomeModal');
    if (modal) modal.classList.add('hidden');
}
window.closeIncomeModal = closeIncomeModal;

async function handleIncomeSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('incomeIdInput').value;
    const amount = parseFloat(document.getElementById('incomeAmount').value);
    const category = document.getElementById('incomeCategory').value;
    const payment_mode = document.getElementById('incomePaymentMode').value;
    const date = document.getElementById('incomeDate').value;
    const is_recurring = document.getElementById('incomeIsRecurring').checked ? 1 : 0;
    const frequency = document.getElementById('incomeFrequency').value;
    const tags = document.getElementById('incomeTags').value.trim();
    const note = document.getElementById('incomeNote').value.trim();

    const payload = { is_income: 1, amount, category, payment_mode, date, is_recurring, frequency, tags, note };

    try {
        if (id) {
            await apiRequest(`/expenses/${id}`, 'PUT', payload);
            showToast('Income updated successfully!', 'success');
        } else {
            await apiRequest('/expenses', 'POST', payload);
            showToast('Income entry added!', 'success');
            triggerConfetti();
        }
        closeIncomeModal();
        await loadIncomes();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
window.handleIncomeSubmit = handleIncomeSubmit;

async function deleteIncome(id) {
    if (!confirm('Are you sure you want to delete this income entry?')) return;
    try {
        await apiRequest(`/expenses/${id}`, 'DELETE');
        showToast('Income entry deleted successfully!', 'success');
        await loadIncomes();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
window.deleteIncome = deleteIncome;
