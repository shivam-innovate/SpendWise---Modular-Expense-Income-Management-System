
async function loadCategoriesPage() {
    try {
        await ensureAuthenticated();
        const res = await apiRequest(`/categories?type=${window.state.catTabMode}`);
        const categories = res.categories || [];
        renderCategoriesGrid(categories);
    } catch (err) {
        console.error('Failed to load categories:', err);
    }
}
window.loadCategoriesPage = loadCategoriesPage;

function renderCategoriesGrid(categories) {
    const grid = document.getElementById('categoriesGrid');
    if (!grid) return;

    grid.innerHTML = '';
    if (categories.length === 0) {
        grid.innerHTML = `<p class="text-secondary">No ${window.state.catTabMode} categories created yet.</p>`;
        return;
    }

    categories.forEach((c, idx) => {
        const card = document.createElement('div');
        card.className = `category-card stagger-item stagger-${(idx % 4) + 1}`;
        card.innerHTML = `
            <div class="category-card-header">
                <div class="category-card-title">
                    <div class="category-icon-box" style="background-color: ${c.color || '#4f46e5'};">
                        <i class="fa-solid ${c.icon || 'fa-tags'}"></i>
                    </div>
                    <span>${escapeHtml(c.name)}</span>
                </div>
                <div>
                    <button class="btn-icon" title="Edit" onclick="editCategory(${c.id})"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-icon btn-icon-danger" title="Delete" onclick="deleteCategory(${c.id})"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
            <div class="category-card-body">
                <span>Total Amount: <strong>${formatRupee(c.total_spent)}</strong></span>
                <span>${c.expense_count || 0} entries</span>
            </div>
        `;
        grid.appendChild(card);
    });
}
window.renderCategoriesGrid = renderCategoriesGrid;

function openAddCategoryModal() {
    const title = document.getElementById('categoryModalTitle');
    const idInput = document.getElementById('categoryIdInput');
    const form = document.getElementById('categoryForm');
    const typeSelect = document.getElementById('categoryTypeSelect');
    const colorInput = document.getElementById('categoryColor');
    const modal = document.getElementById('categoryModal');

    if (title) title.innerHTML = '<i class="fa-solid fa-folder-plus"></i> Add Custom Category';
    if (idInput) idInput.value = '';
    if (form) form.reset();
    if (typeSelect) typeSelect.value = window.state.catTabMode;
    if (colorInput) colorInput.value = window.state.catTabMode === 'income' ? '#10b981' : '#4f46e5';
    if (modal) modal.classList.remove('hidden');
}
window.openAddCategoryModal = openAddCategoryModal;

async function editCategory(id) {
    await ensureAuthenticated();
    const res = await apiRequest(`/categories?type=${window.state.catTabMode}`);
    const cat = (res.categories || []).find(item => item.id === id);
    if (!cat) return;

    const title = document.getElementById('categoryModalTitle');
    const idInput = document.getElementById('categoryIdInput');
    const typeSelect = document.getElementById('categoryTypeSelect');
    const nameInput = document.getElementById('categoryName');
    const iconSelect = document.getElementById('categoryIcon');
    const colorInput = document.getElementById('categoryColor');
    const modal = document.getElementById('categoryModal');

    if (title) title.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Edit Category';
    if (idInput) idInput.value = cat.id;
    if (typeSelect) typeSelect.value = cat.cat_type || 'expense';
    if (nameInput) nameInput.value = cat.name;
    if (iconSelect) iconSelect.value = cat.icon || 'fa-tags';
    if (colorInput) colorInput.value = cat.color || '#4f46e5';
    if (modal) modal.classList.remove('hidden');
}
window.editCategory = editCategory;

function closeCategoryModal() {
    const modal = document.getElementById('categoryModal');
    if (modal) modal.classList.add('hidden');
}
window.closeCategoryModal = closeCategoryModal;

async function handleCategorySubmit(e) {
    e.preventDefault();
    const id = document.getElementById('categoryIdInput').value;
    const name = document.getElementById('categoryName').value.trim();
    const icon = document.getElementById('categoryIcon').value;
    const color = document.getElementById('categoryColor').value;
    const cat_type = document.getElementById('categoryTypeSelect').value;

    try {
        if (id) {
            await apiRequest(`/categories/${id}`, 'PUT', { name, icon, color, cat_type });
            showToast('Category updated!', 'success');
        } else {
            await apiRequest('/categories', 'POST', { name, icon, color, cat_type });
            showToast('Category created!', 'success');
        }
        closeCategoryModal();
        window.state.catTabMode = cat_type;
        
        const catTabInc = document.getElementById('catTabIncome');
        const catTabExp = document.getElementById('catTabExpense');
        if (cat_type === 'income') {
            if (catTabInc) catTabInc.classList.add('active');
            if (catTabExp) catTabExp.classList.remove('active');
        } else {
            if (catTabExp) catTabExp.classList.add('active');
            if (catTabInc) catTabInc.classList.remove('active');
        }
        await loadCategoriesPage();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
window.handleCategorySubmit = handleCategorySubmit;

async function deleteCategory(id) {
    if (!confirm('Are you sure you want to delete this category?')) return;
    try {
        await apiRequest(`/categories/${id}`, 'DELETE');
        showToast('Category deleted.', 'info');
        await loadCategoriesPage();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
window.deleteCategory = deleteCategory;
