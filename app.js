import {
  SKILLS,
  ROLES,
  ROADMAP,
  CITIES,
  DEFAULT_SKILLS,
  score,
  readState,
} from "./data.js";
import { renderCharts, clearCharts } from "./charts.js";
import { initEffects } from "./effects.js";
import { authPage, onAuthSuccess, getSession, signOut } from "./auth.js";
const state = readState();
const ROUTES = ["home","dashboard","analyzer","matches","roadmap","market","profile","settings","login","register"];
const AUTH_ROUTES = ["login", "register"];
const session = getSession();
if (session) state.name = session.name;
let route = "home",
  selectedRole = 0,
  city = "All Cities",
  level = "All Levels",
  inputMode = "upload",
  file = null,
  processing = false,
  menu = false;
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icon = (n, size = 18) =>
  `<i data-lucide="${n}" style="width:${size}px;height:${size}px" aria-hidden="true"></i>`;
const save = () => {
  localStorage.setItem("skillmap-pk-v1", JSON.stringify(state));
  // Save this user's data to the SQLite database. Fails silently if the server is off.
  let uid = "guest";
  try {
    const session =
      JSON.parse(sessionStorage.getItem("skillmap-pk-session")) ||
      JSON.parse(localStorage.getItem("skillmap-pk-session"));
    if (session && session.id) uid = session.id;
  } catch {
    /* no session: keep guest */
  }
  fetch(`http://localhost:3000/api/users/${uid}/state`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(state),
  }).catch(() => {});
};
const best = () =>
  [...ROLES].sort((a, b) => score(b, state.skills) - score(a, state.skills))[0];
const pct = () => Math.round((state.completed.length / ROADMAP.length) * 100);
const notify = (msg) => {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 3000);
};
const nav = (label, id) =>
  `<button class="nav-item ${route === id ? "active" : ""}" data-go="${id}">${icon({ home: "house", dashboard: "layout-dashboard", analyzer: "scan-text", matches: "target", roadmap: "route", market: "chart-no-axes-combined", profile: "user-round", settings: "settings" }[id] || "circle", 18)}<span>${label}</span></button>`;
function shell(content) {
  return `<div class="app-shell"><aside class="sidebar ${menu ? "open" : ""}"><button class="brand" data-go="home"><span class="brand-mark">${icon("orbit", 23)}</span>SkillMap <b>PK</b></button><div class="side-caption">WORKSPACE</div><nav aria-label="Main navigation">${nav("Overview", "dashboard")}${nav("CV Analyzer", "analyzer")}${nav("Career Matches", "matches")}${nav("Learning Roadmap", "roadmap")}${nav("Market Insights", "market")}</nav><div class="side-caption">ACCOUNT</div><nav>${nav("My Profile", "profile")}${nav("Settings", "settings")}</nav><div class="side-bottom"><div class="mini-help">${icon("sparkles", 20)}<b>Build your future</b><small>Explore your potential, one skill at a time.</small><button class="btn btn-sm btn-light" data-go="roadmap">Explore roadmap ${icon("arrow-up-right", 14)}</button></div><div class="demo-label">${icon("info", 14)} Frontend demo · Sample data</div></div></aside><div class="workspace"><header class="topbar"><div class="top-left"><button class="icon-btn mobile-menu" data-action="menu" aria-label="Toggle menu">${icon("menu")}</button><span class="breadcrumb">Workspace <span>/</span> <b>${{ dashboard: "Overview", analyzer: "CV Analyzer", matches: "Career Matches", roadmap: "Learning Roadmap", market: "Market Insights", profile: "My Profile", settings: "Settings" }[route]}</b></span></div><div class="top-actions"><span class="top-pill">${icon("circle-dot", 13)} Demo Mode</span><button class="icon-btn" data-action="theme" aria-label="Toggle theme">${icon(state.theme === "dark" ? "sun" : "moon")}</button>${getSession() ? `<button class="icon-btn" data-action="logout" aria-label="Log out">${icon("log-out")}</button>` : `<button class="btn-outline small" data-go="login">Log in</button>`}<button class="avatar" data-go="profile" aria-label="Open profile">${esc(state.name.slice(0, 1).toUpperCase())}</button></div></header><main class="content">${content}</main></div></div>`;
}
const head = (eyebrow, title, desc, extra = "") =>
  `<div class="page-head reveal"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${desc}</p></div>${extra}</div>`;
const stat = (ic, value, label, detail, color = "blue") =>
  `<div class="stat-card glass tilt reveal"><div class="stat-top"><span class="stat-icon ${color}">${icon(ic, 20)}</span>${icon("arrow-up-right", 17)}</div><strong>${value}</strong><span>${label}</span><small>${detail}</small></div>`;
const tags = (arr, cl = "") =>
  arr.length
    ? arr.map((s) => `<span class="skill-tag ${cl}">${esc(s)}</span>`).join("")
    : '<span class="muted">None yet</span>';
const progress = (v, color = "#4d78f6") =>
  `<div class="progress-track"><div class="progress-fill" style="width:${v}%;background:${color}"></div></div>`;
const accountNav = () =>
  getSession()
    ? `<button class="btn-outline" data-go="dashboard">Dashboard</button><button class="btn-primary-custom" data-action="logout">Log out ${icon("log-out", 16)}</button>`
    : `<button class="btn-outline" data-go="login">Log in</button><button class="btn-primary-custom" data-go="register">Sign up ${icon("arrow-up-right", 17)}</button>`;
function home() {
  return `<div class="landing"><div class="ambient ambient-one"></div><div class="ambient ambient-two"></div><header class="land-nav"><button class="brand" data-go="home"><span class="brand-mark">${icon("orbit", 23)}</span>SkillMap <b>PK</b></button><nav><a href="#features">Features</a><a href="#how">How it works</a><button data-go="market">Job market</button></nav><div class="land-actions"><button class="icon-btn" data-action="theme" aria-label="Toggle theme">${icon(state.theme === "dark" ? "sun" : "moon")}</button>${accountNav()}</div></header><section class="hero container-xl"><div class="hero-copy reveal"><div class="announcement">${icon("sparkles", 15)} Your AI-inspired career companion <span>↗</span></div><h1>Build the skills.<br><span>Own your future.</span></h1><p>Discover your strengths, uncover missing skills, and explore career opportunities shaped around Pakistan's job market.</p><div class="hero-buttons"><button class="btn-primary-custom large" data-go="analyzer">Analyze My Skills ${icon("arrow-right", 19)}</button><button class="btn-outline large" data-go="matches">Explore Careers ${icon("arrow-up-right", 17)}</button></div><div class="hero-trust"><div class="avatar-stack"><span>A</span><span>H</span><span>S</span></div><div><b>Built for Pakistani students</b><small>From learning to career clarity</small></div></div></div><div class="hero-art reveal"><div class="art-glow"></div><div class="floating-chip chip-top">${icon("sparkles", 15)} Skills unlocked</div><div class="hero-dashboard glass"><div class="hd-top"><div class="hd-icon">${icon("layers", 23)}</div><div><b>Career Intelligence</b><small>Your personal skill overview</small></div><span class="dots">•••</span></div><div class="hd-main"><div class="ring" style="--val:75"><div><strong>75%</strong><small>Role match</small></div></div><div class="hd-info"><span>Best match</span><h3>Frontend Developer</h3><p>${icon("trending-up", 14)} Strong potential</p>${progress(75)}</div></div><div class="hd-skills"><span>YOUR SKILLS</span><div>${tags(["HTML", "CSS", "JavaScript"])}</div></div></div><div class="floating-chip chip-right">${icon("check-circle-2", 17)} HTML & CSS <b>Matched</b></div><div class="floating-chip chip-bottom">${icon("target", 17)} Career clarity <b>+75%</b></div><span class="orb orb1"></span><span class="orb orb2"></span></div></section><section id="features" class="landing-section container-xl"><div class="section-title"><div class="eyebrow">THE PLATFORM</div><h2>Everything you need to <span>move forward.</span></h2><p>Four powerful tools, one clear path toward your next opportunity.</p></div><div class="feature-grid">${[
    [
      "scan-text",
      "CV Skill Analyzer",
      "Turn your CV or selected skills into a clear profile of your strengths.",
    ],
    [
      "target",
      "Career Match Engine",
      "Discover suitable roles and see the skills you still need.",
    ],
    [
      "route",
      "Learning Roadmap",
      "Follow a personalized learning journey with free resources.",
    ],
    [
      "chart-no-axes-combined",
      "Pakistan Market Insights",
      "Explore illustrative demand by city, role and skill.",
    ],
  ]
    .map(
      ([i, t, d], n) =>
        `<button class="feature-card glass tilt reveal" data-go="${["analyzer", "matches", "roadmap", "market"][n]}"><span class="feature-icon">${icon(i, 24)}</span><h3>${t}</h3><p>${d}</p><span class="feature-arrow">${icon("arrow-up-right", 20)}</span></button>`,
    )
    .join(
      "",
    )}</div></section><section id="how" class="landing-section how-section container-xl"><div class="section-title"><div class="eyebrow">SIMPLE PROCESS</div><h2>Three steps to <span>career clarity.</span></h2></div><div class="steps">${[
    ["01", "Share your skills", "Upload a CV, paste text, or select skills."],
    [
      "02",
      "Discover your match",
      "Compare your profile with sample job requirements.",
    ],
    ["03", "Grow with purpose", "Follow a roadmap and track your progress."],
  ]
    .map(
      ([n, t, d]) =>
        `<div class="step glass reveal"><span>${n}</span><h3>${t}</h3><p>${d}</p></div>`,
    )
    .join(
      "",
    )}</div></section><section class="cta-section container-xl"><div class="cta-panel"><div><div class="eyebrow">READY TO BEGIN?</div><h2>Your future starts with<br>one small step.</h2><p>Explore the demo and start mapping your career today.</p></div><button class="btn-white" data-go="analyzer">Get started for free ${icon("arrow-right", 18)}</button></div></section><footer class="footer container-xl"><span>© 2026 SkillMap PK · University Web Technologies Project</span><span>Designed for Pakistani students · Demo experience</span></footer></div>`;
}
function dashboard() {
  const b = best(),
    v = score(b, state.skills);
  return shell(
    `${head("YOUR WORKSPACE", `Welcome back, ${esc(state.name)} 👋`, "Here is your career growth snapshot. Keep building toward your goals.", `<button class="btn-primary-custom" data-go="analyzer">${icon("plus", 17)} Analyze Skills</button>`)}<div class="stats-grid">${stat("user-check", "80%", "Profile readiness", "Demo profile indicator")}${stat("badge-check", state.skills.length, "Skills detected", "From your current profile", "cyan")}${stat("target", v + "%", "Top role match", b.name, "purple")}${stat("graduation-cap", pct() + "%", "Learning progress", `${state.completed.length} of ${ROADMAP.length} milestones`, "orange")}</div><div class="two-col main-panels"><section class="glass panel reveal"><div class="panel-title"><div><span class="eyebrow">CAREER FIT</span><h2>Your best career match</h2></div><button class="text-link" data-go="matches">See all ${icon("arrow-right", 15)}</button></div><div class="match-highlight"><div class="ring small-ring" style="--val:${v}"><div><strong>${v}%</strong><small>match</small></div></div><div><span class="tiny-label">TOP RECOMMENDATION</span><h3>${b.name}</h3><p>${b.description}</p><div class="tag-row">${tags(b.skills.filter((s) => state.skills.includes(s)).slice(0, 4), "success")}</div></div></div></section><section class="glass panel reveal"><div class="panel-title"><div><span class="eyebrow">YOUR JOURNEY</span><h2>Learning progress</h2></div><button class="text-link" data-go="roadmap">Roadmap ${icon("arrow-right", 15)}</button></div><div class="learning-summary"><div class="learning-big">${pct()}<span>%</span></div><p>${state.completed.length} of ${ROADMAP.length} learning milestones completed</p>${progress(pct())}</div><div class="next-up">${icon("book-open", 20)}<div><small>NEXT UP</small><b>${ROADMAP.find((x) => !state.completed.includes(x.name))?.name || "All milestones completed!"}</b></div><button class="icon-btn" data-go="roadmap">${icon("arrow-right")}</button></div></section></div><section class="glass panel reveal"><div class="panel-title"><div><span class="eyebrow">QUICK ACCESS</span><h2>Explore your career toolkit</h2></div></div><div class="quick-grid">${[
      ["scan-text", "Analyze CV", "Extract skills", "analyzer"],
      ["target", "Career Matches", "Find your role", "matches"],
      ["route", "Roadmap", "Plan your growth", "roadmap"],
      ["chart-column", "Market Insights", "Explore demand", "market"],
    ]
      .map(
        ([i, t, d, r]) =>
          `<button class="quick-card" data-go="${r}"><span>${icon(i, 21)}</span><b>${t}</b><small>${d}</small>${icon("arrow-up-right", 17)}</button>`,
      )
      .join("")}</div></section>`,
  );
}
function analyzer() {
  return shell(
    `${head("SKILL INTELLIGENCE", "Discover your strengths", "Upload a CV, paste your experience, or select skills to simulate extraction.")}<div class="two-col analyzer-layout"><section class="glass panel reveal"><div class="panel-title"><div><span class="eyebrow">STEP 01</span><h2>Add your skills</h2></div><span class="pill">Demo analyzer</span></div><div class="tabs">${[
      ["upload", "Upload CV"],
      ["paste", "Paste text"],
      ["manual", "Select skills"],
    ]
      .map(
        ([id, t]) =>
          `<button class="tab ${inputMode === id ? "active" : ""}" data-mode="${id}">${t}</button>`,
      )
      .join(
        "",
      )}</div>${inputMode === "upload" ? `<div id="dropzone" class="upload-zone" role="button" tabindex="0" aria-label="Choose PDF CV"><div class="upload-icon">${icon("cloud-upload", 32)}</div><h3>${file ? esc(file.name) : "Drag & drop your CV here"}</h3><p>${file ? "PDF selected · Ready for demo analysis" : "Choose a PDF file (up to 5 MB)"}</p><button class="btn-outline" data-action="pick">${icon("folder-open", 16)} Browse files</button><input id="cvFile" type="file" accept=".pdf,application/pdf" hidden></div>` : inputMode === "paste" ? `<label class="field-label" for="cvText">Paste your CV or experience</label><textarea id="cvText" class="form-control cv-textarea" placeholder="Example: I build responsive websites using HTML, CSS, JavaScript and Python..." rows="9"></textarea>` : `<p class="muted">Select the skills you already know.</p><div class="skill-picker">${SKILLS.map((s) => `<button class="pick-skill ${state.skills.includes(s) ? "picked" : ""}" data-skill="${esc(s)}">${state.skills.includes(s) ? icon("check", 14) : icon("plus", 14)} ${esc(s)}</button>`).join("")}</div>`}<div class="analyze-bottom"><div class="muted tiny">${icon("shield-check", 15)} No files are uploaded to a server</div><button class="btn-primary-custom" data-action="analyze" ${processing ? "disabled" : ""}>${processing ? "Analyzing demo..." : "Analyze My Skills"} ${icon("arrow-right", 17)}</button></div><div class="loading-track" id="loadingTrack" hidden><div></div></div></section><section class="glass panel reveal"><div class="panel-title"><div><span class="eyebrow">STEP 02</span><h2>Your detected skills</h2></div><span class="pill green">${state.skills.length} skills</span></div><div class="result-hero"><div class="result-icon">${icon("badge-check", 27)}</div><h3>Your skill profile is ready</h3><p>These skills power your career recommendations.</p></div>${[
      [
        "Frontend",
        [
          "HTML",
          "CSS",
          "JavaScript",
          "TypeScript",
          "React",
          "Next.js",
          "Bootstrap",
          "Tailwind CSS",
        ],
      ],
      [
        "Backend",
        ["Python", "Django", "Flask", "Node.js", "Express", "REST APIs"],
      ],
      ["Database", ["MySQL", "PostgreSQL", "MongoDB", "SQL"]],
      [
        "Tools & Analytics",
        ["Git", "GitHub", "Excel", "Power BI", "Pandas", "Figma", "Docker"],
      ],
    ]
      .map(
        ([t, arr]) =>
          `<div class="skill-group"><div class="skill-group-head"><b>${t}</b><span>${arr.filter((s) => state.skills.includes(s)).length}</span></div><div class="tag-row">${tags(arr.filter((s) => state.skills.includes(s)))}</div></div>`,
      )
      .join(
        "",
      )}<button class="btn-soft full" data-go="matches">View career matches ${icon("arrow-right", 17)}</button></section></div>`,
  );
}
function matches() {
  const role = ROLES[selectedRole],
    v = score(role, state.skills),
    have = role.skills.filter((s) => state.skills.includes(s)),
    missing = role.skills.filter((s) => !state.skills.includes(s));
  return shell(
    `${head("CAREER DISCOVERY", "Find your best career match", "Compare your skills with illustrative requirements for popular tech roles.")}<div class="role-grid">${ROLES.map((r, i) => `<button class="role-card glass tilt reveal ${i === selectedRole ? "selected" : ""}" data-role="${i}"><div class="role-top"><span class="role-icon" style="--role-color:${r.color}">${icon(r.icon, 22)}</span><span class="role-percent">${score(r, state.skills)}%</span></div><h3>${r.name}</h3><p>${r.description}</p>${progress(score(r, state.skills), r.color)}</button>`).join("")}</div><div class="two-col main-panels"><section class="glass panel reveal"><div class="panel-title"><div><span class="eyebrow">MATCH BREAKDOWN</span><h2>${role.name}</h2></div><span class="pill">Illustrative score</span></div><div class="role-detail"><div class="ring" style="--val:${v}"><div><strong>${v}%</strong><small>match</small></div></div><div><h3>${v >= 70 ? "Strong foundation" : v >= 40 ? "Growing potential" : "Room to grow"}</h3><p>You currently have ${have.length} of ${role.skills.length} example skills for this role.</p>${progress(v)}</div></div><div class="divider-line"></div><h3 class="subhead">Skill coverage</h3>${role.skills.map((s) => `<div class="coverage-row"><span>${esc(s)}</span><span class="${have.includes(s) ? "good-text" : "warn-text"}">${icon(have.includes(s) ? "check-circle-2" : "circle-alert", 15)} ${have.includes(s) ? "Matched" : "Missing"}</span></div>`).join("")}</section><section class="glass panel reveal"><div class="panel-title"><div><span class="eyebrow">YOUR SKILL GAP</span><h2>What to focus on next</h2></div></div><div class="gap-block"><div class="gap-title good-text">${icon("check-circle-2", 19)} Skills you have <b>${have.length}</b></div><div class="tag-row">${tags(have, "success")}</div></div><div class="gap-block"><div class="gap-title warn-text">${icon("alert-circle", 19)} Skills to develop <b>${missing.length}</b></div><div class="tag-row">${tags(missing, "warning")}</div></div><div class="insight-box">${icon("lightbulb", 22)}<p><b>Career insight</b><br>Focus on missing skills to strengthen your readiness for this role. These matches are demonstrations, not hiring predictions.</p></div><button class="btn-primary-custom full" data-go="roadmap">View Learning Roadmap ${icon("arrow-right", 17)}</button></section></div>`,
  );
}
function roadmap() {
  return shell(
    `${head("LEARNING JOURNEY", "Your personalized learning roadmap", "Learn step by step, build real skills, and celebrate each milestone.", `<span class="pill">${state.completed.length}/${ROADMAP.length} complete</span>`)}<section class="glass panel roadmap-summary reveal"><div class="roadmap-summary-head"><div><span class="eyebrow">YOUR PROGRESS</span><h2>Keep the momentum going</h2><p>Every completed milestone brings you closer to your goal.</p></div><strong>${pct()}%</strong></div>${progress(pct())}</section><div class="roadmap-list">${ROADMAP.map(
      (r, i) => {
        const done = state.completed.includes(r.name);
        return `<article class="milestone reveal"><div class="milestone-rail"><span class="milestone-node ${done ? "done" : ""}">${done ? icon("check", 19) : String(i + 1).padStart(2, "0")}</span></div><div class="glass milestone-card tilt"><div class="milestone-top"><div><span class="eyebrow">MILESTONE ${String(i + 1).padStart(2, "0")}</span><h3>${r.name}</h3></div><span class="status ${done ? "complete" : ""}">${icon(done ? "check-circle-2" : "clock-3", 15)} ${done ? "Completed" : "To learn"}</span></div><p>${r.desc}</p><div class="milestone-meta"><span>${icon("layers", 15)} ${r.level}</span><span>${icon("calendar-days", 15)} ${r.weeks}</span><span>${icon("languages", 15)} ${r.language}</span><span>${icon("badge-check", 15)} Free resource</span></div><div class="milestone-actions"><a href="${r.url}" target="_blank" rel="noopener noreferrer" class="btn-outline small">Start Learning ${icon("external-link", 15)}</a><button class="${done ? "btn-soft" : "btn-primary-custom"} small" data-complete="${i}">${icon(done ? "rotate-ccw" : "check", 16)} ${done ? "Mark incomplete" : "Mark completed"}</button></div></div></article>`;
      },
    ).join("")}</div>`,
  );
}
function market() {
  return shell(
    `${head("MARKET INTELLIGENCE", "Explore Pakistan’s job market", "Visualize sample job demand by skill, role, and city. These numbers are illustrative, not live statistics.", `<span class="pill demo-pill">${icon("flask-conical", 15)} DEMO DATA</span>`)}<div class="filter-row glass"><div><label for="cityFilter">City</label><select id="cityFilter" class="form-select">${CITIES.map((c) => `<option ${c === city ? "selected" : ""}>${c}</option>`).join("")}</select></div><div><label for="levelFilter">Experience level</label><select id="levelFilter" class="form-select">${["All Levels", "Entry Level", "Junior", "Mid Level"].map((l) => `<option ${l === level ? "selected" : ""}>${l}</option>`).join("")}</select></div><span class="filter-note">${icon("info", 16)} Illustrative dataset · No live API</span></div><div class="stats-grid market-stats">${stat("briefcase-business", city === "All Cities" ? "938" : { Lahore: 220, Karachi: 250, Islamabad: 180, Rawalpindi: 112, Faisalabad: 94, Multan: 82 }[city], "Sample postings", "Illustrative records")}${stat("code-2", "JavaScript", "Top example skill", "Based on demo index", "cyan")}${stat("map-pin", city === "All Cities" ? "6" : "1", "Cities in view", "Sample regional coverage", "purple")}${stat("graduation-cap", level === "All Levels" ? "34%" : level === "Entry Level" ? "100%" : "42%", "Entry-level share", "Illustrative estimate", "orange")}</div><div class="chart-grid"><section class="glass panel reveal"><div class="panel-title"><div><span class="eyebrow">SKILL DEMAND</span><h2>Most requested skills</h2></div>${icon("bar-chart-3", 20)}</div><div class="chart-box"><canvas id="skillsChart" aria-label="Illustrative skill demand bar chart" role="img"></canvas></div></section><section class="glass panel reveal"><div class="panel-title"><div><span class="eyebrow">ROLE DISTRIBUTION</span><h2>Job categories</h2></div>${icon("pie-chart", 20)}</div><div class="chart-box"><canvas id="categoryChart" aria-label="Illustrative job categories doughnut chart" role="img"></canvas></div></section><section class="glass panel reveal"><div class="panel-title"><div><span class="eyebrow">OVER TIME</span><h2>Skill demand trends</h2></div>${icon("trending-up", 20)}</div><div class="chart-box"><canvas id="trendChart" aria-label="Illustrative demand trend chart" role="img"></canvas></div></section><section class="glass panel reveal"><div class="panel-title"><div><span class="eyebrow">GEOGRAPHY</span><h2>City-wise opportunities</h2></div>${icon("map-pinned", 20)}</div><div class="chart-box"><canvas id="citiesChart" aria-label="Illustrative city job postings chart" role="img"></canvas></div></section></div>`,
  );
}
function profile() {
  return shell(
    `${head("ACCOUNT", "My profile", "Customize your demo profile and review your saved skills.")}<div class="glass panel narrow-panel"><div class="profile-hero"><span class="avatar large-avatar">${esc(state.name.slice(0, 1).toUpperCase())}</span><div><h2>${esc(state.name)}</h2><p>Student · Career explorer</p></div></div><label class="field-label" for="profileName">Display name</label><input id="profileName" class="form-control" maxlength="40" value="${esc(state.name)}"><button class="btn-primary-custom" data-action="save-name">Save changes</button><div class="divider-line"></div><h3 class="subhead">Your current skills</h3><div class="tag-row">${tags(state.skills)}</div></div>`,
  );
}
function settings() {
  return shell(
    `${head("PREFERENCES", "Settings", "Adjust your experience and manage local demo information.")}<div class="glass panel narrow-panel"><h2>Appearance</h2><p class="muted">Choose the color theme that works best for you.</p><button class="btn-outline" data-action="theme">${icon(state.theme === "dark" ? "sun" : "moon", 17)} Switch to ${state.theme === "dark" ? "light" : "dark"} mode</button><div class="divider-line"></div><h2>Demo data</h2><p class="muted">Your selected skills and completed milestones are saved in this browser only.</p><button class="btn-danger-soft" data-action="reset">${icon("rotate-ccw", 17)} Reset demo progress</button></div>`,
  );
}
function render() {
  clearCharts();
  document.documentElement.dataset.theme = state.theme;
  document.title = `${route === "home" ? "SkillMap PK" : ({ login: "Log in", register: "Sign up" }[route] || route[0].toUpperCase() + route.slice(1)) + " | SkillMap PK"}`;
  $("#app").innerHTML = {
    home,
    dashboard,
    analyzer,
    matches,
    roadmap,
    market,
    profile,
    settings,
    login: () => authPage("login"),
    register: () => authPage("register"),
  }[route]();
  if (window.lucide) lucide.createIcons();
  initEffects();
  if (route === "market") renderCharts(city, state.theme === "dark");
  window.scrollTo({ top: 0, behavior: "instant" });
}
function go(r) {
  if (!ROUTES.includes(r)) return;
  if (r === route) return;
  route = r;
  menu = false;
  if (location.hash !== "#" + r) {
    history.pushState(null, "", "#" + r);
  }
  render();
}
function analyze() {
  if (processing) return;
  if (inputMode === "upload" && !file) {
    notify("Please select a PDF first, or use Paste Text / Select Skills.");
    return;
  }
  let found = [];
  if (inputMode === "paste") {
    const text = $("#cvText")?.value.trim() || "";
    if (text.length < 10) {
      notify("Please enter at least 10 characters of CV text.");
      return;
    }
    found = SKILLS.filter((s) =>
      new RegExp(
        "(^|[^a-z0-9])" +
          s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
          "([^a-z0-9]|$)",
        "i",
      ).test(text),
    );
    if (!found.length) {
      notify("No recognized demo skills found. Try listing skills explicitly.");
      return;
    }
  } else if (inputMode === "upload") {
    found = [...DEFAULT_SKILLS];
    notify("Demo mode: sample skills will be used, not your PDF contents.");
  } else {
    if (!state.skills.length) {
      notify("Select at least one skill.");
      return;
    }
    found = [...state.skills];
  }
  processing = true;
  const b = $('[data-action="analyze"]');
  if (b) b.disabled = true;
  const bar = $("#loadingTrack");
  if (bar) bar.hidden = false;
  setTimeout(() => {
    state.skills = found;
    save();
    processing = false;
    render();
    notify("Demo skill profile updated successfully!");
  }, 950);
}
function setFile(f) {
  if (!f) return;
  if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
    notify("Please select a PDF document.");
    return;
  }
  if (f.size > 5 * 1024 * 1024) {
    notify("PDF must be smaller than 5 MB.");
    return;
  }
  file = f;
  render();
  notify("PDF selected. Demo analysis uses sample skills.");
}
onAuthSuccess((user, isNew) => {
  state.name = user.name;
  save();
  go("dashboard");
  notify(isNew ? `Account created. Welcome, ${user.name}!` : `Welcome back, ${user.name}!`);
});
document.addEventListener("click", (e) => {
  const el = e.target.closest(
    "[data-go],[data-action],[data-mode],[data-role],[data-skill],[data-complete]",
  );
  if (!el) return;
  if (el.dataset.go) {
    e.preventDefault();
    go(el.dataset.go);
    return;
  }
  if (el.dataset.mode) {
    inputMode = el.dataset.mode;
    render();
    return;
  }
  if (el.dataset.role !== undefined) {
    selectedRole = Number(el.dataset.role);
    render();
    return;
  }
  if (el.dataset.skill) {
    const s = el.dataset.skill;
    state.skills = state.skills.includes(s)
      ? state.skills.filter((x) => x !== s)
      : [...state.skills, s];
    save();
    render();
    return;
  }
  if (el.dataset.complete !== undefined) {
    const s = ROADMAP[Number(el.dataset.complete)].name;
    state.completed = state.completed.includes(s)
      ? state.completed.filter((x) => x !== s)
      : [...state.completed, s];
    save();
    render();
    notify("Learning progress saved in this browser.");
    return;
  }
  switch (el.dataset.action) {
    case "theme":
      state.theme = state.theme === "dark" ? "light" : "dark";
      save();
      render();
      break;
    case "logout":
      signOut();
      state.name = "Student";
      save();
      go("home");
      notify("You're logged out.");
      break;
    case "menu":
      menu = !menu;
      $(".sidebar")?.classList.toggle("open", menu);
      break;
    case "pick":
      $("#cvFile")?.click();
      break;
    case "analyze":
      analyze();
      break;
    case "save-name": {
      const name = $("#profileName")?.value.trim();
      if (!name) {
        notify("Please enter a name.");
        return;
      }
      state.name = name;
      save();
      render();
      notify("Profile saved!");
      break;
    }
    case "reset":
      if (confirm("Reset your demo skills and learning progress?")) {
        state.skills = [...DEFAULT_SKILLS];
        state.completed = [];
        save();
        render();
        notify("Demo progress reset.");
      }
      break;
  }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "cvFile") setFile(e.target.files?.[0]);
  if (e.target.id === "cityFilter") {
    city = e.target.value;
    render();
  }
  if (e.target.id === "levelFilter") {
    level = e.target.value;
    render();
  }
});
document.addEventListener("dragover", (e) => {
  if (e.target.closest("#dropzone")) {
    e.preventDefault();
    e.target.closest("#dropzone").classList.add("dragging");
  }
});
document.addEventListener("dragleave", (e) => {
  if (e.target.closest("#dropzone"))
    e.target.closest("#dropzone").classList.remove("dragging");
});
document.addEventListener("drop", (e) => {
  if (e.target.closest("#dropzone")) {
    e.preventDefault();
    setFile(e.dataTransfer.files?.[0]);
  }
});
document.addEventListener("keydown", (e) => {
  if (e.target.id === "dropzone" && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    $("#cvFile")?.click();
  }
});
document.addEventListener("click", (e) => {
  if (e.target.closest("#dropzone") && !e.target.closest("button"))
    $("#cvFile")?.click();
});
window.addEventListener("hashchange", () => {
  const r = location.hash.slice(1);
  if (r !== route) go(r);
});
const start = location.hash.slice(1);
route = ROUTES.includes(start) ? start : "home";
render();

// Load this user's saved data from the database (if logged in) and redraw.
(async () => {
  if (!session || !session.id) return;
  try {
    const res = await fetch(`http://localhost:3000/api/users/${session.id}/state`);
    const saved = await res.json();
    if (saved && Object.keys(saved).length) {
      Object.assign(state, saved);
      localStorage.setItem("skillmap-pk-v1", JSON.stringify(state));
      render();
    }
  } catch {
    /* server offline: keep the browser copy */
  }
})();
