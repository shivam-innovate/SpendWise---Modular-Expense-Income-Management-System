

async function loadReports() {
    try {
        await ensureAuthenticated();
        const res = await apiRequest('/reports/analytics');
        renderReportYearlyChart(res.yearly_trend || []);
        renderReportCategoryChart(res.category_summary || []);

        const combinedSummary = [
            ...(res.category_summary || []).map(i => ({ ...i, type: 'Expense' })),
            ...(res.income_category_summary || []).map(i => ({ ...i, type: 'Income' }))
        ];
        renderReportCategoryTable(combinedSummary);
    } catch (err) {
        console.error('Failed to load reports analytics:', err);
    }
}
window.loadReports = loadReports;

function renderReportYearlyChart(trendData) {
    const canvas = document.getElementById('reportYearlyChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (window.state.charts.reportYearly) window.state.charts.reportYearly.destroy();

    const labels = trendData.map(t => {
        const [yr, mo] = t.month.split('-');
        return new Date(yr, parseInt(mo) - 1, 1).toLocaleString('default', { month: 'short', year: '2-digit' });
    });

    window.state.charts.reportYearly = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels.length ? labels : ['No Data'],
            datasets: [
                {
                    label: 'Monthly Expenses (₹)',
                    data: trendData.map(t => t.expense_total),
                    borderColor: '#4f46e5',
                    backgroundColor: 'rgba(79, 70, 229, 0.1)',
                    fill: true,
                    tension: 0.3
                },
                {
                    label: 'Monthly Income (₹)',
                    data: trendData.map(t => t.income_total),
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    fill: true,
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            animation: { duration: 1200, easing: 'easeInOutQuart' },
            scales: {
                x: { ticks: { color: getChartTextColor() } },
                y: { 
                    ticks: { 
                        color: getChartTextColor(),
                        callback: function(val) { return '₹' + val.toLocaleString('en-IN'); }
                    } 
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(context) { return `${context.dataset.label}: ${formatRupee(context.raw)}`; }
                    }
                }
            }
        }
    });
}
window.renderReportYearlyChart = renderReportYearlyChart;

function renderReportCategoryChart(categoryData) {
    const canvas = document.getElementById('reportCategoryChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (window.state.charts.reportCategory) window.state.charts.reportCategory.destroy();

    const labels = categoryData.map(c => c.category);
    const dataValues = categoryData.map(c => c.total);

    window.state.charts.reportCategory = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels.length ? labels : ['No Data'],
            datasets: [{
                label: 'Expense Category Total (₹)',
                data: dataValues.length ? dataValues : [0],
                backgroundColor: '#6366f1',
                borderRadius: 6
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            animation: { duration: 1200, easing: 'easeInOutQuart' },
            scales: {
                x: { ticks: { color: getChartTextColor() } },
                y: { 
                    ticks: { 
                        color: getChartTextColor(),
                        callback: function(val) { return '₹' + val.toLocaleString('en-IN'); }
                    } 
                }
            },
            plugins: { 
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) { return `Total: ${formatRupee(context.raw)}`; }
                    }
                }
            }
        }
    });
}
window.renderReportCategoryChart = renderReportCategoryChart;

function renderReportCategoryTable(summary) {
    const tbody = document.getElementById('reportCategoryTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';
    if (summary.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-secondary">No data available.</td></tr>';
        return;
    }

    summary.forEach((item, idx) => {
        const tr = document.createElement('tr');
        tr.className = `stagger-item stagger-${(idx % 4) + 1}`;
        const typeBadge = item.type === 'Income'
            ? `<span class="type-badge-income">Income</span>`
            : `<span class="type-badge-expense">Expense</span>`;

        tr.innerHTML = `
            <td><strong>${escapeHtml(item.category)}</strong></td>
            <td>${typeBadge}</td>
            <td>${item.count} entries</td>
            <td class="text-right amount-text">${formatRupee(item.total)}</td>
        `;
        tbody.appendChild(tr);
    });
}
window.renderReportCategoryTable = renderReportCategoryTable;

async function exportCsvData(is_income_flag = 0) {
    try {
        await ensureAuthenticated();
        const endpoint = is_income_flag === 1 ? '/incomes' : '/expenses';
        const res = await apiRequest(endpoint);
        const records = is_income_flag === 1 ? (res.incomes || []) : (res.expenses || []);

        if (records.length === 0) {
            showToast(`No ${is_income_flag === 1 ? 'income' : 'expense'} data to export.`, 'info');
            return;
        }

        let csvContent = 'Date,PaymentMode,Category,Amount (₹),Recurring,Tags,SourceOrNote\n';
        records.forEach(r => {
            const noteClean = `"${(r.note || '').replace(/"/g, '""')}"`;
            const tagsClean = `"${(r.tags || '').replace(/"/g, '""')}"`;
            const recStr = r.is_recurring ? `Recurring (${r.frequency})` : 'Normal';
            csvContent += `${r.date},${r.payment_mode || 'Card'},"${r.category}",${r.amount},${recStr},${tagsClean},${noteClean}\n`;
        });

        const filename = is_income_flag === 1 
            ? `SpendWise_Income_Records_${new Date().toISOString().split('T')[0]}.csv`
            : `SpendWise_Expense_Records_${new Date().toISOString().split('T')[0]}.csv`;

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        showToast(`${is_income_flag === 1 ? 'Income' : 'Expense'} CSV downloaded successfully!`, 'success');
        triggerConfetti();
    } catch (err) {
        showToast('Failed to export CSV: ' + err.message, 'error');
    }
}
window.exportCsvData = exportCsvData;

function loadSettings() {
    if (!window.state.user) return;
    const nameInput = document.getElementById('settingsName');
    const emailInput = document.getElementById('settingsEmail');
    const memberInput = document.getElementById('settingsMemberSince');

    if (nameInput) nameInput.value = window.state.user.name || '';
    if (emailInput) emailInput.value = window.state.user.email || '';
    if (memberInput) {
        if (window.state.user.created_at) {
            memberInput.value = new Date(window.state.user.created_at).toLocaleDateString('en-IN');
        } else {
            memberInput.value = 'Active User';
        }
    }
}
window.loadSettings = loadSettings;

async function handleProfileSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('settingsName').value.trim();
    const email = document.getElementById('settingsEmail').value.trim();

    try {
        const res = await apiRequest('/auth/profile', 'PUT', { name, email });
        window.state.user = res.user;
        localStorage.setItem('userData', JSON.stringify(res.user));

        const sidebarName = document.getElementById('sidebarUserName');
        const sidebarAvatar = document.getElementById('sidebarAvatar');
        if (sidebarName) sidebarName.textContent = name;
        if (sidebarAvatar) sidebarAvatar.textContent = name.charAt(0).toUpperCase();

        showToast('Profile details updated successfully!', 'success');
        triggerConfetti();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
window.handleProfileSubmit = handleProfileSubmit;
