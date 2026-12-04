# SkillMap PK - Frontend Demo

A six-view interactive frontend for the Skill-Gap Career Mapper university project.

## Files
- `index.html` - HTML entry point and CDN dependencies
- `styles.css` - responsive 3D-inspired visual design, themes and layouts
- `data.js` - example skills, roles, roadmap and sample market data
- `app.js` - all six pages, navigation and interactive demo logic
- `charts.js` - Chart.js analytics views
- `effects.js` - tilt, parallax and entrance animation
- `auth.js` - login and sign-up views, validation, password show/hide, demo accounts
- `auth.css` - styles for the login and sign-up pages

## Run
Use VS Code **Live Server** on `index.html`, or run `python -m http.server 8000` inside this folder and visit `http://localhost:8000`.

Opening the HTML file directly (`file://`) may not work because the JavaScript uses ES modules. Internet access is needed for Bootstrap, Chart.js, Lucide, GSAP and Google Fonts from CDNs. Core UI is CSS-based; Three.js is optional and not required to render the app.

## Important demo limitations
This is **frontend-only**. CV PDF contents are not read or uploaded. Choosing a PDF triggers an explicitly labeled sample skill set. Pasted text uses simple keyword matching, not AI. Scores are computed from overlap with illustrative skill requirements. Market statistics are invented sample data, not verified Pakistani employment statistics. Learning progress and selected skills are stored in browser localStorage. Free learning links lead to public documentation.

## Login and sign up
Routes `#login` and `#register` are linked from the landing navbar (Log in / Sign up) and the workspace top bar. Accounts are demo-only: name, email and a salted SHA-256 password hash are stored in this browser's localStorage, and the session lives in localStorage ("Keep me logged in") or sessionStorage. There is no server, so this is **not real authentication**. Workspace pages stay open to everyone; logging in sets your display name.

## Test checklist
Sign up, log out, log in (try a wrong password and a duplicate email), toggle Log in / Sign up, show/hide password. Navigate all workspace views, switch themes, select PDF, paste skills, manually select skills, switch job roles, complete roadmap steps, filter market charts, edit profile and reset progress. Try mobile viewport and keyboard navigation.
