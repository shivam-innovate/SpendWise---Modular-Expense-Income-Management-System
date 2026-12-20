

from flask import Blueprint, request, jsonify
from database import get_db, token_required

expense_bp = Blueprint('expense_bp', __name__)

@expense_bp.route('/api/expenses', methods=['GET'])
@token_required
def get_expenses(current_user):
    category = request.args.get('category', '').strip()
    search = request.args.get('search', '').strip()
    start_date = request.args.get('start_date', '').strip()
    end_date = request.args.get('end_date', '').strip()
    tag = request.args.get('tag', '').strip()

    conn = get_db()
    cursor = conn.cursor()

    query = "SELECT * FROM expenses WHERE user_id = ? AND is_income = 0"
    params = [current_user['id']]

    if category and category != 'All':
        query += " AND category = ?"
        params.append(category)

    if search:
        query += " AND (note LIKE ? OR category LIKE ? OR tags LIKE ?)"
        params.append(f"%{search}%")
        params.append(f"%{search}%")
        params.append(f"%{search}%")

    if start_date:
        query += " AND date >= ?"
        params.append(start_date)

    if end_date:
        query += " AND date <= ?"
        params.append(end_date)

    if tag:
        query += " AND tags LIKE ?"
        params.append(f"%{tag}%")

    query += " ORDER BY date DESC, id DESC"

    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()

    expenses = [dict(r) for r in rows]
    return jsonify({'expenses': expenses}), 200

@expense_bp.route('/api/expenses', methods=['POST'])
@token_required
def add_expense(current_user):
    data = request.get_json() or {}
    try:
        amount = float(data.get('amount', 0))
    except (ValueError, TypeError):
        return jsonify({'message': 'Invalid amount.'}), 400

    category = data.get('category', '').strip()
    exp_date = data.get('date', '').strip()
    note = data.get('note', '').strip()
    is_income = 1 if data.get('is_income') in [1, True, '1', 'true'] else 0
    payment_mode = data.get('payment_mode', 'Card').strip()
    is_recurring = 1 if data.get('is_recurring') in [1, True, '1', 'true'] else 0
    frequency = data.get('frequency', 'monthly').strip()
    tags = data.get('tags', '').strip()

    if amount <= 0:
        return jsonify({'message': 'Amount must be greater than zero.'}), 400
    if not category:
        return jsonify({'message': 'Category is required.'}), 400
    if not exp_date:
        return jsonify({'message': 'Date is required.'}), 400

    conn = get_db()
    cursor = conn.cursor()

    cat_type = 'income' if is_income else 'expense'
    cursor.execute("INSERT OR IGNORE INTO categories (user_id, name, cat_type) VALUES (?, ?, ?)", 
                   (current_user['id'], category, cat_type))

    cursor.execute('''
        INSERT INTO expenses 
        (user_id, amount, category, date, note, is_income, payment_mode, is_recurring, frequency, tags) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', (current_user['id'], amount, category, exp_date, note, is_income, payment_mode, is_recurring, frequency, tags))

    conn.commit()
    expense_id = cursor.lastrowid
    cursor.execute("SELECT * FROM expenses WHERE id = ?", (expense_id,))
    new_expense = dict(cursor.fetchone())
    conn.close()

    return jsonify({'message': 'Entry added successfully!', 'expense': new_expense}), 201

@expense_bp.route('/api/expenses/<int:expense_id>', methods=['PUT'])
@token_required
def update_expense(current_user, expense_id):
    data = request.get_json() or {}
    try:
        amount = float(data.get('amount', 0))
    except (ValueError, TypeError):
        return jsonify({'message': 'Invalid amount.'}), 400

    category = data.get('category', '').strip()
    exp_date = data.get('date', '').strip()
    note = data.get('note', '').strip()
    is_income = 1 if data.get('is_income') in [1, True, '1', 'true'] else 0
    payment_mode = data.get('payment_mode', 'Card').strip()
    is_recurring = 1 if data.get('is_recurring') in [1, True, '1', 'true'] else 0
    frequency = data.get('frequency', 'monthly').strip()
    tags = data.get('tags', '').strip()

    if amount <= 0 or not category or not exp_date:
        return jsonify({'message': 'Valid amount, category, and date are required.'}), 400

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM expenses WHERE id = ? AND user_id = ?", (expense_id, current_user['id']))
    if not cursor.fetchone():
        conn.close()
        return jsonify({'message': 'Entry not found.'}), 404

    cursor.execute('''
        UPDATE expenses 
        SET amount = ?, category = ?, date = ?, note = ?, is_income = ?, payment_mode = ?, is_recurring = ?, frequency = ?, tags = ? 
        WHERE id = ? AND user_id = ?
    ''', (amount, category, exp_date, note, is_income, payment_mode, is_recurring, frequency, tags, expense_id, current_user['id']))

    conn.commit()
    cursor.execute("SELECT * FROM expenses WHERE id = ?", (expense_id,))
    updated = dict(cursor.fetchone())
    conn.close()

    return jsonify({'message': 'Entry updated successfully!', 'expense': updated}), 200

@expense_bp.route('/api/expenses/<int:expense_id>', methods=['DELETE'])
@token_required
def delete_expense(current_user, expense_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM expenses WHERE id = ? AND user_id = ?", (expense_id, current_user['id']))
    if not cursor.fetchone():
        conn.close()
        return jsonify({'message': 'Entry not found.'}), 404

    cursor.execute("DELETE FROM expenses WHERE id = ? AND user_id = ?", (expense_id, current_user['id']))
    conn.commit()
    conn.close()

    return jsonify({'message': 'Entry deleted successfully!'}), 200
