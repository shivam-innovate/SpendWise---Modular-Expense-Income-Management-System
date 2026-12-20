import os
import sqlite3
import datetime
import jwt
from functools import wraps
from flask import request, jsonify
from werkzeug.security import generate_password_hash

SECRET_KEY = "expense_management_system_super_secret_key_2026"
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "expense_tracker.db")

def get_db():
    """Returns a SQLite database connection with Row factory enabled."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Initializes database tables, performs schema migrations, and seeds demo data."""
    conn = get_db()
    cursor = conn.cursor()

    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            name TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            icon TEXT DEFAULT 'fa-tags',
            color TEXT DEFAULT '#4f46e5',
            cat_type TEXT DEFAULT 'expense',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
            UNIQUE(user_id, name, cat_type)
        )
    ''')

    
    existing_cat_cols = [r['name'] for r in cursor.execute("PRAGMA table_info(categories)").fetchall()]
    if 'cat_type' not in existing_cat_cols:
        try:
            cursor.execute("ALTER TABLE categories ADD COLUMN cat_type TEXT DEFAULT 'expense'")
        except sqlite3.OperationalError:
            pass

    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS expenses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            amount REAL NOT NULL,
            category TEXT NOT NULL,
            date TEXT NOT NULL,
            note TEXT,
            is_income INTEGER DEFAULT 0,
            payment_mode TEXT DEFAULT 'Card',
            is_recurring INTEGER DEFAULT 0,
            frequency TEXT DEFAULT 'monthly',
            tags TEXT DEFAULT '',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        )
    ''')

    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS budgets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            category TEXT NOT NULL,
            monthly_limit REAL NOT NULL DEFAULT 5000.0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
            UNIQUE(user_id, category)
        )
    ''')

    conn.commit()

    
    cursor.execute("SELECT id FROM users WHERE email = ?", ("demo@expensetracker.com",))
    demo_user = cursor.fetchone()

    if not demo_user:
        hashed = generate_password_hash("Demo@123")
        cursor.execute(
            "INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)",
            ("demo@expensetracker.com", hashed, "Demo User")
        )
        user_id = cursor.lastrowid

        seed_user_categories(cursor, user_id)

        default_budgets = [
            ("Food & Dining", 15000.0),
            ("Rent & Housing", 25000.0),
            ("Utilities", 5000.0),
            ("Entertainment", 4000.0),
            ("Transport", 3500.0),
            ("Shopping", 8000.0),
            ("Healthcare", 5000.0),
            ("Other", 3000.0)
        ]
        for cat, limit in default_budgets:
            cursor.execute(
                "INSERT OR IGNORE INTO budgets (user_id, category, monthly_limit) VALUES (?, ?, ?)",
                (user_id, cat, limit)
            )

        today = datetime.date.today()
        cur_year = today.year
        cur_month = today.month

        def make_date(year, month, day):
            return f"{year:04d}-{month:02d}-{day:02d}"

        sample_entries = [
            (85000.00, "Salary", make_date(cur_year, cur_month, 1), "Monthly Salary Deposit", 1, "Net Banking", 1, "monthly", "salary, primary"),
            (15000.00, "Freelance", make_date(cur_year, cur_month, 10), "Web Design Project", 1, "UPI", 0, "monthly", "freelance, bonus"),
            (5000.00, "Investment", make_date(cur_year, cur_month, 15), "Mutual Fund Dividend", 1, "Net Banking", 0, "monthly", "investment"),
            
            (8500.00, "Food & Dining", make_date(cur_year, cur_month, 2), "Monthly Groceries", 0, "Card", 0, "monthly", "groceries, essential"),
            (2500.50, "Food & Dining", make_date(cur_year, cur_month, 5), "Dinner with family", 0, "UPI", 0, "monthly", "dining, weekend"),
            (22000.00, "Rent & Housing", make_date(cur_year, cur_month, 1), "Apartment Rent", 0, "Net Banking", 1, "monthly", "rent, essential"),
            (3450.00, "Utilities", make_date(cur_year, cur_month, 4), "Electricity & Broadband", 0, "Net Banking", 1, "monthly", "bills, essential"),
            (1850.00, "Transport", make_date(cur_year, cur_month, 6), "Fuel refill", 0, "Card", 0, "monthly", "fuel, commute"),
            (1250.00, "Entertainment", make_date(cur_year, cur_month, 8), "Movie tickets & snacks", 0, "UPI", 0, "monthly", "weekend"),
            (4500.00, "Shopping", make_date(cur_year, cur_month, 10), "New festival clothes", 0, "Card", 0, "monthly", "personal"),
            (1200.00, "Healthcare", make_date(cur_year, cur_month, 12), "Pharmacy prescription", 0, "Cash", 0, "monthly", "urgent, health"),
        ]

        for amount, category, exp_date, note, is_income, pay_mode, rec, freq, tags in sample_entries:
            cursor.execute('''
                INSERT INTO expenses 
                (user_id, amount, category, date, note, is_income, payment_mode, is_recurring, frequency, tags) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (user_id, amount, category, exp_date, note, is_income, pay_mode, rec, freq, tags))

        conn.commit()

    conn.close()

def seed_user_categories(cursor, user_id):
    """Seeds default Expense & Income categories for a given user."""
    expense_categories = [
        ("Food & Dining", "fa-utensils", "#10b981"),
        ("Rent & Housing", "fa-house", "#3b82f6"),
        ("Utilities", "fa-bolt", "#f59e0b"),
        ("Entertainment", "fa-film", "#8b5cf6"),
        ("Transport", "fa-car", "#06b6d4"),
        ("Shopping", "fa-bag-shopping", "#ec4899"),
        ("Healthcare", "fa-heart-pulse", "#ef4444"),
        ("Other", "fa-cubes", "#64748b")
    ]
    for cat_name, icon, color in expense_categories:
        cursor.execute(
            "INSERT OR IGNORE INTO categories (user_id, name, icon, color, cat_type) VALUES (?, ?, ?, ?, 'expense')",
            (user_id, cat_name, icon, color)
        )

    income_categories = [
        ("Salary", "fa-building-columns", "#10b981"),
        ("Freelance", "fa-laptop-code", "#06b6d4"),
        ("Business", "fa-briefcase", "#8b5cf6"),
        ("Investment", "fa-chart-line", "#3b82f6"),
        ("Gift", "fa-gift", "#ec4899"),
        ("Other Income", "fa-sack-dollar", "#f59e0b")
    ]
    for cat_name, icon, color in income_categories:
        cursor.execute(
            "INSERT OR IGNORE INTO categories (user_id, name, icon, color, cat_type) VALUES (?, ?, ?, ?, 'income')",
            (user_id, cat_name, icon, color)
        )

def generate_token(user_id):
    """Generates a JWT token valid for 7 days."""
    payload = {
        'user_id': user_id,
        'exp': datetime.datetime.utcnow() + datetime.timedelta(days=7)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm='HS256')

def generate_reset_token(user_id, email):
    """Generates a password reset JWT token valid for 1 hour."""
    payload = {
        'reset_user_id': user_id,
        'email': email,
        'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=1),
        'type': 'reset_password'
    }
    return jwt.encode(payload, SECRET_KEY, algorithm='HS256')

def token_required(f):
    """Decorator to enforce valid JWT authentication on API endpoints."""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]

        if not token:
            return jsonify({'message': 'Authorization token is missing!'}), 401

        try:
            data = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
            conn = get_db()
            cursor = conn.cursor()
            cursor.execute("SELECT id, email, name, created_at FROM users WHERE id = ?", (data['user_id'],))
            current_user = cursor.fetchone()
            conn.close()
            if not current_user:
                return jsonify({'message': 'User not found!'}), 401
        except jwt.ExpiredSignatureError:
            return jsonify({'message': 'Token has expired! Please log in again.'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'message': 'Invalid token!'}), 401

        return f(dict(current_user), *args, **kwargs)
    return decorated
