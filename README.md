# SpendWise - Modular Expense & Income Management System

A full-stack, modular financial tracker built with Python (Flask Blueprints + SQLite) backend and a modern Vanilla HTML/CSS/JavaScript modular frontend engine featuring 3D visuals, mobile responsiveness (360-480px), and Indian Rupee (₹) currency formatting.

---

## 🏗️ Refactored Modular Project Architecture

```
expence/
├── backend/
│   ├── app.py              # Main Flask entry point (Registers all Blueprints)
│   ├── database.py         # DB Connection, SQLite migrations, JWT Auth & Seed Data
│   ├── auth_routes.py      # Auth Blueprint (/api/auth/register, /login, /profile)
│   ├── expense_routes.py   # Expense Blueprint (/api/expenses CRUD)
│   ├── income_routes.py    # Income Blueprint (/api/incomes)
│   ├── category_routes.py  # Category Blueprint (/api/categories CRUD)
│   ├── budget_routes.py    # Budget Blueprint (/api/budgets)
│   ├── report_routes.py    # Analytics Blueprint (/api/reports, /dashboard/stats)
│   ├── requirements.txt    # Python dependencies (Flask, Flask-CORS, PyJWT, Werkzeug)
│   └── expense_tracker.db  # SQLite database file
│
├── frontend/
│   ├── index.html          # Main SPA Router Shell
│   ├── login.html          # Standalone Login Page
│   ├── signup.html         # Standalone Signup Page
│   ├── dashboard.html      # Standalone Dashboard Page
│   ├── expenses.html       # Standalone Expenses Page
│   ├── income.html         # Standalone Income Page
│   ├── categories.html     # Standalone Categories Page
│   ├── budgets.html        # Standalone Budgets Page
│   ├── reports.html        # Standalone Reports & Export Page
│   ├── settings.html       # Standalone Settings Page
│   │
│   ├── css/
│   │   ├── base.css        # Root variables, resets, animations, theme tokens
│   │   ├── components.css  # Reusable UI components (buttons, forms, modals, tables, toasts)
│   │   ├── dashboard.css   # Dashboard banner, KPI cards, quick stats, chart containers
│   │   └── pages.css       # Page-specific layout rules (filters, budget progress bars)
│   │
│   └── js/
│       ├── main.js         # Shared utilities (formatRupee, escapeHtml, toast, mobile drawer)
│       ├── api.js          # Centralized API client (apiRequest with JWT)
│       ├── theme.js        # Light/Dark theme initialization & toggle
│       ├── auth.js         # User registration, login, session storage, logout
│       ├── dashboard.js    # Dashboard stats, KPI counters, Chart.js pie & bar charts
│       ├── expenses.js     # Expenses table, multi-filters, Add/Edit/Delete expense modal
│       ├── income.js       # Income table, multi-filters, Add/Edit/Delete income modal
│       ├── categories.js   # Category management, tab toggle, custom category modal
│       ├── budgets.js      # Category budget limits, progress bars, budget modals
│       ├── reports.js      # Financial analytics, dual trend line chart, CSV export
│       └── app.js          # Controller script & Hash-based client router
│
└── README.md               # Architecture documentation & setup guide
```

---

## 🌟 Key Modules Overview

### Backend Flask Blueprints (`/backend`)
- **`app.py`**: Initializes Flask, enables CORS, registers all blueprints, and starts server on port 5000.
- **`database.py`**: Database connection provider `get_db()`, `token_required` JWT auth wrapper, schema migrations, and demo category/budget seeding.
- **`auth_routes.py`**: Blueprint handling authentication, registration, JWT issuance, and profile updates.
- **`expense_routes.py`**: Blueprint for managing Expense records with full CRUD and date/tag/category filtering.
- **`income_routes.py`**: Blueprint for dedicated Income query filtering.
- **`category_routes.py`**: Blueprint for managing expense and income category types and colors.
- **`budget_routes.py`**: Blueprint for monthly category budget limits and spent vs remaining calculations.
- **`report_routes.py`**: Blueprint providing KPI stats, 6-month and 12-month dual trend analytics, and top category aggregations.

### Frontend Modular Files (`/frontend`)
- **`base.css`**: Design system tokens, root variables for light/dark mode, resets, layout grid.
- **`components.css`**: Buttons, cards, form inputs, data tables, modals, toast popups, and badges.
- **`dashboard.css`**: Dashboard 3D parallax banner, KPI grid, quick stats, chart layout.
- **`pages.css`**: Filter toolbar, budget progress tracks, settings form grid.
- **`main.js`**: Core utilities including Indian Rupee (`₹`) `en-IN` formatting, toast notifications, confetti, mobile sidebar drawer handlers.
- **`api.js`**: Reusable `apiRequest()` fetch client.
- **`theme.js`**: Theme initialization and theme toggle button listeners.
- **`auth.js`**: Form handlers for login, signup, token storage, and session logout.
- **`dashboard.js`**: Dashboard counters, recent activity table, 3D banner, Chart.js pie & bar charts.
- **`expenses.js`**: Expenses table rendering, multi-filters, Add/Edit/Delete expense modal.
- **`income.js`**: Dedicated Income page logic and modal handling.
- **`categories.js`**: Category management, expense/income category tab toggle, custom category modal.
- **`budgets.js`**: Category budget limits, single category budget modal, progress bar updates.
- **`reports.js`**: Reports analytics, 12-month dual trend line chart, separate Expense/Income CSV export.
- **`app.js`**: Application controller coordinating client-side hash routing and page view transitions.

---

## 🚀 Quickstart Guide

### 1. Run Flask Backend Server
```bash
python backend/app.py
```
The server starts at `http://127.0.0.1:5000`.

### 2. Open Frontend Application
Start a local HTTP server:
```bash
python -m http.server 8000
```
Then visit `http://127.0.0.1:8000/frontend/` in your browser.
