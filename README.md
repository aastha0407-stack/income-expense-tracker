# Ledgerly — Income & Expense Tracker

**Milestone Project 1** | A responsive, browser-based income and expense tracker built with **semantic HTML5**, **CSS3**, and **vanilla ES6+ JavaScript** (no frameworks or external JS libraries).

**Live Demo:** `https://<your-username>.github.io/income-expense-tracker/` *(update after deploying)*

---

## Problem Statement

Many students struggle to keep track of allowances, freelance earnings, and daily spending. **Ledgerly** provides a clean, fast web app where users can log income and expenses, watch their balance update instantly, visualize spending by category, and review all entries in one place.

---

## Screenshots

> Add your screenshots to a `screenshots/` folder and replace the placeholders below before submitting on the LMS.

- `screenshots/desktop-light.png` — Desktop dashboard (Light mode)
- `screenshots/desktop-dark.png` — Desktop dashboard (Dark mode)
- `screenshots/mobile.png` — Responsive mobile layout

---

## Features

### Core Features (Must Have)
- **Add a Transaction**: Accessible form with description, positive amount, type (`Income` / `Expense`), category (auto-updates per type), and date.
- **Instant Summary Cards**: Live **Current Balance**, **Total Income**, **Total Expenses**, and savings percentage updated on every change.
- **Visually Distinct Transaction List**: Color-coded green (`+`) for income and red (`−`) for expenses with category pills and formatted dates.
- **Edit & Delete Transactions**: Inline editing (loads the selected entry back into the form) and one-click deletion with instant recalculation.
- **Form Validation & Error Handling**: Blocks empty fields, short descriptions, missing categories/dates, and zero/negative amounts with clear inline error messages (`role="alert"`).
- **Persistent Storage**: Automatically saves and restores transactions, theme preference, and chosen second currency via `localStorage`.
- **Search & Filter**: Filter by type (`All`, `Income`, `Expense`), category dropdown, or keyword search — with a Reset Filters button.
- **Friendly Empty State**: Displays helpful guidance when there are no transactions or when filters return zero matches.

### Stretch (Bonus) Features
- **Dark / Light Mode Toggle**: Persisted theme switcher respecting system preference on first visit.
- **Category-Wise Spending Chart**: Pure CSS `conic-gradient` donut chart paired with animated percentage progress bars — zero chart libraries.
- **Export Transactions as CSV**: Properly escaped CSV file download generated client-side using `Blob` and `URL.createObjectURL`.
- **Live Currency Exchange Rate (`fetch` + `async`/`await`)**: Converts your current balance from `INR` into `USD`, `EUR`, `GBP`, `JPY`, or `CAD` using the free Open Exchange Rate API (`https://open.er-api.com/v6/latest/INR`) with graceful offline fallback handling.

---

## Project Structure

```text
income-expense-tracker/
├── index.html      # Semantic HTML5 layout & accessible form controls
├── style.css       # Mobile-first CSS3 (Custom Properties, Grid, Flexbox, Dark mode, Donut chart)
├── script.js       # Vanilla ES6+ logic (CRUD, validation, localStorage, chart, CSV, fetch API)
├── .gitignore      # Ignores OS/editor temp files
└── README.md       # Project documentation, viva guide & AI disclosure
```

---

## ES6+ & Technical Concepts Demonstrated

- **`const` / `let`** with clear scoping and zero global pollution
- **Arrow functions** and small single-responsibility helpers
- **Template literals** for clean DOM rendering (protected by `escapeHtml()` to prevent XSS)
- **Array methods**: `.reduce()`, `.filter()`, `.map()`, `.find()`, `.sort()`
- **Destructuring & spread syntax**: `const { id, description, amount, type, category, date } = item`
- **Event delegation** on the transaction list for efficient Edit/Delete button handling
- **Async JavaScript**: `async`/`await` + `fetch()` wrapped in `try`/`catch` for currency rates
- **Semantic HTML5 & Accessibility**: `<header>`, `<main>`, `<section>`, `<article>`, `<fieldset>`, `<legend>`, `<form>`, `<footer>`, `<label for>` for every input, skip-to-content link, `aria-live="polite"`, `role="alert"`, and visible `:focus-visible` outlines
- **Responsive Design**: Mobile-first CSS Grid & Flexbox with breakpoints at `640px` (tablet) and `992px` (desktop)

---

## How to Run Locally

1. Clone or download this folder.
2. Open `index.html` directly in any browser — or right-click `index.html` in VS Code and choose **Open with Live Server**.
3. Click **Load sample entries** under the form if you want to explore the chart, filters, and CSV export right away.

---

## Deployment (GitHub Pages)

1. Push this repository to GitHub (see commands below).
2. Open your repo → **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch** → `main` / `/ (root)` → **Save**.
4. Copy the generated live URL and update the **Live Demo** link at the top of this README.

---

## Quick Viva Walkthrough (How the Code Works)

- **State & Storage**: All transactions live in the `transactions` array in `script.js` and are synced to `localStorage` via `saveTransactions()` after every add, edit, delete, or clear.
- **Single Render Flow**: Whenever state changes, `renderAll()` recalculates totals with `.reduce()`, redraws the CSS `conic-gradient` donut chart & bars, and re-renders the filtered transaction list.
- **Validation**: `validateForm()` checks description length, numeric amount `> 0`, date, and category before returning a clean transaction object (or `null` while showing inline error messages).
- **API Integration**: `fetchExchangeRates()` calls the free Open ER-API using `fetch` and `async`/`await`, stores the returned rate table in `exchangeRates`, and handles network errors inside `catch`.

---

## AI Usage Disclosure

AI assistance was used during development to help structure the initial layout, write clean ES6+ boilerplate (HTML5 semantics, responsive CSS Grid/Flexbox tokens, CSV escaping, and `fetch`/`async`/`await` error handling), debug edge cases (XSS escaping and offline currency fallback), and draft this README documentation. All code has been organized into small, commented functions so every part can be reviewed, modified, and explained clearly.
