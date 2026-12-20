

from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
import jwt
from database import get_db, token_required, generate_token, generate_reset_token, seed_user_categories, SECRET_KEY

auth_bp = Blueprint('auth_bp', __name__)

@auth_bp.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    name = data.get('name', '').strip()

    if not email or not password or not name:
        return jsonify({'message': 'All fields (name, email, password) are required.'}), 400

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM users WHERE email = ?", (email,))
    if cursor.fetchone():
        conn.close()
        return jsonify({'message': 'Email address is already registered.'}), 400

    hashed_pw = generate_password_hash(password)
    cursor.execute("INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)", (email, hashed_pw, name))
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
        cursor.execute("INSERT OR IGNORE INTO budgets (user_id, category, monthly_limit) VALUES (?, ?, ?)", (user_id, cat, limit))

    conn.commit()
    conn.close()

    token = generate_token(user_id)
    return jsonify({
        'message': 'Registration successful!',
        'token': token,
        'user': {'id': user_id, 'email': email, 'name': name}
    }), 201

@auth_bp.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not email or not password:
        return jsonify({'message': 'Email and password are required.'}), 400

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE email = ?", (email,))
    user = cursor.fetchone()

    if not user or not check_password_hash(user['password_hash'], password):
        conn.close()
        return jsonify({'message': 'Invalid email or password.'}), 401

    seed_user_categories(cursor, user['id'])
    conn.commit()
    conn.close()

    token = generate_token(user['id'])
    return jsonify({
        'message': 'Login successful!',
        'token': token,
        'user': {'id': user['id'], 'email': user['email'], 'name': user['name'], 'created_at': user['created_at']}
    }), 200

@auth_bp.route('/api/auth/me', methods=['GET'])
@token_required
def get_current_user(current_user):
    return jsonify({'user': current_user}), 200

@auth_bp.route('/api/auth/profile', methods=['PUT'])
@token_required
def update_profile(current_user):
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()

    if not name or not email:
        return jsonify({'message': 'Name and Email cannot be empty.'}), 400

    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT id FROM users WHERE email = ? AND id != ?", (email, current_user['id']))
    if cursor.fetchone():
        conn.close()
        return jsonify({'message': 'Email address is already in use by another user.'}), 400

    cursor.execute("UPDATE users SET name = ?, email = ? WHERE id = ?", (name, email, current_user['id']))
    conn.commit()
    conn.close()

    updated_user = {'id': current_user['id'], 'name': name, 'email': email, 'created_at': current_user.get('created_at')}
    return jsonify({'message': 'Profile updated successfully!', 'user': updated_user}), 200

@auth_bp.route('/api/auth/forgot-password', methods=['POST'])
def forgot_password():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()

    if not email:
        return jsonify({'message': 'Email address is required.'}), 400

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id, email, name FROM users WHERE email = ?", (email,))
    user = cursor.fetchone()
    conn.close()

    if not user:

        return jsonify({
            'message': 'If that email address is registered, a password reset token has been generated.',
            'success': True
        }), 200

    reset_token = generate_reset_token(user['id'], user['email'])
    
    return jsonify({
        'message': 'Password reset token generated successfully.',
        'success': True,
        'reset_token': reset_token,
        'user_email': user['email']
    }), 200

@auth_bp.route('/api/auth/reset-password', methods=['POST'])
def reset_password():
    data = request.get_json() or {}
    token = data.get('token', '').strip()
    new_password = data.get('new_password', '')

    if not token or not new_password:
        return jsonify({'message': 'Reset token and new password are required.'}), 400

    if len(new_password) < 6:
        return jsonify({'message': 'Password must be at least 6 characters long.'}), 400

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
        if payload.get('type') != 'reset_password':
            return jsonify({'message': 'Invalid reset token type.'}), 400
        
        user_id = payload.get('reset_user_id')
    except jwt.ExpiredSignatureError:
        return jsonify({'message': 'Reset token has expired! Please request a new one.'}), 400
    except jwt.InvalidTokenError:
        return jsonify({'message': 'Invalid reset token.'}), 400

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM users WHERE id = ?", (user_id,))
    user = cursor.fetchone()

    if not user:
        conn.close()
        return jsonify({'message': 'User not found.'}), 404

    hashed_pw = generate_password_hash(new_password)
    cursor.execute("UPDATE users SET password_hash = ? WHERE id = ?", (hashed_pw, user_id))
    conn.commit()
    conn.close()

    return jsonify({
        'message': 'Password has been reset successfully! You can now log in with your new password.',
        'success': True
    }), 200
