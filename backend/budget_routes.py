

import datetime
from flask import Blueprint, request, jsonify
from database import get_db, token_required

budget_bp = Blueprint('budget_bp', __name__)

@budget_bp.route('/api/budgets', methods=['GET'])
@token_required
def get_budgets(current_user):
    today = datetime.date.today()
    cur_month_str = today.strftime('%Y-%m')

    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT name FROM categories WHERE user_id = ? AND cat_type = 'expense'", (current_user['id'],))
    user_cats = [r['name'] for r in cursor.fetchall()]
    for c in user_cats:
        cursor.execute("INSERT OR IGNORE INTO budgets (user_id, category, monthly_limit) VALUES (?, ?, 5000.0)", (current_user['id'], c))
    conn.commit()

    cursor.execute("SELECT * FROM budgets WHERE user_id = ?", (current_user['id'],))
    budgets = [dict(r) for r in cursor.fetchall()]

    cursor.execute('''
        SELECT category, SUM(amount) as spent 
        FROM expenses 
        WHERE user_id = ? AND is_income = 0 AND strftime('%Y-%m', date) = ? 
        GROUP BY category
    ''', (current_user['id'], cur_month_str))
    spending_map = {r['category']: r['spent'] for r in cursor.fetchall()}

    conn.close()

    result = []
    total_budget = 0.0
    total_spent = 0.0

    for b in budgets:
        cat = b['category']
        spent = spending_map.get(cat, 0.0)
        limit = b['monthly_limit']
        pct = round((spent / limit) * 100, 1) if limit > 0 else 0
        total_budget += limit
        total_spent += spent

        result.append({
            'id': b['id'],
            'category': cat,
            'monthly_limit': limit,
            'spent': spent,
            'percentage': pct,
            'over_budget': spent > limit,
            'over_amount': round(spent - limit, 2) if spent > limit else 0.0
        })

    return jsonify({
        'budgets': result,
        'month': cur_month_str,
        'summary': {
            'total_budget': total_budget,
            'total_spent': total_spent,
            'remaining': max(0.0, total_budget - total_spent)
        }
    }), 200

@budget_bp.route('/api/budgets', methods=['POST'])
@token_required
def save_budget(current_user):
    data = request.get_json() or {}
    category = data.get('category', '').strip()
    try:
        limit = float(data.get('monthly_limit', 0))
    except (ValueError, TypeError):
        return jsonify({'message': 'Invalid budget limit.'}), 400

    if not category or limit < 0:
        return jsonify({'message': 'Category and valid limit are required.'}), 400

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO budgets (user_id, category, monthly_limit)
        VALUES (?, ?, ?)
        ON CONFLICT(user_id, category) DO UPDATE SET monthly_limit = excluded.monthly_limit
    ''', (current_user['id'], category, limit))
    conn.commit()
    conn.close()

    return jsonify({'message': f'Budget limit for {category} saved successfully!'}), 200
