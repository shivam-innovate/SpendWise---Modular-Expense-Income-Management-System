

async function loadDashboard() {
    try {
        await ensureAuthenticated();
        const stats = await apiRequest('/dashboard/stats');

        const kpiIncome = document.getElementById('kpiMonthlyIncome');
        const kpiOverallInc = document.getElementById('kpiOverallIncomeText');
        const kpiSpend = document.getElementById('kpiMonthlySpend');
        const kpiOverallSpend = document.getElementById('kpiOverallSpendText');
        const kpiRecords = document.getElementById('kpiTotalRecords');

        animateCounter(kpiIncome, stats.monthly_income, true);
        if (kpiOverallInc) kpiOverallInc.textContent = `Overall: ${formatRupee(stats.overall_income)}`;

        animateCounter(kpiSpend, stats.monthly_expenses, true);
        if (kpiOverallSpend) kpiOverallSpend.textContent = `Overall: ${formatRupee(stats.overall_expenses)}`;

        animateCounter(kpiRecords, stats.total_transactions, false);

        const topCat = document.getElementById('quickTopCategory');
        const topCatAmt = document.getElementById('quickTopCategoryAmt');
        if (topCat && topCatAmt) {
            if (stats.category_wise && stats.category_wise.length > 0) {
                topCat.textContent = stats.category_wise[0].category;
                topCatAmt.textContent = `${formatRupee(stats.category_wise[0].total)} total`;
            } else {
                topCat.textContent = '-';
                topCatAmt.textContent = '₹0.00 spend';
            }
        }

        const highAmt = document.getElementById('quickHighestExpAmt');
        const highNote = document.getElementById('quickHighestExpNote');
        if (highAmt && highNote) {
            const highest = stats.highest_single_expense || {};
            highAmt.textContent = formatRupee(highest.amount || 0);
            highNote.textContent = highest.note || highest.category || '-';
        }

        const avgDaily = document.getElementById('quickAvgDaily');
        if (avgDaily) {
            avgDaily.textContent = `${formatRupee(stats.avg_daily_spend || 0)} / day`;
        }

        renderNotificationAlerts(stats.alerts || []);
        renderRecentTransactions(stats.recent_transactions || []);

        const pieData = window.state.dashPieMode === 'expense' ? (stats.category_wise || []) : (stats.income_category_wise || []);
        renderDashPieChart(pieData, window.state.dashPieMode);
        renderDashBarChart(stats.monthly_trend || []);

    } catch (err) {
        console.error('Failed to load dashboard:', err);
    }
}
window.loadDashboard = loadDashboard;

function renderNotificationAlerts(alerts) {
    window.state.alerts = alerts;
    const badge = document.getElementById('notifBadge');
    const list = document.getElementById('notifList');

    if (!badge || !list) return;

    if (alerts.length > 0) {
        badge.textContent = alerts.length;
        badge.classList.remove('hidden');

        list.innerHTML = '';
        alerts.forEach(a => {
            const div = document.createElement('div');
            div.className = 'notif-item';
            div.innerHTML = `
                <div class="text-danger"><strong><i class="fa-solid fa-triangle-exclamation"></i> ${escapeHtml(a.category)}</strong></div>
                <div>Exceeded budget limit by <strong>${formatRupee(a.over_by)}</strong> (${formatRupee(a.spent)} / ${formatRupee(a.limit)})</div>
            `;
            list.appendChild(div);
        });
    } else {
        badge.classList.add('hidden');
        list.innerHTML = '<p class="text-secondary p-12">No budget alerts right now.</p>';
    }
}
window.renderNotificationAlerts = renderNotificationAlerts;

function renderRecentTransactions(transactions) {
    const tbody = document.getElementById('dashRecentTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';
    if (transactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-secondary">No recent transactions recorded.</td></tr>';
        return;
    }

    transactions.forEach((t, idx) => {
        const tr = document.createElement('tr');
        tr.className = `stagger-item stagger-${(idx % 4) + 1}`;
        const modeIcon = getPaymentModeIcon(t.payment_mode);
        const typeBadge = t.is_income 
            ? `<span class="type-badge-income"><i class="fa-solid fa-arrow-down"></i> Income</span>`
            : `<span class="type-badge-expense"><i class="fa-solid fa-arrow-up"></i> Expense</span>`;

        tr.innerHTML = `
            <td>${escapeHtml(t.date)}</td>
            <td>${typeBadge} <span class="mode-badge">${modeIcon} ${escapeHtml(t.payment_mode || 'UPI')}</span></td>
            <td><span class="category-badge" style="background-color: var(--primary-light); color: var(--primary-color);">${escapeHtml(t.category)}</span></td>
            <td>${escapeHtml(t.note || '-')}</td>
            <td class="text-right amount-text ${t.is_income ? 'text-success' : ''}">${t.is_income ? '+' : '-'}${formatRupee(t.amount)}</td>
        `;
        tbody.appendChild(tr);
    });
}
window.renderRecentTransactions = renderRecentTransactions;

function getChartTextColor() {
    return window.state.theme === 'dark' ? '#94a3b8' : '#64748b';
}
window.getChartTextColor = getChartTextColor;

function renderDashPieChart(categoryData, mode = 'expense') {
    const canvas = document.getElementById('dashCategoryPieChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (window.state.charts.dashPie) window.state.charts.dashPie.destroy();

    const labels = categoryData.map(c => c.category);
    const dataValues = categoryData.map(c => c.total);

    const expenseColors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6', '#ec4899', '#f97316'];
    const incomeColors = ['#10b981', '#06b6d4', '#8b5cf6', '#3b82f6', '#ec4899', '#f59e0b'];
    const selectedColors = mode === 'income' ? incomeColors : expenseColors;

    window.state.charts.dashPie = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels.length ? labels : ['No Data'],
            datasets: [{
                data: dataValues.length ? dataValues : [1],
                backgroundColor: selectedColors.slice(0, Math.max(1, labels.length)),
                borderWidth: 2,
                borderColor: window.state.theme === 'dark' ? '#161e2e' : '#ffffff'
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            animation: { animateScale: true, animateRotate: true, duration: 1200 },
            plugins: {
                legend: { position: 'right', labels: { color: getChartTextColor(), font: { family: 'Inter', size: 11 } } },
                tooltip: {
                    callbacks: {
                        label: function(context) { return `${context.label}: ${formatRupee(context.raw)}`; }
                    }
                }
            },
            cutout: '65%'
        }
    });
}
window.renderDashPieChart = renderDashPieChart;

function renderDashBarChart(trendData) {
    const canvas = document.getElementById('dashMonthlyBarChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (window.state.charts.dashBar) window.state.charts.dashBar.destroy();

    const labels = trendData.map(t => {
        const [yr, mo] = t.month.split('-');
        return new Date(yr, parseInt(mo) - 1, 1).toLocaleString('default', { month: 'short' });
    });
    const expenseValues = trendData.map(t => t.expense_total);
    const incomeValues = trendData.map(t => t.income_total);

    window.state.charts.dashBar = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels.length ? labels : ['No Data'],
            datasets: [
                {
                    label: 'Expenses (₹)',
                    data: expenseValues.length ? expenseValues : [0],
                    backgroundColor: '#4f46e5',
                    borderRadius: 6
                },
                {
                    label: 'Income (₹)',
                    data: incomeValues.length ? incomeValues : [0],
                    backgroundColor: '#10b981',
                    borderRadius: 6
                }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            animation: { duration: 1200, easing: 'easeInOutQuart' },
            scales: {
                x: { ticks: { color: getChartTextColor() }, grid: { display: false } },
                y: { 
                    ticks: { 
                        color: getChartTextColor(),
                        callback: function(val) { return '₹' + val.toLocaleString('en-IN'); }
                    }, 
                    grid: { color: window.state.theme === 'dark' ? '#273549' : '#e2e8f0' } 
                }
            },
            plugins: { 
                legend: { display: true, labels: { color: getChartTextColor() } },
                tooltip: {
                    callbacks: {
                        label: function(context) { return `${context.dataset.label}: ${formatRupee(context.raw)}`; }
                    }
                }
            }
        }
    });
}
window.renderDashBarChart = renderDashBarChart;

function setup3DParallax() {
    const banner = document.getElementById('dashBanner');
    if (!banner) return;

    banner.addEventListener('mousemove', (e) => {
        const rect = banner.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        const tiltX = (y / rect.height) * -12;
        const tiltY = (x / rect.width) * 12;
        banner.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale(1.01)`;
    });

    banner.addEventListener('mouseleave', () => {
        banner.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)';
    });
}
window.setup3DParallax = setup3DParallax;
