/* ============================================================
   Ledgerly — Income & Expense Tracker
   Pure Vanilla JavaScript (ES6+)
   Features: Add/Edit/Delete, Validation, localStorage,
   Filters & Search, CSS Donut Chart, CSV Export, Dark Mode,
   and Live Currency Exchange via fetch + async/await.
   ============================================================ */

// ============================================================
// 1. Constants & Configuration
// ============================================================
const STORAGE_KEYS = {
  transactions: "ledgerly_transactions_v1",
  theme: "ledgerly_theme",
  currency: "ledgerly_target_currency"
};

const CATEGORIES = {
  income: ["Allowance", "Scholarship", "Part-Time Job", "Freelance", "Gift", "Other Income"],
  expense: ["Food & Canteen", "Travel & Commute", "Books & Study", "Hostel & Rent", "Entertainment", "Shopping", "Health", "Other"]
};

// Distinct colors used for the pure-CSS donut chart and category bars
const CATEGORY_COLORS = {
  "Food & Canteen": "#f97316",
  "Travel & Commute": "#0ea5e9",
  "Books & Study": "#6366f1",
  "Hostel & Rent": "#8b5cf6",
  "Entertainment": "#ec4899",
  "Shopping": "#eab308",
  "Health": "#14b8a6",
  "Other": "#64748b"
};

const CURRENCY_SYMBOLS = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  JPY: "¥",
  CAD: "C$"
};

const EXCHANGE_API_URL = "https://open.er-api.com/v6/latest/INR";

// Sample starter data (loaded only when the user clicks "Load sample entries")
const SAMPLE_TRANSACTIONS = [
  { id: "sample-1", description: "Monthly Student Allowance", amount: 8000, type: "income", category: "Allowance", date: "2026-12-01" },
  { id: "sample-2", description: "Freelance UI Project", amount: 4500, type: "income", category: "Freelance", date: "2026-12-12" },
  { id: "sample-3", description: "Hostel Mess & Canteen", amount: 2800, type: "expense", category: "Food & Canteen", date: "2026-12-14" },
  { id: "sample-4", description: "Metro Pass Renewal", amount: 950, type: "expense", category: "Travel & Commute", date: "2026-12-16" },
  { id: "sample-5", description: "Algorithms Reference Book", amount: 680, type: "expense", category: "Books & Study", date: "2026-12-18" },
  { id: "sample-6", description: "Movie & Coffee with Friends", amount: 520, type: "expense", category: "Entertainment", date: "2026-12-22" }
];

// ============================================================
// 2. Application State
// ============================================================
let transactions = loadFromStorage(STORAGE_KEYS.transactions, []);
let editingId = null;
let exchangeRates = null;
let ratesStatus = "loading"; // "loading" | "ready" | "error"

const filters = {
  type: "all",
  category: "all",
  search: ""
};

// ============================================================
// 3. DOM Element References
// ============================================================
const dom = {
  form: document.getElementById("transactionForm"),
  formHeading: document.getElementById("formHeading"),
  submitBtn: document.getElementById("submitBtn"),
  cancelEditBtn: document.getElementById("cancelEditBtn"),
  description: document.getElementById("description"),
  amount: document.getElementById("amount"),
  date: document.getElementById("date"),
  category: document.getElementById("category"),
  typeExpense: document.getElementById("typeExpense"),
  typeIncome: document.getElementById("typeIncome"),

  // Error message slots
  errDescription: document.getElementById("errDescription"),
  errAmount: document.getElementById("errAmount"),
  errDate: document.getElementById("errDate"),
  errCategory: document.getElementById("errCategory"),

  // Summary cards
  balanceAmount: document.getElementById("balanceAmount"),
  incomeAmount: document.getElementById("incomeAmount"),
  expenseAmount: document.getElementById("expenseAmount"),
  incomeCount: document.getElementById("incomeCount"),
  expenseCount: document.getElementById("expenseCount"),
  savingsRateBadge: document.getElementById("savingsRateBadge"),
  convertedBalance: document.getElementById("convertedBalance"),
  targetCurrency: document.getElementById("targetCurrency"),

  // Analytics / Chart
  donutChart: document.getElementById("donutChart"),
  donutTotal: document.getElementById("donutTotal"),
  categoryBarsList: document.getElementById("categoryBarsList"),

  // List & filters
  transactionList: document.getElementById("transactionList"),
  visibleCountLabel: document.getElementById("visibleCountLabel"),
  emptyState: document.getElementById("emptyState"),
  emptyTitle: document.getElementById("emptyTitle"),
  emptyDesc: document.getElementById("emptyDesc"),
  resetFilterBtn: document.getElementById("resetFilterBtn"),
  searchInput: document.getElementById("searchInput"),
  categoryFilter: document.getElementById("categoryFilter"),
  typeFilterBtns: document.querySelectorAll("[data-type-filter]"),

  // Utilities
  themeToggleBtn: document.getElementById("themeToggleBtn"),
  themeIcon: document.getElementById("themeIcon"),
  exportCsvBtn: document.getElementById("exportCsvBtn"),
  loadSampleBtn: document.getElementById("loadSampleBtn"),
  clearAllBtn: document.getElementById("clearAllBtn"),
  toastRegion: document.getElementById("toastRegion"),
  currentYear: document.getElementById("currentYear")
};

// ============================================================
// 4. Helper Utilities
// ============================================================
function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const saveTransactions = () => {
  localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
};

const formatINR = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);

const formatDisplayDate = (isoDate) => {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
};

const getTodayISO = () => {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().split("T")[0];
};

// Prevent XSS when rendering user-entered descriptions in template literals
const escapeHtml = (text) =>
  String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const generateId = () =>
  `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const getSelectedType = () => (dom.typeIncome.checked ? "income" : "expense");

const showToast = (message, tone = "info") => {
  const toast = document.createElement("div");
  toast.className = `toast ${tone === "income" ? "toast-income" : tone === "expense" ? "toast-expense" : ""}`;
  toast.textContent = message;
  dom.toastRegion.appendChild(toast);

  window.setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(8px)";
    toast.style.transition = "opacity 0.2s ease, transform 0.2s ease";
    window.setTimeout(() => toast.remove(), 220);
  }, 3000);
};

// ============================================================
// 5. Category Dropdowns
// ============================================================
const populateCategorySelect = (type, selectedValue = "") => {
  const list = CATEGORIES[type] || [];
  const optionsMarkup = [
    `<option value="">Select category...</option>`,
    ...list.map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`)
  ].join("");

  dom.category.innerHTML = optionsMarkup;
  if (selectedValue && list.includes(selectedValue)) {
    dom.category.value = selectedValue;
  }
};

const populateCategoryFilter = () => {
  const allCategories = [...CATEGORIES.expense, ...CATEGORIES.income];
  const current = dom.categoryFilter.value || "all";
  dom.categoryFilter.innerHTML = [
    `<option value="all">All Categories</option>`,
    ...allCategories.map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`)
  ].join("");
  dom.categoryFilter.value = current;
};

// ============================================================
// 6. Calculations & Rendering
// ============================================================
const computeTotals = (items = transactions) => {
  const { income, expense, incomeItems, expenseItems } = items.reduce(
    (acc, { type, amount }) => {
      if (type === "income") {
        acc.income += amount;
        acc.incomeItems += 1;
      } else {
        acc.expense += amount;
        acc.expenseItems += 1;
      }
      return acc;
    },
    { income: 0, expense: 0, incomeItems: 0, expenseItems: 0 }
  );

  const balance = income - expense;
  const savingsRate = income > 0 ? Math.round(((income - expense) / income) * 100) : 0;
  return { income, expense, balance, incomeItems, expenseItems, savingsRate };
};

const renderSummary = () => {
  const { income, expense, balance, incomeItems, expenseItems, savingsRate } = computeTotals();

  dom.balanceAmount.textContent = formatINR(balance);
  dom.incomeAmount.textContent = formatINR(income);
  dom.expenseAmount.textContent = formatINR(expense);

  dom.incomeCount.textContent = `${incomeItems} ${incomeItems === 1 ? "income entry" : "income entries"}`;
  dom.expenseCount.textContent = `${expenseItems} ${expenseItems === 1 ? "expense entry" : "expense entries"}`;
  dom.savingsRateBadge.textContent = `${savingsRate}% saved`;

  renderConvertedBalance(balance);
};

const renderConvertedBalance = (balanceInINR) => {
  const target = dom.targetCurrency.value;
  if (ratesStatus === "loading") {
    dom.convertedBalance.textContent = `Fetching ${target} rate...`;
    return;
  }
  if (ratesStatus === "error" || !exchangeRates || !exchangeRates[target]) {
    dom.convertedBalance.textContent = `Offline (${target} rate unavailable)`;
    return;
  }

  const rate = exchangeRates[target];
  const converted = balanceInINR * rate;
  const symbol = CURRENCY_SYMBOLS[target] || "";
  const formatted = converted.toLocaleString("en-US", {
    minimumFractionDigits: target === "JPY" ? 0 : 2,
    maximumFractionDigits: target === "JPY" ? 0 : 2
  });

  dom.convertedBalance.textContent = `≈ ${symbol}${formatted} ${target} (1 INR = ${rate.toFixed(4)})`;
};

const renderCategoryChart = () => {
  const expenseOnly = transactions.filter(({ type }) => type === "expense");
  const totalExpenses = expenseOnly.reduce((sum, { amount }) => sum + amount, 0);

  dom.donutTotal.textContent =
    totalExpenses >= 1000
      ? `₹${(totalExpenses / 1000).toFixed(1)}k`
      : `₹${Math.round(totalExpenses)}`;

  if (expenseOnly.length === 0 || totalExpenses === 0) {
    dom.donutChart.style.background = "var(--border)";
    dom.categoryBarsList.innerHTML = `
      <li class="analytics-empty">Add an expense transaction to see your category breakdown chart.</li>
    `;
    return;
  }

  // Group expenses by category using reduce
  const totalsByCategory = expenseOnly.reduce((acc, { category, amount }) => {
    acc[category] = (acc[category] || 0) + amount;
    return acc;
  }, {});

  const sortedEntries = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1]);

  // Build conic-gradient stops for the pure CSS donut chart
  let cumulativePercent = 0;
  const gradientStops = sortedEntries.map(([category, amount]) => {
    const percent = (amount / totalExpenses) * 100;
    const start = cumulativePercent.toFixed(2);
    cumulativePercent += percent;
    const end = cumulativePercent.toFixed(2);
    const color = CATEGORY_COLORS[category] || "#64748b";
    return `${color} ${start}% ${end}%`;
  });

  dom.donutChart.style.background = `conic-gradient(${gradientStops.join(", ")})`;

  dom.categoryBarsList.innerHTML = sortedEntries
    .map(([category, amount]) => {
      const percent = Math.round((amount / totalExpenses) * 100);
      const color = CATEGORY_COLORS[category] || "#64748b";
      return `
        <li class="category-bar-item">
          <div class="category-bar-top">
            <span class="category-name">
              <span class="category-dot" style="background: ${color}" aria-hidden="true"></span>
              ${escapeHtml(category)}
            </span>
            <span class="category-amount">${formatINR(amount)} (${percent}%)</span>
          </div>
          <div class="progress-track" aria-hidden="true">
            <div class="progress-fill" style="width: ${percent}%; background: ${color};"></div>
          </div>
        </li>
      `;
    })
    .join("");
};

const getFilteredTransactions = () => {
  const query = filters.search.trim().toLowerCase();

  return [...transactions]
    .filter(({ type, category, description }) => {
      const matchesType = filters.type === "all" || type === filters.type;
      const matchesCategory = filters.category === "all" || category === filters.category;
      const matchesSearch =
        !query ||
        description.toLowerCase().includes(query) ||
        category.toLowerCase().includes(query);
      return matchesType && matchesCategory && matchesSearch;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));
};

const renderTransactions = () => {
  const filtered = getFilteredTransactions();
  const hasAnyData = transactions.length > 0;
  const isFiltering = filters.type !== "all" || filters.category !== "all" || filters.search.trim() !== "";

  dom.visibleCountLabel.textContent = `${filtered.length} ${filtered.length === 1 ? "entry" : "entries"}`;

  if (filtered.length === 0) {
    dom.transactionList.innerHTML = "";
    dom.emptyState.classList.remove("is-hidden");

    if (hasAnyData && isFiltering) {
      dom.emptyTitle.textContent = "No matching transactions";
      dom.emptyDesc.textContent = "Try adjusting your search query, type filter, or selected category.";
      dom.resetFilterBtn.classList.remove("is-hidden");
    } else {
      dom.emptyTitle.textContent = "No transactions yet";
      dom.emptyDesc.textContent = "Add your first income or expense using the form to start tracking your balance automatically.";
      dom.resetFilterBtn.classList.add("is-hidden");
    }
    return;
  }

  dom.emptyState.classList.add("is-hidden");

  dom.transactionList.innerHTML = filtered
    .map(({ id, description, amount, type, category, date }) => {
      const isIncome = type === "income";
      const sign = isIncome ? "+" : "−";
      return `
        <li class="transaction-item ${isIncome ? "is-income" : "is-expense"}" data-id="${escapeHtml(id)}">
          <div class="transaction-main">
            <p class="transaction-desc" title="${escapeHtml(description)}">${escapeHtml(description)}</p>
            <div class="transaction-meta">
              <span class="cat-pill">${escapeHtml(category)}</span>
              <time datetime="${escapeHtml(date)}">${escapeHtml(formatDisplayDate(date))}</time>
            </div>
          </div>

          <div class="transaction-right">
            <span class="transaction-amount ${isIncome ? "amount-income" : "amount-expense"}">
              ${sign}${formatINR(amount)}
            </span>

            <div class="row-actions">
              <button
                type="button"
                class="action-icon-btn"
                data-action="edit"
                data-id="${escapeHtml(id)}"
                aria-label="Edit ${escapeHtml(description)}"
                title="Edit transaction"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              </button>

              <button
                type="button"
                class="action-icon-btn btn-delete"
                data-action="delete"
                data-id="${escapeHtml(id)}"
                aria-label="Delete ${escapeHtml(description)}"
                title="Delete transaction"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M3 6h18" />
                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                </svg>
              </button>
            </div>
          </div>
        </li>
      `;
    })
    .join("");
};

const renderAll = () => {
  renderSummary();
  renderCategoryChart();
  renderTransactions();
};

// ============================================================
// 7. Validation & Form Actions (Add / Edit / Delete)
// ============================================================
const setFieldError = (inputEl, errorEl, message = "") => {
  inputEl.classList.toggle("is-invalid", Boolean(message));
  errorEl.textContent = message;
};

const clearAllErrors = () => {
  setFieldError(dom.description, dom.errDescription, "");
  setFieldError(dom.amount, dom.errAmount, "");
  setFieldError(dom.date, dom.errDate, "");
  setFieldError(dom.category, dom.errCategory, "");
};

const validateForm = () => {
  const description = dom.description.value.trim();
  const rawAmount = dom.amount.value.trim();
  const amount = Number.parseFloat(rawAmount);
  const date = dom.date.value;
  const category = dom.category.value;

  let isValid = true;

  if (!description) {
    setFieldError(dom.description, dom.errDescription, "Description is required.");
    isValid = false;
  } else if (description.length < 2) {
    setFieldError(dom.description, dom.errDescription, "Enter at least 2 characters.");
    isValid = false;
  } else {
    setFieldError(dom.description, dom.errDescription, "");
  }

  if (!rawAmount || Number.isNaN(amount)) {
    setFieldError(dom.amount, dom.errAmount, "Please enter a valid number.");
    isValid = false;
  } else if (amount <= 0) {
    setFieldError(dom.amount, dom.errAmount, "Amount must be greater than zero.");
    isValid = false;
  } else {
    setFieldError(dom.amount, dom.errAmount, "");
  }

  if (!date) {
    setFieldError(dom.date, dom.errDate, "Please choose a date.");
    isValid = false;
  } else {
    setFieldError(dom.date, dom.errDate, "");
  }

  if (!category) {
    setFieldError(dom.category, dom.errCategory, "Please select a category.");
    isValid = false;
  } else {
    setFieldError(dom.category, dom.errCategory, "");
  }

  return isValid
    ? { description, amount: Number(amount.toFixed(2)), type: getSelectedType(), category, date }
    : null;
};

const resetFormMode = () => {
  editingId = null;
  dom.form.reset();
  dom.typeExpense.checked = true;
  populateCategorySelect("expense");
  dom.date.value = getTodayISO();
  dom.formHeading.textContent = "Add Transaction";
  dom.submitBtn.textContent = "Add Transaction";
  dom.cancelEditBtn.classList.add("is-hidden");
  clearAllErrors();
};

const startEditTransaction = (id) => {
  const tx = transactions.find((item) => item.id === id);
  if (!tx) return;

  editingId = tx.id;
  dom.typeIncome.checked = tx.type === "income";
  dom.typeExpense.checked = tx.type === "expense";
  populateCategorySelect(tx.type, tx.category);

  dom.description.value = tx.description;
  dom.amount.value = tx.amount;
  dom.date.value = tx.date;

  dom.formHeading.textContent = "Edit Transaction";
  dom.submitBtn.textContent = "Save Changes";
  dom.cancelEditBtn.classList.remove("is-hidden");
  clearAllErrors();

  dom.description.focus();
  dom.form.scrollIntoView({ behavior: "smooth", block: "nearest" });
};

const deleteTransaction = (id) => {
  const target = transactions.find((item) => item.id === id);
  if (!target) return;

  transactions = transactions.filter((item) => item.id !== id);
  if (editingId === id) resetFormMode();

  saveTransactions();
  renderAll();
  showToast(`Deleted "${target.description}".`);
};

const handleFormSubmit = (event) => {
  event.preventDefault();
  const entry = validateForm();
  if (!entry) return;

  if (editingId) {
    transactions = transactions.map((item) =>
      item.id === editingId ? { ...item, ...entry } : item
    );
    showToast("Transaction updated!", entry.type);
  } else {
    transactions.unshift({ id: generateId(), ...entry });
    showToast(
      `Added ${entry.type === "income" ? "income" : "expense"}: ${formatINR(entry.amount)}`,
      entry.type
    );
  }

  saveTransactions();
  resetFormMode();
  renderAll();
};

// ============================================================
// 8. CSV Export (Stretch Feature)
// ============================================================
const escapeCsvCell = (value) => {
  const str = String(value ?? "");
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
};

const exportToCsv = () => {
  if (transactions.length === 0) {
    showToast("No transactions to export yet.");
    return;
  }

  const header = ["Date", "Description", "Type", "Category", "Amount (INR)"];
  const rows = transactions.map(({ date, description, type, category, amount }) =>
    [date, description, type, category, amount.toFixed(2)].map(escapeCsvCell).join(",")
  );

  const csvContent = [header.join(","), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `ledgerly-transactions-${getTodayISO()}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  showToast("CSV downloaded successfully!", "income");
};

// ============================================================
// 9. Currency Exchange API via fetch + async/await (Stretch)
// ============================================================
const fetchExchangeRates = async () => {
  ratesStatus = "loading";
  renderConvertedBalance(computeTotals().balance);

  try {
    const response = await fetch(EXCHANGE_API_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    if (data && data.result === "success" && data.rates) {
      exchangeRates = data.rates;
      ratesStatus = "ready";
    } else {
      throw new Error("Invalid exchange rate payload");
    }
  } catch (error) {
    console.warn("Could not fetch exchange rates:", error);
    ratesStatus = "error";
  }

  renderConvertedBalance(computeTotals().balance);
};

// ============================================================
// 10. Dark / Light Theme Toggle (Stretch Feature)
// ============================================================
const updateThemeIcon = (theme) => {
  dom.themeToggleBtn.setAttribute(
    "aria-label",
    theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
  );
  dom.themeIcon.innerHTML =
    theme === "dark"
      ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`
      : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
};

const initTheme = () => {
  const saved = localStorage.getItem(STORAGE_KEYS.theme);
  const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  const theme = saved || (prefersDark ? "dark" : "light");

  document.documentElement.setAttribute("data-theme", theme);
  updateThemeIcon(theme);
};

const toggleTheme = () => {
  const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem(STORAGE_KEYS.theme, next);
  updateThemeIcon(next);
};

// ============================================================
// 11. Event Listeners & Initialization
// ============================================================
const bindEvents = () => {
  dom.form.addEventListener("submit", handleFormSubmit);
  dom.cancelEditBtn.addEventListener("click", resetFormMode);

  // Switch categories dynamically when user toggles Income / Expense
  [dom.typeExpense, dom.typeIncome].forEach((radio) => {
    radio.addEventListener("change", () => populateCategorySelect(getSelectedType()));
  });

  // Event delegation for Edit and Delete buttons inside the transaction list
  dom.transactionList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const { action, id } = button.dataset;
    if (action === "edit") startEditTransaction(id);
    if (action === "delete") deleteTransaction(id);
  });

  // Filters
  dom.typeFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filters.type = btn.dataset.typeFilter;
      dom.typeFilterBtns.forEach((el) => {
        const isActive = el === btn;
        el.classList.toggle("active", isActive);
        el.setAttribute("aria-pressed", String(isActive));
      });
      renderTransactions();
    });
  });

  dom.searchInput.addEventListener("input", (event) => {
    filters.search = event.target.value;
    renderTransactions();
  });

  dom.categoryFilter.addEventListener("change", (event) => {
    filters.category = event.target.value;
    renderTransactions();
  });

  dom.resetFilterBtn.addEventListener("click", () => {
    filters.type = "all";
    filters.category = "all";
    filters.search = "";
    dom.searchInput.value = "";
    dom.categoryFilter.value = "all";
    dom.typeFilterBtns.forEach((el) => {
      const isAll = el.dataset.typeFilter === "all";
      el.classList.toggle("active", isAll);
      el.setAttribute("aria-pressed", String(isAll));
    });
    renderTransactions();
  });

  // Currency selector
  dom.targetCurrency.addEventListener("change", (event) => {
    localStorage.setItem(STORAGE_KEYS.currency, event.target.value);
    renderConvertedBalance(computeTotals().balance);
  });

  // Header & utility actions
  dom.themeToggleBtn.addEventListener("click", toggleTheme);
  dom.exportCsvBtn.addEventListener("click", exportToCsv);

  dom.loadSampleBtn.addEventListener("click", () => {
    const existingIds = new Set(transactions.map(({ id }) => id));
    const freshSamples = SAMPLE_TRANSACTIONS.filter(({ id }) => !existingIds.has(id));
    if (freshSamples.length === 0) {
      showToast("Sample entries are already loaded.");
      return;
    }
    transactions = [...freshSamples, ...transactions];
    saveTransactions();
    renderAll();
    showToast(`Loaded ${freshSamples.length} sample entries.`, "income");
  });

  dom.clearAllBtn.addEventListener("click", () => {
    if (transactions.length === 0) {
      showToast("There are no transactions to clear.");
      return;
    }
    const confirmed = window.confirm("Delete all saved transactions? This cannot be undone.");
    if (!confirmed) return;

    transactions = [];
    saveTransactions();
    resetFormMode();
    renderAll();
    showToast("All transactions cleared.", "expense");
  });
};

const initApp = () => {
  initTheme();
  dom.currentYear.textContent = new Date().getFullYear();

  const savedCurrency = localStorage.getItem(STORAGE_KEYS.currency);
  if (savedCurrency && CURRENCY_SYMBOLS[savedCurrency]) {
    dom.targetCurrency.value = savedCurrency;
  }

  dom.date.value = getTodayISO();
  populateCategorySelect("expense");
  populateCategoryFilter();
  bindEvents();
  renderAll();
  fetchExchangeRates();
};

document.addEventListener("DOMContentLoaded", initApp);
