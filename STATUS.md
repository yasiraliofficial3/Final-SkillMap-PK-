# SkillMap PK: status

Saved by aria on Friday, 04 December 2026.

## What is done
- Backend built in K:\final project\backend (Express + SQLite, file skillmap.db).
- Endpoints: health, register, login, skills, roadmap, and a shared state save at /api/state.
- Frontend (app.js) now sends its state to the backend on every save.
- Tested: saving and reading state works. Skills from the CV analyzer are stored.
- Sample CVs are in Desktop\SkillMap PK CVs (three files).

## What is not done yet
- Login and sign-up still run only in the browser. They do not save to the database yet.
- The CV analyzer is a demo. It does not read the PDF text; it gives a fixed set of skills.
- Waiting for the real CV from Arham, to run a proper test.

## How to run
1. Backend: open a terminal in K:\final project\backend and run: node server.js
2. Frontend: open a terminal in K:\final project and run: python -m http.server 8000
3. Open http://localhost:8000 in the browser.
