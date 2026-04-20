const http = require("http");
const fs = require("fs");
const path = require("path");

const HOST = "0.0.0.0";
const PORT = 4173;
const ROOT = __dirname;

const categories = ["Food", "Transport", "Shopping", "Software", "Housing", "Investing"];
const categoryIcons = {
  Food: "✦",
  Transport: "◔",
  Shopping: "⬢",
  Software: "✧",
  Housing: "◈",
  Investing: "◎",
  Income: "◉",
};

const state = {
  openingBalance: 367819,
  savingsGoal: {
    target: 300000,
    saved: 195000,
  },
  transactions: [
    entry("txn-001", "Tesla Supercharger", "Transport", -2450, "2026-04-20T09:40:00+05:30"),
    entry("txn-002", "Salary Credit", "Income", 120000, "2026-04-20T08:15:00+05:30"),
    entry("txn-003", "Whole Foods", "Food", -4180, "2026-04-19T18:20:00+05:30"),
    entry("txn-004", "Notion AI Pro", "Software", -1249, "2026-04-19T11:05:00+05:30"),
    entry("txn-005", "Apartment Rent", "Housing", -26000, "2026-04-03T09:10:00+05:30"),
    entry("txn-006", "Index Fund SIP", "Investing", -18000, "2026-04-07T08:40:00+05:30"),
    entry("txn-007", "Weekend Dining", "Food", -5240, "2026-04-13T21:00:00+05:30"),
    entry("txn-008", "Metro Recharge", "Transport", -950, "2026-04-15T09:30:00+05:30"),
    entry("txn-009", "Freelance Payout", "Income", 28500, "2026-04-11T14:30:00+05:30"),
    entry("txn-010", "Protein Order", "Shopping", -3499, "2026-04-16T12:15:00+05:30"),
  ],
};

function entry(id, title, category, amount, timestamp) {
  return { id, title, category, amount, timestamp };
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1e6) {
        reject(new Error("Payload too large"));
        request.destroy();
      }
    });
    request.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(new Error("Invalid JSON body"));
      }
    });
    request.on("error", reject);
  });
}

function formatCurrency(value, options = {}) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
    ...options,
  }).format(value);
}

function formatSignedCurrency(value) {
  const prefix = value >= 0 ? "+" : "-";
  return `${prefix}${formatCurrency(Math.abs(value))}`;
}

function formatRelativeMeta(transaction) {
  const date = new Date(transaction.timestamp);
  const now = new Date("2026-04-20T12:00:00+05:30");
  const isToday = date.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();
  const time = date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });

  if (isToday) return `${transaction.category} • Today, ${time}`;
  if (isYesterday) return `${transaction.category} • Yesterday`;
  return `${transaction.category} • ${date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
}

function getCurrentMonthTransactions() {
  return state.transactions.filter((transaction) => transaction.timestamp.startsWith("2026-04"));
}

function getIncome(transactions) {
  return transactions.filter((transaction) => transaction.amount > 0).reduce((sum, item) => sum + item.amount, 0);
}

function getExpenses(transactions) {
  return Math.abs(
    transactions.filter((transaction) => transaction.amount < 0).reduce((sum, item) => sum + item.amount, 0)
  );
}

function computeInsights(transactions) {
  const currentMonthTransactions = getCurrentMonthTransactions();
  const expenses = getExpenses(currentMonthTransactions);
  const income = getIncome(currentMonthTransactions);

  const currentWeekFood = 9420;
  const previousWeekFood = 7240;
  const foodDelta = Math.round(((currentWeekFood - previousWeekFood) / previousWeekFood) * 100);

  const savingsRate = income > 0 ? Math.round(((income - expenses) / income) * 100) : 0;
  const targetSavingsRate = 25;
  const daysElapsed = 20;
  const estimate = Math.round((expenses / daysElapsed) * 30);
  const savingsGap = savingsRate - targetSavingsRate;

  return [
    {
      tag: "Spending Alert",
      delta: `+${foodDelta}%`,
      message: `You spent ${foodDelta}% more on food this week`,
      foot: "Dining and delivery spikes are leading the change.",
      warning: true,
    },
    {
      tag: "Savings Signal",
      delta: `${savingsGap >= 0 ? "+" : ""}${savingsGap}%`,
      message:
        savingsRate < targetSavingsRate
          ? "Your savings rate is below target"
          : "Your savings rate is above target",
      foot:
        savingsRate < targetSavingsRate
          ? `Current savings rate is ${savingsRate}%. Target pace is ${targetSavingsRate}%.`
          : `Current savings rate is ${savingsRate}%. You're pacing ${savingsGap}% above target.`,
      warning: savingsRate < targetSavingsRate,
    },
    {
      tag: "Forecast",
      delta: formatCurrency(estimate),
      message: `Estimated monthly spending: ${formatCurrency(estimate)}`,
      foot: "Model confidence has improved with your recent patterns.",
      warning: false,
    },
  ];
}

function computeAnalytics(transactions) {
  const currentMonthTransactions = getCurrentMonthTransactions().filter((transaction) => transaction.amount < 0);
  const weeklyBuckets = [
    { label: "Mon", total: 2450 },
    { label: "Tue", total: 1180 },
    { label: "Wed", total: 3499 },
    { label: "Thu", total: 5240 },
    { label: "Fri", total: 2950 },
    { label: "Sat", total: 4180 },
  ];
  const maxWeekly = Math.max(...weeklyBuckets.map((item) => item.total), 1);

  const categoryTotals = {};
  currentMonthTransactions.forEach((transaction) => {
    categoryTotals[transaction.category] = (categoryTotals[transaction.category] || 0) + Math.abs(transaction.amount);
  });

  const palette = ["var(--cyan)", "var(--blue)", "var(--violet)"];
  const totalSpend = Object.values(categoryTotals).reduce((sum, value) => sum + value, 0) || 1;
  const pieSegments = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([label, value], index) => ({
      label,
      value: Math.round((value / totalSpend) * 100),
      color: palette[index],
    }));

  return {
    weeklyBars: weeklyBuckets.map((item) => ({
      label: item.label,
      value: Math.round((item.total / maxWeekly) * 100),
    })),
    pieSegments,
  };
}

function computeDashboard() {
  const currentMonthTransactions = getCurrentMonthTransactions();
  const currentBalance = state.openingBalance + state.transactions.reduce((sum, item) => sum + item.amount, 0);
  const income = getIncome(currentMonthTransactions);
  const expenses = getExpenses(currentMonthTransactions);
  const netCashflow = income - expenses;
  const burnRate = Math.round(expenses / 20);
  const savingsProgress = Math.round((state.savingsGoal.saved / state.savingsGoal.target) * 100);

  return {
    summary: {
      currentBalance: formatCurrency(currentBalance),
      netCashflow: formatSignedCurrency(netCashflow),
      burnRate: `${formatCurrency(burnRate)} / day`,
      aiConfidence: "94.2%",
    },
    insights: computeInsights(state.transactions),
    transactions: [...state.transactions]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 6)
      .map((transaction) => ({
        id: transaction.id,
        icon: categoryIcons[transaction.category] || "◌",
        title: transaction.title,
        meta: formatRelativeMeta(transaction),
        amount: formatSignedCurrency(transaction.amount),
        type: transaction.amount >= 0 ? "positive" : "negative",
      })),
    analytics: computeAnalytics(state.transactions),
    savingsGoal: {
      progress: savingsProgress,
      saved: formatCurrency(state.savingsGoal.saved),
      target: formatCurrency(state.savingsGoal.target),
      message:
        "Momentum is strong. If you maintain this pace, your vacation fund will be fully funded 18 days ahead of schedule.",
    },
    categories,
  };
}

function serveStatic(response, requestPath) {
  const safePath = requestPath === "/" ? "/index.html" : requestPath;
  const relativePath = path.normalize(safePath).replace(/^(\.\.[/\\])+/, "").replace(/^[/\\]+/, "");
  const filePath = path.join(ROOT, relativePath);
  if (!filePath.startsWith(ROOT)) {
    sendJson(response, 403, { error: "Forbidden" });
    return;
  }

  fs.readFile(filePath, (error, file) => {
    if (error) {
      if (error.code === "ENOENT") {
        response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        response.end("Not found");
        return;
      }
      response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Internal server error");
      return;
    }

    const ext = path.extname(filePath);
    const contentTypes = {
      ".html": "text/html; charset=utf-8",
      ".js": "application/javascript; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".json": "application/json; charset=utf-8",
    };

    response.writeHead(200, { "Content-Type": contentTypes[ext] || "application/octet-stream" });
    response.end(file);
  });
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  if (request.method === "GET" && url.pathname === "/api/dashboard") {
    sendJson(response, 200, computeDashboard());
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/transactions") {
    try {
      const body = await readBody(request);
      if (!body.title || !body.category || !Number.isFinite(body.amount) || body.amount <= 0) {
        sendJson(response, 400, { error: "Title, category, and a positive amount are required." });
        return;
      }

      const transaction = {
        id: `txn-${Date.now()}`,
        title: body.title,
        category: body.category,
        amount: -Math.round(body.amount),
        timestamp: new Date().toISOString(),
      };

      state.transactions.unshift(transaction);
      sendJson(response, 201, {
        ok: true,
        dashboard: computeDashboard(),
      });
    } catch (error) {
      sendJson(response, 400, { error: error.message });
    }
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/health") {
    sendJson(response, 200, { ok: true });
    return;
  }

  serveStatic(response, url.pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`Neon dashboard server running at http://localhost:${PORT}`);
});
