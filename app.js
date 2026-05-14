const STORAGE_KEY = "pulse-ledger-state-v2";
const NOTIFICATION_KEY = "pulse-ledger-notified-alerts";
const MS_PER_DAY = 1000 * 60 * 60 * 24;

const defaultState = {
  profile: {
    ownerName: "",
    currency: "USD",
    reminderDays: 7,
    contactPoint: "",
  },
  accounts: [],
  cards: [],
};

const demoState = {
  profile: {
    ownerName: "Alex Parker",
    currency: "USD",
    reminderDays: 7,
    contactPoint: "alex@example.com",
  },
  accounts: [
    {
      id: crypto.randomUUID(),
      institution: "Chase",
      name: "Main Checking",
      type: "Checking",
      balance: 3240.18,
      threshold: 800,
      renewalDate: daysFromNow(18),
      accountNumberHint: "4321",
      notes: "Salary deposit account",
    },
    {
      id: crypto.randomUUID(),
      institution: "Ally",
      name: "Emergency Savings",
      type: "Savings",
      balance: 9200,
      threshold: 5000,
      renewalDate: "",
      accountNumberHint: "1198",
      notes: "Emergency fund",
    },
  ],
  cards: [
    {
      id: crypto.randomUUID(),
      bank: "Citi",
      name: "Travel Rewards Visa",
      outstandingBalance: 860.42,
      dueDate: daysFromNow(4),
      autopay: false,
      reminderDays: 5,
      lastFourDigits: "7788",
      notes: "Pay after monthly statement closes",
    },
    {
      id: crypto.randomUUID(),
      bank: "Amex",
      name: "Everyday Cashback",
      outstandingBalance: 122.1,
      dueDate: daysFromNow(11),
      autopay: true,
      reminderDays: 3,
      lastFourDigits: "2204",
      notes: "",
    },
  ],
};

const state = loadState();

const elements = {
  profileForm: document.querySelector("#profile-form"),
  setupStatus: document.querySelector("#setup-status"),
  accountCount: document.querySelector("#account-count"),
  cardCount: document.querySelector("#card-count"),
  totalBalance: document.querySelector("#total-balance"),
  deadlineCount: document.querySelector("#deadline-count"),
  healthBadge: document.querySelector("#health-badge"),
  alertList: document.querySelector("#alert-list"),
  savedSummary: document.querySelector("#saved-summary"),
  accountsEditor: document.querySelector("#accounts-editor"),
  cardsEditor: document.querySelector("#cards-editor"),
  addAccountRow: document.querySelector("#add-account-row"),
  addCardRow: document.querySelector("#add-card-row"),
  saveAll: document.querySelector("#save-all"),
  seedDemo: document.querySelector("#seed-demo"),
  enableNotifications: document.querySelector("#enable-notifications"),
};

elements.addAccountRow.addEventListener("click", () => {
  state.accounts.push(createEmptyAccount());
  render();
});

elements.addCardRow.addEventListener("click", () => {
  state.cards.push(createEmptyCard(state.profile.reminderDays));
  render();
});

elements.saveAll.addEventListener("click", handleSaveAll);
elements.seedDemo.addEventListener("click", () => {
  replaceState(structuredClone(demoState));
  render();
});
elements.enableNotifications.addEventListener("click", enableNotifications);

render();
scheduleNotifications();
window.setInterval(render, 60 * 1000);

function loadState() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return structuredClone(defaultState);

  try {
    const parsed = JSON.parse(stored);
    return {
      profile: { ...defaultState.profile, ...(parsed.profile || {}) },
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      cards: Array.isArray(parsed.cards) ? parsed.cards : [],
    };
  } catch {
    return structuredClone(defaultState);
  }
}

function replaceState(nextState) {
  state.profile = nextState.profile;
  state.accounts = nextState.accounts;
  state.cards = nextState.cards;
  persistState();
}

function persistState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function render() {
  ensureAtLeastOneRow();
  renderProfile();
  renderAccountsEditor();
  renderCardsEditor();
  renderSummary();
  renderSavedSummary();
  scheduleNotifications();
}

function ensureAtLeastOneRow() {
  if (!state.accounts.length) state.accounts.push(createEmptyAccount());
  if (!state.cards.length) state.cards.push(createEmptyCard(state.profile.reminderDays));
}

function renderProfile() {
  document.querySelector("#profile-owner").value = state.profile.ownerName;
  document.querySelector("#profile-currency").value = state.profile.currency;
  document.querySelector("#profile-reminder-days").value = state.profile.reminderDays;
  document.querySelector("#profile-contact").value = state.profile.contactPoint;
}

function renderAccountsEditor() {
  elements.accountsEditor.innerHTML = "";
  state.accounts.forEach((account, index) => {
    const article = document.createElement("article");
    article.className = "editor-card";
    article.innerHTML = `
      <header>
        <div>
          <h3 class="row-title">Account ${index + 1}</h3>
          <p class="record-meta">Track balance floor and renewal date for this account.</p>
        </div>
        <span class="badge neutral">${escapeHtml(account.type || "New")}</span>
      </header>
      <div class="editor-grid">
        <label>
          Institution *
          <input data-entity="account" data-index="${index}" data-field="institution" type="text" value="${escapeHtml(account.institution || "")}" required />
        </label>
        <label>
          Account name *
          <input data-entity="account" data-index="${index}" data-field="name" type="text" value="${escapeHtml(account.name || "")}" required />
        </label>
        <label>
          Type *
          <select data-entity="account" data-index="${index}" data-field="type">
            ${renderOptions(["Checking", "Savings", "Investment", "Business"], account.type)}
          </select>
        </label>
        <label>
          Current balance *
          <input data-entity="account" data-index="${index}" data-field="balance" type="number" step="0.01" value="${valueOrEmpty(account.balance)}" required />
        </label>
        <label>
          Minimum safe balance *
          <input data-entity="account" data-index="${index}" data-field="threshold" type="number" step="0.01" value="${valueOrEmpty(account.threshold)}" required />
        </label>
        <label>
          Renewal / expiry date
          <input data-entity="account" data-index="${index}" data-field="renewalDate" type="date" value="${escapeHtml(account.renewalDate || "")}" />
        </label>
        <label>
          Account number hint
          <input data-entity="account" data-index="${index}" data-field="accountNumberHint" type="text" maxlength="8" value="${escapeHtml(account.accountNumberHint || "")}" placeholder="last 4 digits" />
        </label>
        <label class="span-2">
          Notes
          <input data-entity="account" data-index="${index}" data-field="notes" type="text" value="${escapeHtml(account.notes || "")}" placeholder="Optional notes" />
        </label>
      </div>
      <div class="editor-actions">
        <button type="button" data-remove="account" data-index="${index}">Remove row</button>
      </div>
    `;
    elements.accountsEditor.append(article);
  });
}

function renderCardsEditor() {
  elements.cardsEditor.innerHTML = "";
  state.cards.forEach((card, index) => {
    const article = document.createElement("article");
    article.className = "editor-card";
    article.innerHTML = `
      <header>
        <div>
          <h3 class="row-title">Card ${index + 1}</h3>
          <p class="record-meta">Track payment due dates and auto-pay coverage.</p>
        </div>
        <span class="badge neutral">${card.autopay ? "Auto-pay" : "Manual"}</span>
      </header>
      <div class="editor-grid">
        <label>
          Bank *
          <input data-entity="card" data-index="${index}" data-field="bank" type="text" value="${escapeHtml(card.bank || "")}" required />
        </label>
        <label>
          Card name *
          <input data-entity="card" data-index="${index}" data-field="name" type="text" value="${escapeHtml(card.name || "")}" required />
        </label>
        <label>
          Last 4 digits
          <input data-entity="card" data-index="${index}" data-field="lastFourDigits" type="text" maxlength="4" value="${escapeHtml(card.lastFourDigits || "")}" />
        </label>
        <label>
          Outstanding balance *
          <input data-entity="card" data-index="${index}" data-field="outstandingBalance" type="number" step="0.01" value="${valueOrEmpty(card.outstandingBalance)}" required />
        </label>
        <label>
          Payment due date *
          <input data-entity="card" data-index="${index}" data-field="dueDate" type="date" value="${escapeHtml(card.dueDate || "")}" required />
        </label>
        <label>
          Auto-pay *
          <select data-entity="card" data-index="${index}" data-field="autopay">
            <option value="false" ${card.autopay ? "" : "selected"}>Manual payment</option>
            <option value="true" ${card.autopay ? "selected" : ""}>Auto-pay enabled</option>
          </select>
        </label>
        <label>
          Reminder lead time (days)
          <input data-entity="card" data-index="${index}" data-field="reminderDays" type="number" min="1" max="60" value="${valueOrEmpty(card.reminderDays)}" />
        </label>
        <label class="span-2">
          Notes
          <input data-entity="card" data-index="${index}" data-field="notes" type="text" value="${escapeHtml(card.notes || "")}" placeholder="Optional notes" />
        </label>
      </div>
      <div class="editor-actions">
        <button type="button" data-remove="card" data-index="${index}">Remove row</button>
      </div>
    `;
    elements.cardsEditor.append(article);
  });

  bindEditorEvents();
}

function bindEditorEvents() {
  document.querySelectorAll("[data-entity]").forEach((input) => {
    input.addEventListener("input", handleEditorChange);
    input.addEventListener("change", handleEditorChange);
  });

  document.querySelectorAll("[data-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.index);
      if (button.dataset.remove === "account") {
        state.accounts.splice(index, 1);
      } else {
        state.cards.splice(index, 1);
      }
      render();
    });
  });
}

function handleEditorChange(event) {
  const target = event.currentTarget;
  const entity = target.dataset.entity;
  const index = Number(target.dataset.index);
  const field = target.dataset.field;
  const isNumeric = ["balance", "threshold", "outstandingBalance", "reminderDays"].includes(field);
  const isBoolean = field === "autopay";
  const nextValue = isBoolean ? target.value === "true" : isNumeric ? numberOrZero(target.value) : target.value;

  if (entity === "account") {
    state.accounts[index][field] = nextValue;
  } else {
    state.cards[index][field] = nextValue;
  }
}

function handleSaveAll() {
  const profileFormData = new FormData(elements.profileForm);
  const profile = {
    ownerName: String(profileFormData.get("ownerName")).trim(),
    currency: String(profileFormData.get("currency")),
    reminderDays: Number(profileFormData.get("reminderDays")),
    contactPoint: String(profileFormData.get("contactPoint")).trim(),
  };

  const validAccounts = state.accounts.filter(hasRequiredAccountFields);
  const validCards = state.cards.filter(hasRequiredCardFields);

  if (!profile.ownerName || !validAccounts.length) {
    alert("Please enter your name and at least one complete bank account.");
    return;
  }

  if (!validCards.length) {
    alert("Please enter at least one complete credit card.");
    return;
  }

  state.profile = profile;
  state.accounts = validAccounts.map((account) => ({
    ...account,
    id: account.id || crypto.randomUUID(),
    threshold: numberOrZero(account.threshold),
    balance: numberOrZero(account.balance),
  }));
  state.cards = validCards.map((card) => ({
    ...card,
    id: card.id || crypto.randomUUID(),
    outstandingBalance: numberOrZero(card.outstandingBalance),
    reminderDays: numberOrZero(card.reminderDays) || profile.reminderDays,
  }));

  persistState();
  render();
}

function renderSummary() {
  const alerts = collectAlerts();
  const urgentAlerts = alerts.filter((alert) => alert.level === "danger");
  const totalBalance = state.accounts.reduce((sum, account) => sum + numberOrZero(account.balance), 0);

  elements.accountCount.textContent = String(state.accounts.filter(hasRequiredAccountFields).length);
  elements.cardCount.textContent = String(state.cards.filter(hasRequiredCardFields).length);
  elements.totalBalance.textContent = formatMoney(totalBalance);
  elements.deadlineCount.textContent = String(alerts.length);

  const badgeClass = urgentAlerts.length ? "danger" : alerts.length ? "warning" : "neutral";
  const badgeText = urgentAlerts.length
    ? "Attention needed"
    : alerts.length
      ? "Upcoming deadlines"
      : "Setup looks good";

  elements.healthBadge.className = `badge ${badgeClass}`;
  elements.healthBadge.textContent = badgeText;

  const statusClass = state.profile.ownerName ? "neutral" : "warning";
  elements.setupStatus.className = `badge ${statusClass}`;
  elements.setupStatus.textContent = state.profile.ownerName ? "Saved profile" : "Draft";

  renderAlerts(alerts);
}

function renderAlerts(alerts) {
  elements.alertList.innerHTML = "";
  if (!alerts.length) {
    elements.alertList.append(createEmptyState("No active alerts yet. Save your setup to start monitoring dates."));
    return;
  }

  alerts.forEach((alert) => {
    const article = document.createElement("article");
    article.className = `alert-card ${alert.level}`;
    article.innerHTML = `
      <header>
        <div>
          <h3>${escapeHtml(alert.title)}</h3>
          <p class="alert-meta">${escapeHtml(alert.message)}</p>
        </div>
        <span class="badge ${alert.level}">${escapeHtml(alert.tag)}</span>
      </header>
    `;
    elements.alertList.append(article);
  });
}

function renderSavedSummary() {
  elements.savedSummary.innerHTML = "";
  const records = [
    ...state.accounts.filter(hasRequiredAccountFields).map((account) => ({
      title: `${account.institution} • ${account.name}`,
      body: `${account.type} account, balance ${formatMoney(account.balance)}, safe floor ${formatMoney(account.threshold)}${account.renewalDate ? `, renewal ${formatDate(account.renewalDate)}` : ""}.`,
    })),
    ...state.cards.filter(hasRequiredCardFields).map((card) => ({
      title: `${card.bank} • ${card.name}`,
      body: `Outstanding ${formatMoney(card.outstandingBalance)}, due ${formatDate(card.dueDate)}, ${card.autopay ? "auto-pay enabled" : "manual payment required"}.`,
    })),
  ];

  if (!records.length) {
    elements.savedSummary.append(createEmptyState("Saved accounts and cards will appear here."));
    return;
  }

  records.forEach((record) => {
    const article = document.createElement("article");
    article.className = "record-card";
    article.innerHTML = `
      <header>
        <div>
          <h3>${escapeHtml(record.title)}</h3>
          <p class="record-meta">${escapeHtml(record.body)}</p>
        </div>
      </header>
    `;
    elements.savedSummary.append(article);
  });
}

function collectAlerts() {
  const alerts = [];
  const today = startOfToday();
  const defaultReminderDays = numberOrZero(state.profile.reminderDays) || 7;

  state.accounts.filter(hasRequiredAccountFields).forEach((account) => {
    if (numberOrZero(account.balance) <= numberOrZero(account.threshold)) {
      alerts.push({
        id: `${account.id}-balance`,
        level: "danger",
        tag: "Low balance",
        title: `${account.name} is below the safe balance`,
        message: `${account.institution} balance is ${formatMoney(account.balance)} and the floor is ${formatMoney(account.threshold)}.`,
      });
    }

    if (account.renewalDate) {
      const days = diffInDays(account.renewalDate, today);
      if (days <= 30) {
        alerts.push({
          id: `${account.id}-renewal`,
          level: days <= defaultReminderDays ? "danger" : "warning",
          tag: "Renewal",
          title: `${account.name} renewal is approaching`,
          message: days < 0
            ? `Renewal date passed ${Math.abs(days)} day(s) ago.`
            : `Renew by ${formatDate(account.renewalDate)} (${days} day(s) left).`,
        });
      }
    }
  });

  state.cards.filter(hasRequiredCardFields).forEach((card) => {
    const reminderDays = numberOrZero(card.reminderDays) || defaultReminderDays;
    const days = diffInDays(card.dueDate, today);
    if (days <= reminderDays) {
      alerts.push({
        id: `${card.id}-payment`,
        level: days <= 3 ? "danger" : "warning",
        tag: card.autopay ? "Auto-pay check" : "Payment due",
        title: `${card.name} payment is approaching`,
        message: days < 0
          ? `Due date passed ${Math.abs(days)} day(s) ago.`
          : `${card.autopay ? "Verify auto-pay" : "Pay manually"} by ${formatDate(card.dueDate)} (${days} day(s) left).`,
      });
    }
  });

  return alerts.sort((a, b) => severityScore(b.level) - severityScore(a.level));
}

function scheduleNotifications() {
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  const alerts = collectAlerts();
  const activeIds = new Set(alerts.map((alert) => alert.id));
  const notified = new Set(
    JSON.parse(localStorage.getItem(NOTIFICATION_KEY) || "[]").filter((id) => activeIds.has(id)),
  );
  const nextNotified = new Set(notified);

  alerts.forEach((alert) => {
    if (nextNotified.has(alert.id)) return;
    new Notification(alert.title, { body: alert.message });
    nextNotified.add(alert.id);
  });

  localStorage.setItem(NOTIFICATION_KEY, JSON.stringify([...nextNotified]));
}

async function enableNotifications() {
  if (!("Notification" in window)) {
    alert("This browser does not support notifications.");
    return;
  }

  const permission = await Notification.requestPermission();
  if (permission === "granted") scheduleNotifications();
}

function createEmptyAccount() {
  return {
    id: crypto.randomUUID(),
    institution: "",
    name: "",
    type: "Checking",
    balance: 0,
    threshold: 0,
    renewalDate: "",
    accountNumberHint: "",
    notes: "",
  };
}

function createEmptyCard(defaultReminderDays) {
  return {
    id: crypto.randomUUID(),
    bank: "",
    name: "",
    lastFourDigits: "",
    outstandingBalance: 0,
    dueDate: "",
    autopay: false,
    reminderDays: defaultReminderDays || 7,
    notes: "",
  };
}

function hasRequiredAccountFields(account) {
  return Boolean(
    account &&
      String(account.institution || "").trim() &&
      String(account.name || "").trim() &&
      String(account.type || "").trim() &&
      account.balance !== "" &&
      account.threshold !== "",
  );
}

function hasRequiredCardFields(card) {
  return Boolean(
    card &&
      String(card.bank || "").trim() &&
      String(card.name || "").trim() &&
      card.outstandingBalance !== "" &&
      String(card.dueDate || "").trim(),
  );
}

function renderOptions(options, selected) {
  return options
    .map((option) => `<option value="${option}" ${option === selected ? "selected" : ""}>${option}</option>`)
    .join("");
}

function createEmptyState(message) {
  const article = document.createElement("article");
  article.className = "empty-state";
  article.innerHTML = `<p>${escapeHtml(message)}</p>`;
  return article;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function numberOrZero(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function valueOrEmpty(value) {
  return value === 0 ? "0" : value || "";
}

function diffInDays(dateString, anchor) {
  const target = new Date(`${dateString}T00:00:00`);
  return Math.ceil((target - anchor) / MS_PER_DAY);
}

function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: state.profile.currency || "USD",
    maximumFractionDigits: 2,
  }).format(numberOrZero(value));
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${dateString}T00:00:00`));
}

function severityScore(level) {
  if (level === "danger") return 2;
  if (level === "warning") return 1;
  return 0;
}

function daysFromNow(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
}
