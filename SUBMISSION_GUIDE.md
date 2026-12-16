# Submission checklist — AIVOA.AI RCA Challenge

## Deliverables required by the assignment
- [ ] Working application (run locally for evaluator or provide a permitted private access method if requested)
- [ ] Video 1: Product demonstration, 5–8 minutes
- [ ] Video 2: Code explanation, 5–10 minutes
- [ ] Google submission form: https://forms.gle/4XzMgThdQ7KnG2HU7

**Do not upload** project source, demo videos, assignment files, screenshots, sample documents, or other assignment materials to GitHub or any public repository. The assignment explicitly prohibits this.

## Before recording
1. Install Python, Node.js and PostgreSQL.
2. Follow README setup for backend and frontend.
3. Confirm `/api/health` responds and the UI loads.
4. Add a Groq API key to backend `.env` for live AI. Never show the key on screen. If unavailable, use the clearly labelled fallback and do not claim it is live Groq.
5. Create a fresh demo database or clear old demo records.
6. Use only the included synthetic sample incident; do not upload real confidential manufacturing data.
7. Test the entire flow once: sample/upload → analyse → edit → save → records.

## Video 1 — Product demonstration (suggested 6 minutes)
- 0:00–0:30 — Introduce the problem: quality teams need traceable, evidence-based API deviation investigations.
- 0:30–1:15 — Show incident intake and supported document types; load the sample incident.
- 1:15–2:15 — Choose 5 Whys and run AI analysis; explain extraction and auto-population.
- 2:15–3:20 — Review deviation fields and potential root causes; emphasize hypotheses vs verified facts.
- 3:20–4:20 — Show missing evidence prompts and how the investigator can edit/add evidence.
- 4:20–5:20 — Review proposed corrective/preventive actions and effectiveness checks.
- 5:20–6:00 — Edit a field, save, and show the Investigation Records page. State that QA approval remains mandatory.

## Video 2 — Technical walkthrough (suggested 7 minutes)
- 0:00–0:40 — Architecture: React/Redux → FastAPI → LangGraph → Groq; SQLAlchemy → PostgreSQL.
- 0:40–1:40 — `frontend/src/App.jsx`: document upload, source text, analysis call, editable fields and save.
- 1:40–2:30 — `frontend/src/store.js`: Redux state for source, method, analysis, loading, errors and saved records.
- 2:30–3:30 — `backend/app/main.py`: `/api/extract`, `/api/analyze`, persistence endpoints.
- 3:30–4:30 — `backend/app/rca_graph.py`: LangGraph state, analysis node, Groq call, conservative fallback.
- 4:30–5:30 — `backend/app/models.py` and `database.py`: investigation persistence and PostgreSQL configuration.
- 5:30–6:30 — Explain safeguards: evidence gaps, causes as unverified suggestions, human QA review, no batch disposition automation.
- 6:30–7:00 — Explain limitations and next steps: OCR, role-based access, audit trail, e-signatures, validation, multi-node graph.

## Recording on Windows
1. Open the application full-screen in Chrome.
2. Press `Win + G` to open Xbox Game Bar, or use OBS Studio if already installed.
3. Select screen capture and microphone; record each video as a separate MP4.
4. Keep each video within the specified duration. Check audio and playback before submission.
5. Suggested filenames: `AIVOA_RCA_Product_Demo.mp4` and `AIVOA_RCA_Code_Walkthrough.mp4`.

## Google Form submission
1. Open https://forms.gle/4XzMgThdQ7KnG2HU7.
2. Read each field and enter your own accurate name, email, phone, college, and other requested details.
3. For application/demo link fields, only provide a working link if you have deployed the app using a private/approved host or the form explicitly accepts a local demo arrangement. Do not upload to a public GitHub repository.
4. Upload Video 1 and Video 2 wherever the form requests them. If it asks for links, upload recordings to a private cloud drive and set access so the evaluator can view them; use the exact link you tested.
5. Attach only requested deliverables. Do not attach the assignment PDF or sample incident unless specifically requested.
6. Review all fields, click Submit once, wait for the confirmation screen, and save a screenshot or confirmation email for your records.

## Final quality gate
- [ ] Groq mode accurately represented (live key vs fallback)
- [ ] No API key visible in recording
- [ ] Sample case runs end-to-end
- [ ] Investigation is editable before save
- [ ] Record persists and appears in records list
- [ ] Video 1 is 5–8 minutes
- [ ] Video 2 is 5–10 minutes
- [ ] Links open for evaluator
- [ ] No public repository upload
- [ ] Google Form confirmation received
