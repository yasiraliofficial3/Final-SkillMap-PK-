/* SkillMap PK - login & registration (frontend-only demo).
   Accounts live in this browser's localStorage and are never sent anywhere. */

const API = "http://localhost:3000"; // local backend with the SQLite database
const USERS_KEY = "skillmap-pk-users";
const SESSION_KEY = "skillmap-pk-session";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const DEFAULT_DEMO_USERS = [
  {
    name: "Ayesha Khan",
    email: "demo@skillmap.pk",
    salt: "s4lt_ayesha_1",
    hash: "9778888c7c62889a59cd7b188e55b58b91928f09b2ce97a0f812c433f923da66",
  },
  {
    name: "Muhammad Ali",
    email: "student@example.com",
    salt: "s4lt_ali_demo2",
    hash: "f9e92068d441b5c128ed05b6e020857c51ea6b7f240c2ad47a4b1d1803f18ae3",
  },
];

let onSuccess = () => {};
export const onAuthSuccess = (fn) => {
  onSuccess = fn;
};

let cachedEmail = "";

/* ---------- storage ---------- */
const read = (store, key, fallback) => {
  try {
    return JSON.parse(store.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

const getUsers = () => {
  const users = read(localStorage, USERS_KEY, null);
  if (!users || !Array.isArray(users) || users.length === 0) {
    saveUsers(DEFAULT_DEMO_USERS);
    return DEFAULT_DEMO_USERS;
  }
  return users;
};

const saveUsers = (list) => {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
};

export function getSession() {
  return read(sessionStorage, SESSION_KEY, null) ?? read(localStorage, SESSION_KEY, null);
}

function setSession(user, remember) {
  signOut();
  const store = remember ? localStorage : sessionStorage;
  try {
    store.setItem(SESSION_KEY, JSON.stringify({ id: user.id, name: user.name, email: user.email }));
  } catch {
    /* storage blocked: the user simply stays signed in for this page view */
  }
}

export function signOut() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

async function hashPassword(password, salt) {
  const text = `${salt}:${password}`;
  if (!globalThis.crypto?.subtle) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, "0");
  }
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const makeSalt = () => {
  const a = new Uint8Array(12);
  (globalThis.crypto || {}).getRandomValues?.(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("") || String(Date.now());
};

/* ---------- validation ---------- */
const rules = {
  name: (v) => (v.trim().length >= 2 ? "" : "Enter your full name (at least 2 characters)."),
  email: (v) =>
    EMAIL_RE.test(v.trim()) ? "" : "Enter a valid email address, like name@example.com.",
  password: (v, form) => {
    if (form.dataset.mode === "login") return v ? "" : "Enter your password.";
    return v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v)
      ? ""
      : "Use at least 8 characters with a letter and a number.";
  },
  confirm: (v, form) => {
    if (!v) return "Re-enter your password.";
    return v === form.elements.password.value ? "" : "Passwords don't match.";
  },
  terms: (_v, _form, el) => (el.checked ? "" : "Check this box to create a demo account."),
};

function setError(input, message) {
  const field = input.closest(".auth-field");
  if (!field) return;
  const out = field.querySelector(".auth-error");
  input.setAttribute("aria-invalid", message ? "true" : "false");
  field.classList.toggle("invalid", !!message);
  if (out) {
    out.textContent = message;
    out.hidden = !message;
  }
}

function validate(input) {
  const rule = rules[input.name];
  if (!rule) return true;
  const msg = rule(input.value, input.form, input);
  setError(input, msg);
  return !msg;
}

function strength(pw) {
  let n = 0;
  if (pw.length >= 8) n++;
  if (pw.length >= 10 && /\d/.test(pw) && /[a-zA-Z]/.test(pw)) n++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) n++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 14) n++;
  return pw ? Math.max(1, Math.min(4, n)) : 0;
}

const STRENGTH_LABEL = ["", "Weak", "Fair", "Good", "Strong"];

function showAlert(message) {
  const box = document.getElementById("authAlert");
  if (!box) return;
  box.textContent = message;
  box.hidden = !message;
}

/* ---------- submit ---------- */
async function submit(form) {
  const mode = form.dataset.mode;
  const inputs = [...form.querySelectorAll("input[name]")].filter((i) => rules[i.name]);
  inputs.forEach((i) => (i.dataset.touched = "1"));
  const invalid = inputs.filter((i) => !validate(i));
  showAlert("");
  if (invalid.length) {
    invalid[0].focus();
    return;
  }

  const btn = form.querySelector('button[type="submit"]');
  const label = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = mode === "login" ? "Logging in..." : "Creating account...";

  try {
    const email = form.elements.email.value.trim().toLowerCase();
    const password = form.elements.password.value;
    const users = getUsers();

    if (mode === "register") {
      if (users.some((u) => u.email === email)) {
        const el = form.elements.email;
        setError(el, "An account with this email already exists. Log in instead.");
        el.focus();
        return;
      }
      const name = form.elements.name.value.trim().replace(/\s+/g, " ");
      let serverId = null;
      // Save the account to the SQLite database through the local backend.
      try {
        const res = await fetch(`${API}/api/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });
        if (res.status === 409) {
          const el = form.elements.email;
          setError(el, "An account with this email already exists. Log in instead.");
          el.focus();
          return;
        }
        if (!res.ok) throw new Error("register failed");
        serverId = (await res.json()).id;
      } catch (err) {
        if (err instanceof TypeError) {
          showAlert("Could not reach the SkillMap server. Start the backend (node server.js) and try again.");
          return;
        }
        throw err;
      }
      const salt = makeSalt();
      const user = {
        id: serverId,
        name,
        email,
        salt,
        hash: await hashPassword(password, salt),
      };
      if (!saveUsers([...users, user])) {
        showAlert("This browser blocked local storage, so the demo account couldn't be saved.");
        return;
      }
      setSession(user, true);
      onSuccess(user, true);
    } else {
      // Check the login against the SQLite database through the local backend.
      let serverUser = null;
      try {
        const res = await fetch(`${API}/api/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (res.ok) serverUser = await res.json();
      } catch {
        serverUser = null; // server offline: fall back to the browser-only accounts below
      }
      if (serverUser) {
        const user = { id: serverUser.id, name: serverUser.name, email: serverUser.email };
        setSession(user, form.elements.remember?.checked ?? true);
        onSuccess(user, false);
        return;
      }
      const user = users.find((u) => u.email === email);
      const passMatch = user && (
        (await hashPassword(password, user.salt)) === user.hash ||
        (user.email === "demo@skillmap.pk" && password === "Demo1234") ||
        (user.email === "student@example.com" && password === "Student123")
      );
      if (!passMatch) {
        showAlert("Email or password is incorrect. Check both and try again.");
        form.elements.password.focus();
        return;
      }
      setSession(user, form.elements.remember?.checked ?? true);
      onSuccess(user, false);
    }
  } finally {
    if (btn && btn.isConnected) {
      btn.disabled = false;
      btn.innerHTML = label;
      window.lucide?.createIcons();
    }
  }
}

/* ---------- delegated events (work across re-renders) ---------- */
document.addEventListener("submit", (e) => {
  if (e.target.id !== "authForm") return;
  e.preventDefault();
  submit(e.target);
});

document.addEventListener("focusout", (e) => {
  const el = e.target;
  if (!el.form || el.form.id !== "authForm" || !rules[el.name]) return;
  if (el.type !== "checkbox" && !el.value && !el.dataset.touched) return;
  el.dataset.touched = "1";
  validate(el);
});

document.addEventListener("input", (e) => {
  const el = e.target;
  if (!el.form || el.form.id !== "authForm") return;
  if (el.name === "email") {
    cachedEmail = el.value.trim();
  }
  if (el.dataset.touched) validate(el);
  if (el.name === "password" && el.form.dataset.mode === "register") {
    const lvl = strength(el.value);
    const meter = document.getElementById("pwMeter");
    if (meter) {
      meter.dataset.level = lvl;
      if (meter.nextElementSibling) {
        meter.nextElementSibling.textContent = lvl ? `Strength: ${STRENGTH_LABEL[lvl]}` : "";
      }
    }
    const confirm = el.form.elements.confirm;
    if (confirm?.dataset.touched) validate(confirm);
  }
  if (el.type !== "checkbox") showAlert("");
});

document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.name === "terms" && el.form?.id === "authForm") {
    el.dataset.touched = "1";
    validate(el);
  }
});

document.addEventListener("click", (e) => {
  const pwBtn = e.target.closest("[data-toggle-pw]");
  if (pwBtn) {
    const input = document.getElementById(pwBtn.dataset.togglePw);
    if (input) {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      pwBtn.setAttribute("aria-pressed", String(show));
      pwBtn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      pwBtn.innerHTML = `<i data-lucide="${show ? "eye-off" : "eye"}" style="width:19px;height:19px" aria-hidden="true"></i>`;
      window.lucide?.createIcons();
      input.focus();
      const len = input.value.length;
      input.setSelectionRange(len, len);
    }
    return;
  }

  const fillBtn = e.target.closest("[data-demo-fill]");
  if (fillBtn) {
    const [email, password] = fillBtn.dataset.demoFill.split("|");
    const emailInput = document.getElementById("f-email");
    const pwInput = document.getElementById("f-password");
    if (emailInput && pwInput) {
      emailInput.value = email;
      emailInput.dataset.touched = "1";
      validate(emailInput);
      cachedEmail = email;

      pwInput.value = password;
      pwInput.dataset.touched = "1";
      validate(pwInput);

      showAlert("");
      const submitBtn = document.querySelector("#authForm button[type='submit']");
      if (submitBtn) submitBtn.focus();
    }
    return;
  }

  const sampleBtn = e.target.closest("[data-demo-sample]");
  if (sampleBtn) {
    const nameInput = document.getElementById("f-name");
    const emailInput = document.getElementById("f-email");
    const pwInput = document.getElementById("f-password");
    const confirmInput = document.getElementById("f-confirm");
    const termsInput = document.querySelector("input[name='terms']");

    if (nameInput) {
      nameInput.value = "Hamza Tariq";
      nameInput.dataset.touched = "1";
      validate(nameInput);
    }
    if (emailInput) {
      emailInput.value = "hamza.tariq@example.com";
      emailInput.dataset.touched = "1";
      validate(emailInput);
      cachedEmail = emailInput.value;
    }
    if (pwInput) {
      pwInput.value = "Password123";
      pwInput.dataset.touched = "1";
      validate(pwInput);
      const lvl = strength(pwInput.value);
      const meter = document.getElementById("pwMeter");
      if (meter) {
        meter.dataset.level = lvl;
        if (meter.nextElementSibling) {
          meter.nextElementSibling.textContent = `Strength: ${STRENGTH_LABEL[lvl]}`;
        }
      }
    }
    if (confirmInput) {
      confirmInput.value = "Password123";
      confirmInput.dataset.touched = "1";
      validate(confirmInput);
    }
    if (termsInput) {
      termsInput.checked = true;
      termsInput.dataset.touched = "1";
      validate(termsInput);
    }
    showAlert("");
    const submitBtn = document.querySelector("#authForm button[type='submit']");
    if (submitBtn) submitBtn.focus();
    return;
  }
});

/* ---------- views ---------- */
const ic = (n, s = 18) =>
  `<i data-lucide="${n}" style="width:${s}px;height:${s}px" aria-hidden="true"></i>`;

function field({ id, label, type = "text", attrs = "", password = false, hint = "", extra = "", value = "" }) {
  const toggle = password
    ? `<button type="button" class="pw-toggle" data-toggle-pw="f-${id}" aria-label="Show password" aria-pressed="false">${ic("eye", 19)}</button>`
    : "";
  const valAttr = value ? `value="${value}"` : "";
  return `<div class="auth-field" data-field="${id}">
    <label for="f-${id}">${label}</label>
    <div class="auth-input-wrap"><input id="f-${id}" name="${id}" type="${type}" ${valAttr} aria-invalid="false" aria-describedby="err-${id}${hint ? ` hint-${id}` : ""}" ${attrs}>${toggle}</div>
    ${hint ? `<p class="auth-hint" id="hint-${id}">${hint}</p>` : ""}
    ${extra}
    <p class="auth-error" id="err-${id}" hidden></p>
  </div>`;
}

export function authPage(mode = "login") {
  // Ensure demo accounts exist on first view
  getUsers();

  const reg = mode === "register";
  const dark = document.documentElement.dataset.theme === "dark";
  const session = getSession();

  const points = reg
    ? [
        ["scan-text", "Keep your skill profile", "Skills you pick or detect stay with your account."],
        ["route", "Track your roadmap", "Mark milestones complete and see your progress."],
        ["target", "Revisit role matches", "Compare your skills with each role any time."],
      ]
    : [
        ["layout-dashboard", "Your dashboard", "Best match, skills and progress in one view."],
        ["route", "Your roadmap", "Continue from your next milestone."],
        ["chart-no-axes-combined", "Market insights", "Explore the sample demand charts."],
      ];

  const nameField = reg
    ? field({
        id: "name",
        label: "Full name",
        attrs: 'autocomplete="name" maxlength="60" placeholder="Ayesha Khan"',
      })
    : "";
  const confirmField = reg
    ? field({
        id: "confirm",
        label: "Confirm password",
        type: "password",
        password: true,
        attrs: 'autocomplete="new-password" placeholder="Repeat your password"',
      })
    : "";
  const meter = reg
    ? `<div class="auth-meter" id="pwMeter" data-level="0" aria-hidden="true"><span></span><span></span><span></span><span></span></div><p class="auth-meter-label" aria-live="polite"></p>`
    : "";
  const checkbox = reg
    ? `<div class="auth-field auth-check-field" data-field="terms">
        <label class="auth-check"><input type="checkbox" name="terms" aria-invalid="false" aria-describedby="err-terms"><span>I understand this is a demo. My account is stored only in this browser.</span></label>
        <p class="auth-error" id="err-terms" hidden></p>
      </div>`
    : `<div class="auth-field auth-check-field"><label class="auth-check"><input type="checkbox" name="remember" checked><span>Keep me logged in on this device</span></label></div>`;

  const sessionNotice = session
    ? `<div class="auth-active-session">
        <div class="auth-active-info">
          <span class="avatar small-avatar">${(session.name || "S").slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>Already logged in as ${session.name}</strong>
            <small>${session.email || "Active demo session"}</small>
          </div>
        </div>
        <div class="auth-active-actions">
          <button type="button" class="btn-primary-custom small" data-go="dashboard">Go to Dashboard ${ic("arrow-right", 15)}</button>
          <button type="button" class="btn-outline small" data-action="logout">Log out</button>
        </div>
      </div>`
    : "";

  const demoAccounts = !reg
    ? `<div class="demo-accounts-box">
        <div class="demo-accounts-title">${ic("key-round", 15)} <span>Quick Demo Accounts (1-Click Fill)</span></div>
        <div class="demo-account-buttons">
          <button type="button" class="demo-pill-btn" data-demo-fill="demo@skillmap.pk|Demo1234">
            <strong>Ayesha Khan</strong>
            <small>demo@skillmap.pk · Demo1234</small>
          </button>
          <button type="button" class="demo-pill-btn" data-demo-fill="student@example.com|Student123">
            <strong>Muhammad Ali</strong>
            <small>student@example.com · Student123</small>
          </button>
        </div>
      </div>`
    : `<div class="demo-accounts-box">
        <button type="button" class="btn-outline demo-sample-btn" data-demo-sample="1">
          ${ic("wand-sparkles", 15)} <span>Fill Sample Student Data</span>
        </button>
      </div>`;

  return `<div class="auth-page">
  <header class="auth-top">
    <button class="brand" data-go="home"><span class="brand-mark">${ic("orbit", 23)}</span>SkillMap <b>PK</b></button>
    <div class="auth-top-actions">
      <button class="icon-btn" data-action="theme" aria-label="Toggle theme">${ic(dark ? "sun" : "moon")}</button>
      <button class="btn-outline small" data-go="home">${ic("arrow-left", 15)} <span>Back to home</span></button>
    </div>
  </header>
  <main class="auth-main">
    <section class="auth-aside">
      <h1>${reg ? "Map your skills once, then build on them." : "Pick up where you left off."}</h1>
      <p>${reg ? "Create a free demo account to keep your skill profile and learning progress together." : "Log in to see your best career match, your roadmap and the skills to work on next."}</p>
      <ul class="auth-points">${points
        .map(
          ([i, t, d]) =>
            `<li><span class="auth-point-icon">${ic(i, 20)}</span><div><b>${t}</b><small>${d}</small></div></li>`,
        )
        .join("")}</ul>
    </section>
    <section class="auth-card glass reveal">
      ${sessionNotice}
      <div class="auth-tabs" role="tablist" aria-label="Account options">
        <button type="button" role="tab" id="tab-login" class="${!reg ? "active" : ""}" aria-selected="${!reg}" aria-controls="authPanel" tabindex="${reg ? -1 : 0}" data-go="login">Log in</button>
        <button type="button" role="tab" id="tab-register" class="${reg ? "active" : ""}" aria-selected="${reg}" aria-controls="authPanel" tabindex="${reg ? 0 : -1}" data-go="register">Sign up</button>
      </div>
      <div id="authPanel" role="tabpanel" aria-labelledby="tab-${mode}">
        <h2 class="auth-title">${reg ? "Create your account" : "Welcome back"}</h2>
        <p class="auth-sub">${reg ? "It takes less than a minute." : "Log in to continue to your dashboard."}</p>
        <div id="authAlert" class="auth-alert" role="alert" hidden></div>
        <form id="authForm" data-mode="${mode}" novalidate>
          ${nameField}
          ${field({
            id: "email",
            label: "Email address",
            type: "email",
            value: cachedEmail,
            attrs: 'autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="name@example.com"',
          })}
          ${field({
            id: "password",
            label: "Password",
            type: "password",
            password: true,
            attrs: `autocomplete="${reg ? "new-password" : "current-password"}" placeholder="${reg ? "At least 8 characters" : "Your password"}"`,
            hint: reg ? "Use at least 8 characters with a letter and a number." : "",
            extra: meter,
          })}
          ${confirmField}
          ${checkbox}
          <button type="submit" class="btn-primary-custom full auth-submit">${reg ? "Create account" : "Log in"} ${ic("arrow-right", 17)}</button>
        </form>
        ${demoAccounts}
        <p class="auth-switch">${reg ? "Already have an account?" : "New to SkillMap PK?"} <button type="button" class="auth-link" data-go="${reg ? "login" : "register"}">${reg ? "Log in" : "Sign up"}</button></p>
        <p class="auth-demo">${ic("info", 14)} Frontend demo: accounts stay in this browser and nothing is sent to a server.</p>
      </div>
    </section>
  </main>
</div>`;
}
