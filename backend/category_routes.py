
from flask import Blueprint, request, jsonify
from database import get_db, token_required, seed_user_categories

category_bp = Blueprint('category_bp', __name__)

@category_bp.route('/api/categories', methods=['GET'])
@token_required
def get_categories(current_user):
    cat_type = request.args.get('type', '').strip().lower()

    conn = get_db()
    cursor = conn.cursor()

    seed_user_categories(cursor, current_user['id'])
    conn.commit()

    query = '''
        SELECT c.*, 
               COALESCE(SUM(e.amount), 0.0) as total_spent,
               COUNT(e.id) as expense_count
        FROM categories c
        LEFT JOIN expenses e ON c.name = e.category AND e.user_id = c.user_id
        WHERE c.user_id = ?
    '''
    params = [current_user['id']]

    if cat_type in ['expense', 'income']:
        query += " AND c.cat_type = ?"
        params.append(cat_type)

    query += " GROUP BY c.id ORDER BY c.name ASC"

    cursor.execute(query, params)
    categories = [dict(r) for r in cursor.fetchall()]
    conn.close()

    return jsonify({'categories': categories}), 200

@category_bp.route('/api/categories', methods=['POST'])
@token_required
def add_category(current_user):
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    icon = data.get('icon', 'fa-tags').strip()
    color = data.get('color', '#4f46e5').strip()
    cat_type = data.get('cat_type', 'expense').strip().lower()

    if not name:
        return jsonify({'message': 'Category name is required.'}), 400

    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT id FROM categories WHERE user_id = ? AND name = ? AND cat_type = ?", 
                   (current_user['id'], name, cat_type))
    if cursor.fetchone():
        conn.close()
        return jsonify({'message': 'Category already exists.'}), 400

    cursor.execute(
        "INSERT INTO categories (user_id, name, icon, color, cat_type) VALUES (?, ?, ?, ?, ?)",
        (current_user['id'], name, icon, color, cat_type)
    )

    if cat_type == 'expense':
        cursor.execute(
            "INSERT OR IGNORE INTO budgets (user_id, category, monthly_limit) VALUES (?, ?, ?)",
            (current_user['id'], name, 5000.0)
        )

    conn.commit()
    cat_id = cursor.lastrowid
    conn.close()

    return jsonify({'message': 'Category created successfully!', 'category': {'id': cat_id, 'name': name, 'icon': icon, 'color': color, 'cat_type': cat_type}}), 201

@category_bp.route('/api/categories/<int:cat_id>', methods=['PUT'])
@token_required
def update_category(current_user, cat_id):
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    icon = data.get('icon', 'fa-tags').strip()
    color = data.get('color', '#4f46e5').strip()

    if not name:
        return jsonify({'message': 'Category name is required.'}), 400

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT name FROM categories WHERE id = ? AND user_id = ?", (cat_id, current_user['id']))
    old_cat = cursor.fetchone()
    if not old_cat:
        conn.close()
        return jsonify({'message': 'Category not found.'}), 404

    old_name = old_cat['name']

    cursor.execute("UPDATE categories SET name = ?, icon = ?, color = ? WHERE id = ? AND user_id = ?",
                   (name, icon, color, cat_id, current_user['id']))

    if old_name != name:
        cursor.execute("UPDATE expenses SET category = ? WHERE category = ? AND user_id = ?", (name, old_name, current_user['id']))
        cursor.execute("UPDATE budgets SET category = ? WHERE category = ? AND user_id = ?", (name, old_name, current_user['id']))

    conn.commit()
    conn.close()

    return jsonify({'message': 'Category updated successfully!'}), 200

@category_bp.route('/api/categories/<int:cat_id>', methods=['DELETE'])
@token_required
def delete_category(current_user, cat_id):
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT name FROM categories WHERE id = ? AND user_id = ?", (cat_id, current_user['id']))
    cat = cursor.fetchone()
    if not cat:
        conn.close()
        return jsonify({'message': 'Category not found.'}), 404

    cursor.execute("DELETE FROM categories WHERE id = ? AND user_id = ?", (cat_id, current_user['id']))
    cursor.execute("UPDATE expenses SET category = 'Other' WHERE category = ? AND user_id = ?", (cat['name'], current_user['id']))
    cursor.execute("DELETE FROM budgets WHERE category = ? AND user_id = ?", (cat['name'], current_user['id']))

    conn.commit()
    conn.close()

    return jsonify({'message': f"Category '{cat['name']}' deleted."}), 200
