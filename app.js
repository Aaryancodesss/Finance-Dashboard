const { useEffect, useRef, useState } = React;

const navItems = [
  { icon: "⌂", id: "overview", label: "Overview" },
  { icon: "◈", id: "wallets", label: "Wallets" },
  { icon: "◌", id: "analytics", label: "Analytics" },
  { icon: "◍", id: "goals", label: "Goals" },
  { icon: "◎", id: "settings", label: "Settings" },
];

function App() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [activeNav, setActiveNav] = useState("overview");

  const fetchDashboard = async () => {
    try {
      setError("");
      const response = await fetch("/api/dashboard");
      if (!response.ok) {
        throw new Error("Unable to load dashboard data.");
      }
      const payload = await response.json();
      setDashboard(payload);
    } catch (fetchError) {
      setError(fetchError.message || "Something went wrong while loading.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  useEffect(() => {
    const sections = navItems
      .map((item) => document.getElementById(item.id))
      .filter(Boolean);

    if (!sections.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntry = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (visibleEntry) {
          setActiveNav(visibleEntry.target.id);
        }
      },
      {
        rootMargin: "-20% 0px -55% 0px",
        threshold: [0.2, 0.45, 0.7],
      }
    );

    sections.forEach((section) => observer.observe(section));

    return () => {
      sections.forEach((section) => observer.unobserve(section));
      observer.disconnect();
    };
  }, [loading, dashboard]);

  const handleNavigate = (sectionId) => {
    const section = document.getElementById(sectionId);
    if (!section) return;
    setActiveNav(sectionId);
    section.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleExpenseCreate = async (formData) => {
    try {
      setSubmitting(true);
      setError("");
      const response = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || "Unable to create expense.");
      }

      const payload = await response.json();
      setDashboard(payload.dashboard);
    } catch (submitError) {
      setError(submitError.message || "Something went wrong while saving.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-shell">
      <div className="ambient-orb one" />
      <div className="ambient-orb two" />
      <CustomCursor />
      <div className="dashboard">
        <Sidebar activeNav={activeNav} onNavigate={handleNavigate} />
        <main className="main-panel">
          {error ? <div className="error-banner">{error}</div> : null}

          {loading || !dashboard ? (
            <LoadingState />
          ) : (
            <>
              <section className="top-grid">
                <div id="overview" className="nav-section">
                  <HeaderCard summary={dashboard.summary} />
                </div>
                <InsightsPanel insights={dashboard.insights} />
              </section>
              <section className="bottom-grid">
                <div className="left-stack">
                  <div id="wallets" className="nav-section">
                    <WalletsPanel summary={dashboard.summary} />
                  </div>
                  <ExpenseTracker
                    categories={dashboard.categories}
                    onSubmit={handleExpenseCreate}
                    submitting={submitting}
                  />
                  <TransactionsCard transactions={dashboard.transactions} />
                </div>
                <div className="right-stack">
                  <div id="analytics" className="nav-section">
                    <AnalyticsCard analytics={dashboard.analytics} />
                  </div>
                  <div id="goals" className="nav-section">
                    <SavingsGoalCard savingsGoal={dashboard.savingsGoal} />
                  </div>
                </div>
              </section>
              <section id="settings" className="nav-section">
                <SettingsPanel />
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function Sidebar({ activeNav, onNavigate }) {
  return (
    <aside className="sidebar glass-card">
      <div>
        <button className="brand-mark brand-button" type="button" onClick={() => onNavigate("overview")}>
          NX
        </button>
        <div className="nav-stack">
          {navItems.map((item) => (
            <button
              key={item.label}
              className={`nav-button ${item.id === activeNav ? "active" : ""}`}
              aria-label={item.label}
              title={item.label}
              type="button"
              onClick={() => onNavigate(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
            </button>
          ))}
        </div>
      </div>
      <button
        className={`nav-button ${activeNav === "settings" ? "active" : ""}`}
        aria-label="Profile"
        title="Settings"
        type="button"
        onClick={() => onNavigate("settings")}
      >
        <span className="nav-icon">◉</span>
      </button>
    </aside>
  );
}

function HeaderCard({ summary }) {
  return (
    <div className="glass-card header-card card-pad">
      <div className="eyebrow">Personal Finance OS</div>
      <h1 className="hero-title">Welcome back</h1>
      <div className="balance-label">Current balance</div>
      <div className="balance-value">{summary.currentBalance}</div>
      <div className="header-underline" />

      <div className="header-meta">
        <div className="meta-tile">
          <div className="meta-kicker">Net cashflow</div>
          <div className="meta-value">{summary.netCashflow}</div>
        </div>
        <div className="meta-tile">
          <div className="meta-kicker">Burn rate</div>
          <div className="meta-value">{summary.burnRate}</div>
        </div>
        <div className="meta-tile">
          <div className="meta-kicker">AI confidence</div>
          <div className="meta-value">{summary.aiConfidence}</div>
        </div>
      </div>
    </div>
  );
}

function InsightsPanel({ insights }) {
  return (
    <div className="glass-card card-pad">
      <div className="card-title-row">
        <div>
          <h2 className="card-title">AI Finance Insights</h2>
          <p className="card-subtitle">Real-time signals from your spending rhythm</p>
        </div>
        <div className="status-pill">Live AI</div>
      </div>

      <div className="insights-grid">
        {insights.map((insight, index) => (
          <div
            className={`insight-card ${insight.warning ? "warning" : ""}`}
            key={`${insight.tag}-${index}`}
            style={{ animationDelay: `${index * 0.14}s` }}
          >
            <div className="insight-head">
              <span className="insight-tag">{insight.tag}</span>
              <span className="insight-delta">{insight.delta}</span>
            </div>
            <div className="insight-message">{insight.message}</div>
            <div className="insight-foot">{insight.foot}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function WalletsPanel({ summary }) {
  const wallets = [
    { name: "Main Vault", balance: summary.currentBalance, tone: "cyan" },
    { name: "Spending Pod", balance: "₹84,320", tone: "blue" },
    { name: "Invest Reserve", balance: "₹1,95,000", tone: "violet" },
  ];

  return (
    <div className="glass-card card-pad">
      <div className="card-title-row">
        <div>
          <h2 className="card-title">Wallets</h2>
          <p className="card-subtitle">Snapshot of your connected liquidity zones</p>
        </div>
        <div className="status-pill">3 Active</div>
      </div>

      <div className="wallet-grid">
        {wallets.map((wallet, index) => (
          <div className={`wallet-card ${wallet.tone}`} key={wallet.name} style={{ animationDelay: `${index * 0.1}s` }}>
            <div className="wallet-name">{wallet.name}</div>
            <div className="wallet-balance">{wallet.balance}</div>
            <div className="wallet-meta">Live sync enabled</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ExpenseTracker({ categories, onSubmit, submitting }) {
  const buttonRef = useRef(null);
  const [formData, setFormData] = useState({
    amount: "",
    category: "",
    title: "",
  });

  const handleMagnet = (event) => {
    const button = buttonRef.current;
    if (!button) return;
    const rect = button.getBoundingClientRect();
    const offsetX = event.clientX - (rect.left + rect.width / 2);
    const offsetY = event.clientY - (rect.top + rect.height / 2);
    button.style.transform = `translate(${offsetX * 0.08}px, ${offsetY * 0.08}px)`;
  };

  const resetMagnet = () => {
    const button = buttonRef.current;
    if (!button) return;
    button.style.transform = "";
  };

  const handleChange = (event) => {
    const { id, value } = event.target;
    setFormData((current) => ({ ...current, [id]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onSubmit({
      amount: Number(formData.amount),
      category: formData.category,
      title: formData.title.trim(),
    });
    setFormData({ amount: "", category: "", title: "" });
  };

  return (
    <div className="glass-card card-pad">
      <div className="card-title-row">
        <div>
          <h2 className="card-title">Expense Tracker</h2>
          <p className="card-subtitle">Capture a new spend in one fluid motion</p>
        </div>
      </div>

      <form className="tracker-form" onSubmit={handleSubmit}>
        <div className="floating-field">
          <input id="amount" placeholder="Amount" value={formData.amount} onChange={handleChange} required />
          <label htmlFor="amount">Amount</label>
        </div>

        <div className="floating-field">
          <select id="category" value={formData.category} onChange={handleChange} required>
            <option value="" disabled hidden />
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <label htmlFor="category">Category</label>
        </div>

        <div className="floating-field">
          <input id="title" placeholder="Title" value={formData.title} onChange={handleChange} required />
          <label htmlFor="title">Title</label>
        </div>

        <button
          ref={buttonRef}
          className="tracker-button"
          type="submit"
          onMouseMove={handleMagnet}
          onMouseLeave={resetMagnet}
          disabled={submitting}
        >
          {submitting ? "Syncing..." : "Add Expense"}
        </button>
      </form>
    </div>
  );
}

function TransactionsCard({ transactions }) {
  return (
    <div className="glass-card card-pad">
      <div className="card-title-row">
        <div>
          <h2 className="card-title">Transactions</h2>
          <p className="card-subtitle">Recent activity across your connected accounts</p>
        </div>
        <div className="status-pill">Synced</div>
      </div>

      <div className="transactions-list">
        {transactions.map((transaction, index) => (
          <div
            className="transaction-item"
            key={transaction.id}
            style={{ animationDelay: `${0.08 * index}s` }}
          >
            <div className="transaction-icon">{transaction.icon}</div>
            <div>
              <div className="transaction-title">{transaction.title}</div>
              <div className="transaction-meta">{transaction.meta}</div>
            </div>
            <div className={`transaction-amount ${transaction.type}`}>{transaction.amount}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AnalyticsCard({ analytics }) {
  return (
    <div className="glass-card card-pad analytics-card">
      <div className="card-title-row">
        <div>
          <h2 className="card-title">Analytics</h2>
          <p className="card-subtitle">Live category distribution and weekly intensity</p>
        </div>
        <div className="status-pill">Predictive</div>
      </div>

      <div className="chart-area">
        <div>
          <div className="bar-chart">
            {analytics.weeklyBars.map((bar) => (
              <div className="bar" key={bar.label} style={{ height: `${bar.value}%` }}>
                <div className="bar-fill" />
              </div>
            ))}
          </div>
          <div className="bar-labels">
            {analytics.weeklyBars.map((bar) => (
              <span key={bar.label}>{bar.label}</span>
            ))}
          </div>
        </div>

        <div>
          <div
            className="pie-shell"
            style={{
              background: `radial-gradient(circle at center, rgba(5, 10, 20, 0.95) 42%, transparent 43%), conic-gradient(from 210deg, ${analytics.pieSegments
                .map((segment, index) => {
                  const start = analytics.pieSegments
                    .slice(0, index)
                    .reduce((sum, current) => sum + current.value, 0);
                  const end = start + segment.value;
                  return `${segment.color} ${start}% ${end}%`;
                })
                .join(", ")}, rgba(255, 255, 255, 0.08) 0 100%)`,
            }}
          />
          <div className="legend">
            {analytics.pieSegments.map((segment) => (
              <div className="legend-row" key={segment.label}>
                <span className="legend-chip">
                  <span className="legend-dot" style={{ background: segment.color }} />
                  {segment.label}
                </span>
                <span>{segment.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SavingsGoalCard({ savingsGoal }) {
  return (
    <div className="glass-card card-pad">
      <div className="card-title-row">
        <div>
          <h2 className="card-title">Savings Goal</h2>
          <p className="card-subtitle">Autonomous tracking for your next milestone</p>
        </div>
      </div>

      <div className="savings-layout">
        <div className="progress-ring" style={{ "--progress": savingsGoal.progress }}>
          <div className="progress-value">{savingsGoal.progress}%</div>
        </div>

        <div className="savings-text">
          <strong>You're {savingsGoal.progress}% towards your goal</strong>
          <p>{savingsGoal.message}</p>
          <div className="goal-stats">
            <div className="goal-chip">Saved: {savingsGoal.saved}</div>
            <div className="goal-chip">Target: {savingsGoal.target}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SettingsPanel() {
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [aiCopilot, setAiCopilot] = useState(true);
  const [focusMode, setFocusMode] = useState(false);

  return (
    <div className="glass-card card-pad settings-card">
      <div className="card-title-row">
        <div>
          <h2 className="card-title">Settings</h2>
          <p className="card-subtitle">Tune the dashboard behavior and intelligence layer</p>
        </div>
        <div className="status-pill">Local Profile</div>
      </div>

      <div className="settings-grid">
        <SettingToggle
          title="Adaptive Alerts"
          description="Receive proactive spending and savings warnings."
          checked={alertsEnabled}
          onChange={() => setAlertsEnabled((value) => !value)}
        />
        <SettingToggle
          title="AI Copilot"
          description="Keep predictive summaries and guidance visible."
          checked={aiCopilot}
          onChange={() => setAiCopilot((value) => !value)}
        />
        <SettingToggle
          title="Focus Mode"
          description="Reduce visual noise for a more minimal cockpit."
          checked={focusMode}
          onChange={() => setFocusMode((value) => !value)}
        />
      </div>
    </div>
  );
}

function SettingToggle({ title, description, checked, onChange }) {
  return (
    <button className="setting-row" type="button" onClick={onChange}>
      <div>
        <div className="setting-title">{title}</div>
        <div className="setting-description">{description}</div>
      </div>
      <span className={`setting-switch ${checked ? "checked" : ""}`}>
        <span className="setting-knob" />
      </span>
    </button>
  );
}

function LoadingState() {
  return (
    <div className="loading-layout">
      <div className="glass-card card-pad loading-card">
        <div className="loading-line short" />
        <div className="loading-line long" />
        <div className="loading-line medium" />
      </div>
      <div className="glass-card card-pad loading-card">
        <div className="loading-column">
          <div className="loading-tile" />
          <div className="loading-tile" />
          <div className="loading-tile" />
        </div>
      </div>
    </div>
  );
}

function CustomCursor() {
  const [hovering, setHovering] = useState(false);
  const glowRef = useRef(null);
  const trailRef = useRef(null);
  const pointerRef = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const trailRefState = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

  useEffect(() => {
    let animationFrame = null;

    const handleMove = (event) => {
      pointerRef.current = { x: event.clientX, y: event.clientY };
      if (glowRef.current) {
        glowRef.current.style.left = `${event.clientX}px`;
        glowRef.current.style.top = `${event.clientY}px`;
      }
    };

    const handleEnter = () => setHovering(true);
    const handleLeave = () => setHovering(false);

    const interactiveNodes = document.querySelectorAll(
      "button, input, select, .insight-card, .transaction-item"
    );

    interactiveNodes.forEach((node) => {
      node.addEventListener("mouseenter", handleEnter);
      node.addEventListener("mouseleave", handleLeave);
    });

    const animateTrail = () => {
      trailRefState.current = {
        x: trailRefState.current.x + (pointerRef.current.x - trailRefState.current.x) * 0.16,
        y: trailRefState.current.y + (pointerRef.current.y - trailRefState.current.y) * 0.16,
      };
      if (trailRef.current) {
        trailRef.current.style.left = `${trailRefState.current.x}px`;
        trailRef.current.style.top = `${trailRefState.current.y}px`;
      }
      animationFrame = window.requestAnimationFrame(animateTrail);
    };

    window.addEventListener("mousemove", handleMove);
    animationFrame = window.requestAnimationFrame(animateTrail);

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.cancelAnimationFrame(animationFrame);
      interactiveNodes.forEach((node) => {
        node.removeEventListener("mouseenter", handleEnter);
        node.removeEventListener("mouseleave", handleLeave);
      });
    };
  }, []);

  return (
    <div className={hovering ? "cursor-hover" : ""}>
      <div ref={glowRef} className="cursor-glow" />
      <div ref={trailRef} className="cursor-trail" />
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
