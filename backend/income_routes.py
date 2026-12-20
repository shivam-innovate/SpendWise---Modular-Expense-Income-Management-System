

from flask import Blueprint, request, jsonify
from database import get_db, token_required

income_bp = Blueprint('income_bp', __name__)

@income_bp.route('/api/incomes', methods=['GET'])
@token_required
def get_incomes(current_user):
    category = request.args.get('category', '').strip()
    search = request.args.get('search', '').strip()
    start_date = request.args.get('start_date', '').strip()
    end_date = request.args.get('end_date', '').strip()
    tag = request.args.get('tag', '').strip()

    conn = get_db()
    cursor = conn.cursor()

    query = "SELECT * FROM expenses WHERE user_id = ? AND is_income = 1"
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

    incomes = [dict(r) for r in rows]
    return jsonify({'incomes': incomes}), 200
