# LedgerJourney — Comprehensive Functional Specification & Architecture Guide

**Model & Provider:** FreeTierCombo (Provider: Google / Anthropic)

---

## 1. System Overview & Architecture Principles

LedgerJourney is an institutional-grade Personal Finance Operating System (OS) designed for individuals, couples, and family offices. It provides real-time net worth tracking, wealth velocity projections, multi-account synchronization, budget pacing, and milestone/debt paydown planning.

- **Data Flow & Storage Model:** 
  - **Demo Mode:** Local-first storage using browser `localStorage` and bundled mock datasets (`portfolio-data.json`, `accounts_data.json`, `expense_tracker_data.json`, `plaid_demo_data.json`).
  - **Real User Mode:** Zero reliance on local demo storage. All transactional, account, portfolio, budget, and goal records are fetched directly from and upserted/deleted in a Supabase PostgreSQL backend.
- **State Management:** Centralized React Context (`AppContext` and `AuthContext`) handling global application state, tab routing, notifications, modals, and persistence.
- **Calculation Engine:** Pure functional calculation modules (`src/budget/calc.js`) performing single-pass metrics aggregation, pacing projections, and compounding calculations.

---

## 2. Authentication & User Mode Management (`AuthContext`)

### 2.1 Modes of Operation
1. **Demo User Mode (`isDemoUser = true`)**:
   - Pre-populated with realistic sample accounts, investment portfolios, transactions, goals, and salary ($150,000).
   - Allows users to explore all features instantly without creating an account.
   - Data changes persist locally in demo-specific storage keys (`ew_demo_*`).
2. **Real User Mode (`isDemoUser = false`)**:
   - Authenticated via Supabase Auth (Email / Password / OAuth).
   - Starts with a completely clean, empty state ($0 budget, 0 accounts, 0 transactions, 0 goals, $0 salary) with **zero demo sample data**.
   - Automatically queries Supabase PostgreSQL tables (`portfolios`, `accounts`, `expenses`, `transactions`, `goals`) filtered by the authenticated user's `user_id`.

### 2.2 Core Auth Functions
- **Sign Up / Sign In**: Authenticates against Supabase Auth endpoints and establishes a secure session token.
- **Sign Out**: Clears session tokens and redirects to the login route.
- **Password Management**: Update password and request password reset verification emails.

---

## 3. Core Functional Modules & Features

### 3.1 Dashboard & Overview
- **Getting Started Checklist**: Interactive onboarding checklist tracking profile completion, income setup, account linking, budget definition, and goal creation. Persistence of completed tasks.
- **KPI Summary Cards**: Real-time calculation of Total Net Worth, Total Assets, Total Liabilities, Monthly Cash Flow, and Savings Rate.
- **Widgets**: Active goals snapshot, net worth scorecard, recent activity feed, and performance charts.

### 3.2 Accounts & Net Worth (`AccountsTab`)
- **Account CRUD Operations**:
  - Add account (Name, Institution, Type: *Checking, Savings, Credit, Investment, Retirement*, Account Number Mask, Balance, Color, Source).
  - Edit account name and balance.
  - Delete account (removes locally and deletes record from Supabase table `accounts` where `user_id = user.id`).
- **Account Filtering**: Filter by Assets, Liabilities, Linked (Plaid/API), Manual, or Unmapped.
- **Health & Leverage Ratios**: Automatic computation of Debt-to-Asset ratio and financial health tier (*Strong Financial Health*, *Moderate Leverage*, etc.).
- **Wealth Velocity & Net Worth Simulator**:
  - Interactive manual input box for **Monthly Savings** (initialized to `$0`, fully keyboard-editable and backspace-supported).
  - Inline validation: Displays a high-velocity warning badge when monthly savings exceed the default slider maximum (`> $10,000/mo`).
  - Interactive range slider ($100/mo to $10,000/mo).
  - Compounding Projections: Automatically computes 1-Year, 3-Year, and 5-Year net worth horizons using monthly compounding formulas factoring in the effective annual percentage yield (APY).

### 3.3 Portfolio, Tax & Retirement Planning (`PortfolioTab` & `BlueprintTab`)
- **Multi-Year Portfolio Tracking**: Track balances, invested amounts, and contributions across asset classes (401k, Roth IRA, Traditional IRA, HSA, ESPP, Cash/CD, 529).
- **Year Management**: Add new financial years, update year-specific salary and asset values, reset year values, and delete years.
- **IRS Limit Integration**: Reference built-in IRS contribution limits (2023–2026) for 401(k), IRAs, HSA, and 529 plans.
- **Paycheck & Tax Calculator**: Compute take-home pay, federal/state tax withholdings, and retirement deferrals based on annual salary, pay frequency, filing status, and 401(k) contribution percentage.

### 3.4 Budgeting & Expense Tracker (`ExpensesTab`)
- **Monthly Budget & Category Caps**:
  - Define total monthly budget.
  - Manage expense categories (Groceries, Dining, Subscriptions, Shopping, Transport, Travel, Utilities, Entertainment) with individual spending caps. Real users initialize with `$0` limits.
- **Pacing & Velocity Alerts**:
  - Compute period-to-date spending vs. elapsed time percentage (budget pacing).
  - Smart insights alerting users to pacing anomalies, subscription renewals, or category overages.
- **Spending Trends & Distribution**:
  - Aggregate transaction spending by category and payment card.
  - Track recurring subscriptions and bills separately.
- **Transaction CRUD Operations**:
  - Add transaction (Amount, Description, Card ID, Category ID, Date, Recurring flag).
  - Delete transaction (removes from local state and deletes record from Supabase table `transactions`).
  - Automatic synchronization to Supabase `transactions` table with success/error toast notifications.

### 3.5 Household Goals & Milestones (`GoalsTab`)
- **Goal Types**:
  - *Save Up (Asset / Accumulation)*: Target amount, target date, monthly contribution, linked account allocation percentage.
  - *Pay Down (Debt / Liabilities)*: Total balance owed, APR %, minimum monthly payment, payoff target date.
- **Goal Templates**:
  - Pre-defined templates for emergency funds, real estate, and credit card paydown.
  - **Important Rule**: When adding a goal from a template, the initial saved / current amount (`current`) defaults to **$0** (`0`) at starting.
- **Goal CRUD & Deposit Simulation**:
  - Create new goal or edit existing goal. Dedicated input field for **Current Saved ($)** balance.
  - Deposit / Paydown simulator: Add funds to a savings goal or pay down principal on a debt goal.
  - Delete milestone: Removes locally and deletes record from Supabase table `goals`.
  - Full Supabase persistence on create/edit/delete with success confirmation and error failure toasts.

### 3.6 Settings & Data Management (`SettingsTab`)
- **Profile & Household**: Edit display name, email, handle, and avatar accent color.
- **Security & Password**: Secure password update functionality (for authenticated real users).
- **Privacy Mode**: Toggle privacy shielding (replaces all numeric financial values with secure `$••••••` masks).
- **Appearance Themes**: Select between Dark Mode, Light Mode, and Glassmorphic themes (synced to `localStorage` and root document classes).
- **Data & Backups**:
  - **Export Full JSON Backup**: Download complete JSON payload containing profile, household, salary, portfolios, accounts, expenses, and transactions.
  - **Demo Template Loader**: Available only in demo mode to load sample mock templates.
  - **Workspace & Data Deletion**:
    - *Demo Users*: "Wipe to Clean Slate" resets local demo workspace.
    - *Real Users*: **"Delete All User Records & Data"** securely deletes every financial record related to the user in Supabase (`portfolios`, `accounts`, `expenses`, `transactions`, `goals`) while **strictly preserving their login credentials and auth session**.
- **Cloud Synchronization**: Test database connection, view last sync timestamp, and trigger manual cloud sync across all modules.

---

## 4. Navigation & Routing Mechanics

- **Hash-Based Routing**: 100% GitHub Pages 404-proof hash routing supporting direct navigation:
  - `#/dashboard` → Dashboard
  - `#/accounts` → Accounts & Wealth Velocity
  - `#/portfolio` → Net Worth & Asset Allocation
  - `#/transactions` → Ledger Transactions
  - `#/expenses` → Budget & Pacing
  - `#/goals` → Household Milestones
  - `#/tax` → Tax Brackets
  - `#/credit` → Credit Card Paydown
  - `#/blueprint/paycheck` → Paycheck & Tax Calculator
  - `#/settings/...` → User Settings & Preferences
- **Command Menu & Quick Switchers**: Global command palette (Cmd/Ctrl + K) for rapid keyboard navigation across all tabs and actions.
- **Header Profile Popover**: Quick access to theme switching (with high-visibility highlight for active themes), user details, and context-aware actions.

---

**Model & Provider:** FreeTierCombo (Provider: Google / Anthropic)