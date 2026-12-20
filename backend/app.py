

from flask import Flask, send_from_directory
import os
from flask_cors import CORS

from database import init_db

from auth_routes import auth_bp
from category_routes import category_bp
from expense_routes import expense_bp
from income_routes import income_bp
from budget_routes import budget_bp
from report_routes import report_bp

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.join(BASE_DIR, "..", "frontend")

app = Flask(
    __name__,
    static_folder=FRONTEND_DIR,
    static_url_path=""
)
CORS(app)  

app.register_blueprint(auth_bp)
app.register_blueprint(category_bp)
app.register_blueprint(expense_bp)
app.register_blueprint(income_bp)
app.register_blueprint(budget_bp)
app.register_blueprint(report_bp)
init_db()
@app.route("/")
def home():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.route("/<path:path>")
def serve_frontend(path):
    file_path = os.path.join(FRONTEND_DIR, path)
    if os.path.exists(file_path):
        return send_from_directory(FRONTEND_DIR, path)
    return send_from_directory(FRONTEND_DIR, "index.html")

if __name__ == '__main__':
    print("SpendWise Database Initialized & Blueprints Registered.")
    print("Server running on http://127.0.0.1:5000")
    app.run(host='127.0.0.1', port=5000, debug=True)
