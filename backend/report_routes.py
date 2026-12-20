

import datetime
from flask import Blueprint, jsonify
from database import get_db, token_required

report_bp = Blueprint('report_bp', __name__)

@report_bp.route('/api/dashboard/stats', methods=['GET'])
@token_required
def get_dashboard_stats(current_user):
    today = datetime.date.today()
    cur_month_str = today.strftime('%Y-%m')
    day_of_month = max(1, today.day)

    conn = get_db()
    cursor = conn.cursor()

    cursor.execute('''
        SELECT 
            SUM(CASE WHEN is_income = 1 THEN amount ELSE 0 END) as monthly_income,
            SUM(CASE WHEN is_income = 0 THEN amount ELSE 0 END) as monthly_expenses
        FROM expenses 
        WHERE user_id = ? AND strftime('%Y-%m', date) = ?
    ''', (current_user['id'], cur_month_str))
    month_row = cursor.fetchone()
    monthly_income = month_row['monthly_income'] or 0.0
    monthly_expenses = month_row['monthly_expenses'] or 0.0

    cursor.execute('''
        SELECT 
            SUM(CASE WHEN is_income = 1 THEN amount ELSE 0 END) as overall_income,
            SUM(CASE WHEN is_income = 0 THEN amount ELSE 0 END) as overall_expenses,
            COUNT(id) as total_count
        FROM expenses WHERE user_id = ?
    ''', (current_user['id'],))
    overall_row = cursor.fetchone()
    overall_expenses = overall_row['overall_expenses'] or 0.0
    overall_income = overall_row['overall_income'] or 0.0
    total_transactions = overall_row['total_count'] or 0

    cursor.execute('''
        SELECT category, SUM(amount) as total 
        FROM expenses 
        WHERE user_id = ? AND is_income = 0 AND strftime('%Y-%m', date) = ? 
        GROUP BY category 
        ORDER BY total DESC
    ''', (current_user['id'], cur_month_str))
    category_wise = [{'category': r['category'], 'total': r['total']} for r in cursor.fetchall()]

    cursor.execute('''
        SELECT category, SUM(amount) as total 
        FROM expenses 
        WHERE user_id = ? AND is_income = 1 AND strftime('%Y-%m', date) = ? 
        GROUP BY category 
        ORDER BY total DESC
    ''', (current_user['id'], cur_month_str))
    income_category_wise = [{'category': r['category'], 'total': r['total']} for r in cursor.fetchall()]

    cursor.execute('''
        SELECT strftime('%Y-%m', date) as mth, 
               SUM(CASE WHEN is_income = 0 THEN amount ELSE 0 END) as expense_total,
               SUM(CASE WHEN is_income = 1 THEN amount ELSE 0 END) as income_total
        FROM expenses 
        WHERE user_id = ? 
        GROUP BY mth 
        ORDER BY mth ASC 
        LIMIT 6
    ''', (current_user['id'],))
    trend_rows = cursor.fetchall()
    monthly_trend = [{
        'month': r['mth'], 
        'expense_total': r['expense_total'] or 0.0,
        'income_total': r['income_total'] or 0.0
    } for r in trend_rows]

    cursor.execute('''
        SELECT amount, category, note 
        FROM expenses 
        WHERE user_id = ? AND is_income = 0 AND strftime('%Y-%m', date) = ?
        ORDER BY amount DESC LIMIT 1
    ''', (current_user['id'], cur_month_str))
    highest_exp_row = cursor.fetchone()
    highest_single_expense = dict(highest_exp_row) if highest_exp_row else {'amount': 0.0, 'category': '-', 'note': '-'}

    avg_daily_spend = round(monthly_expenses / day_of_month, 2)

    cursor.execute("SELECT * FROM budgets WHERE user_id = ?", (current_user['id'],))
    user_budgets = cursor.fetchall()
    spending_by_cat = {r['category']: r['total'] for r in category_wise}

    alerts = []
    for b in user_budgets:
        cat = b['category']
        spent = spending_by_cat.get(cat, 0.0)
        limit = b['monthly_limit']
        if limit > 0 and spent > limit:
            alerts.append({
                'category': cat,
                'spent': spent,
                'limit': limit,
                'over_by': round(spent - limit, 2)
            })

    cursor.execute('''
        SELECT * FROM expenses 
        WHERE user_id = ? 
        ORDER BY date DESC, id DESC 
        LIMIT 5
    ''', (current_user['id'],))
    recent_transactions = [dict(r) for r in cursor.fetchall()]

    conn.close()

    return jsonify({
        'monthly_income': monthly_income,
        'overall_income': overall_income,
        'monthly_expenses': monthly_expenses,
        'overall_expenses': overall_expenses,
        'total_transactions': total_transactions,
        'category_wise': category_wise,
        'income_category_wise': income_category_wise,
        'monthly_trend': monthly_trend,
        'highest_single_expense': highest_single_expense,
        'avg_daily_spend': avg_daily_spend,
        'alerts': alerts,
        'recent_transactions': recent_transactions,
        'current_month': cur_month_str
    }), 200

@report_bp.route('/api/reports/analytics', methods=['GET'])
@token_required
def get_reports_analytics(current_user):
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute('''
        SELECT category, SUM(amount) as total, COUNT(id) as count
        FROM expenses
        WHERE user_id = ? AND is_income = 0
        GROUP BY category
        ORDER BY total DESC
    ''', (current_user['id'],))
    category_summary = [dict(r) for r in cursor.fetchall()]

    cursor.execute('''
        SELECT category, SUM(amount) as total, COUNT(id) as count
        FROM expenses
        WHERE user_id = ? AND is_income = 1
        GROUP BY category
        ORDER BY total DESC
    ''', (current_user['id'],))
    income_category_summary = [dict(r) for r in cursor.fetchall()]

    cursor.execute('''
        SELECT strftime('%Y-%m', date) as month, 
               SUM(CASE WHEN is_income = 0 THEN amount ELSE 0 END) as expense_total,
               SUM(CASE WHEN is_income = 1 THEN amount ELSE 0 END) as income_total
        FROM expenses
        WHERE user_id = ?
        GROUP BY month
        ORDER BY month ASC
        LIMIT 12
    ''', (current_user['id'],))
    yearly_trend = [dict(r) for r in cursor.fetchall()]

    conn.close()

    return jsonify({
        'category_summary': category_summary,
        'income_category_summary': income_category_summary,
        'yearly_trend': yearly_trend
    }), 200
