# CampusFest 2026 — RISA Growth APM | Challenge A

## Submission and quick start

### Deploy to Vercel

- The `index.html` build is a fully static, offline demo and does not require a build command.
- Run `npx vercel` in this directory for a preview deployment.
- Run `npx vercel --prod` to create or update the production deployment.
- Set the project framework preset to **Other** and leave the build command and output directory empty if prompted.
- The Vercel deployment includes the static dashboard and `api/ask.js` serverless analyst endpoint. Local static hosting supports only the deterministic offline analyst.

### Growth command center calculations

The Overview distinguishes the plan-based attendance forecast from a performance-based forecast. Completed campaign pilots are projected against their full registration plan; immature pilots use an explicitly labelled plan fallback; stopped/paused campaigns contribute acquired registrations only. The default completed-pilot illustration yields approximately 2,921 unconstrained attendees versus the 3,000 target. Forecasts are scenarios, not observed 2026 outcomes, and no statistical confidence interval is claimed.

Campaign recommendations are separate from operational status. Incomplete pilots continue testing, missing spend produces an insufficient-data recommendation, and completed acquisition pilots use registration achievement and CPR thresholds with guardrail checks. The budget summary separates the assumed repeat baseline allocation from simulated campaign spend, displays negative remaining budgets rather than clamping them, and raises dynamic capacity, performance, spend, and allocation alerts.

The scenario planner stores assumptions in the existing browser-local `campusfest-v1` record. A migration adds the current schema defaults while retaining existing campaign and task values; previously saved pilot/scaling campaigns are treated as completed to preserve their prior decision behavior. Storage remains specific to the browser profile and origin; it is not shared across users.

This update focuses on the P0 calculations and executive overview. Dated campaign performance histories, full channel/date filters, budget-transfer workflow, activity audit trail, dedicated funnel and budget pages, CSV exports, and shared multi-user persistence are not implemented yet.

- `CampusFest_Strategy.pdf`: exactly three slides. Replace `[Your name]` in the editable PPTX and export again before submitting. No name was supplied. The hypothetical planning cycle uses weeks relative to the festival, not a confirmed 2026 date.
- `CampusFest_Growth_Center.html`: standalone offline demo; download and open in Chrome/Edge. If local file storage is restricted, run the server below. Changes are browser-local and persist for the same origin/profile, not across users or browsers.
- `index.html`, `model.js`, `data.js`, `data.json`, `server.py`: source product. `Attendee Dataset.xlsx` is the untouched source workbook. `build_data.py` is the reproducible aggregation/audit script. `test_model.js` and `test_ui.py` are tests.

### Run locally (recommended, no paid services needed)

1. Extract the ZIP to a directory. Open a terminal in the `campusfest` directory (the directory containing `server.py`).
2. Run `python server.py` (Windows: `py server.py`; macOS/Linux: `python3 server.py`). Python 3.9+ is enough for the product.
3. Open **http://127.0.0.1:8000** in your browser. No dependency installation is necessary. Stop with Ctrl+C.
4. For a fresh simulation, select Overview → Reset demo. This resets saved campaign/task/scenario state.

### Optional model-backed analyst (real LLM, not tested with live credentials)

The default local engine is deterministic analytics, not a general-purpose LLM. The optional server integration calls an OpenAI-compatible chat completions endpoint with the live campaign records, tasks, historical aggregate data, audit, calculated summary, decisions and recent chat history. It returns a grounded answer or a proposed task for user confirmation. It is **not fine-tuned**; the dataset is supplied as context at request time. The original workbook remains available for reviewer testing, but the model receives derived aggregates, not every person-level row. Unsupported questions should be acknowledged. LLM arithmetic/hallucinations remain possible, so verify outputs against the dashboard. The integration uses no key in the browser. Model requests send synthetic dataset aggregates and current simulated records to the chosen provider; do not enter sensitive real data. Provider API access and charges may apply.

Windows PowerShell (set a supported model ID you have access to):
```powershell
$env:OPENAI_API_KEY="YOUR_API_KEY"
$env:CAMPUS_MODEL="YOUR_SUPPORTED_MODEL_ID"
py server.py
```
macOS/Linux:
```bash
export OPENAI_API_KEY='YOUR_API_KEY'
export CAMPUS_MODEL='YOUR_SUPPORTED_MODEL_ID'
python3 server.py
```
Optional `CAMPUS_API_BASE` defaults to `https://api.openai.com/v1`; a compatible provider must support JSON response format. Open the local product, select Growth analyst → Model-backed analyst, then ask a question. Without configuration the app returns an explicit failure and local analytical fallback. Do not share keys. No live LLM invocation was possible here; configure and test before submission if claiming AI functionality.

### Vercel model-backed analyst

The static dashboard also includes `POST /api/ask`, a serverless grounded analyst endpoint. Configure one provider in Vercel Project Settings → Environment Variables:

**OpenAI-compatible provider**
- `OPENAI_API_KEY`: provider API key
- `CAMPUS_MODEL`: supported model ID (default `gpt-4o-mini`)
- `CAMPUS_API_BASE`: optional compatible API base (default `https://api.openai.com/v1`)

**Google Gemini provider (default)**
- `GEMINI_API_KEY`: Gemini API key
- `GEMINI_MODEL`: optional model ID (default `gemini-2.5-flash`)
- `GEMINI_API_BASE`: optional API base (default `https://generativelanguage.googleapis.com/v1beta`)

Redeploy after changing environment variables. The endpoint sends the complete historical aggregate dataset available to the dashboard (baseline, all channels, monthly activity, audit, latest statuses and interaction types), the current campaign/task simulation, calculated summaries and decisions, derived funnel metrics, and recent chat history. The endpoint does not send the original workbook or person-level source rows, and browser storage is used only for the current dashboard state. Keys remain server-side. If no provider is configured, the endpoint returns a clear `503` and the dashboard immediately falls back to the deterministic local analyst.

### Deployment / reviewer access

No public URL has been deployed. The assignment allows an accessible link **or demo**. Use the self-contained HTML or record a local walkthrough. For a public offline-engine demo, upload `CampusFest_Growth_Center.html` as `index.html` to a static site host of your choice (e.g., GitHub Pages: create repository, add index.html, Settings → Pages → Deploy from branch → main/root, then open the generated URL). Only publish synthetic data. For model-backed demo use the local Python server; a public model endpoint would need authentication, server-side quota limits, safe input validation, HTTPS and secrets management. Do not expose this local-only server as-is to the internet. Browser-local storage is not a team database; shared production persistence, role-based access and audit logs are future work.

## 3-minute demonstration workflow

1. **Overview:** 3,000 target, 4,182 planned registrations, 3,500 provisional capacity, ₹4,00,000 plan. Contrast historical facts and editable simulation. Point out forecast = repeat base + incremental plan, not measured pilot results.
2. **2025 baseline:** show seven channels, deduplicated records, 2,050 verified attendees, 1,925 registered attendees, 125 unregistered. Explain 68.75% vs 73.21%; show revised target attainment and monthly trends.
3. **Campaigns:** initial simulated two-week pilot 253/276 registrations, ₹20,150 spent vs ₹22,170 cap. Referral is Scale (100/96, ₹63 CPR); College is Change (115/130, ₹90); Organic is Stop (38/50, ₹92.11 CPR, volume below 80%). Explain holdouts and guardrails. Other bets are planned, not failed.
4. **Growth analyst:** ask `Which campaign should we scale?` then `Organic search` and `Why?`. Ask `2025 Student Referrals CPA?` (₹69.09), `What is student age?` (insufficient evidence), `Forecast if capacity changes?` (answers using current controls; edit controls first). For exact what-if parameters use Overview inputs, not free text. Local analyst recognizes common intents/named campaigns, not arbitrary natural language; model mode is optional.
5. **Change data:** edit Organic Search from 38 to 55 pilot registrations, keeping ₹3,500 spend. Decision becomes Scale; CPR ₹63.64. Ask the analyst again. It uses current records. Select `Create task for Organic Search`, inspect proposal, confirm, see it in Tasks with owner/deadline. Edit status. Refresh to verify saved state on your browser. Reset demo before showing reviewer.
6. **Adaptive scenario:** change capacity and target (target cannot exceed cap), or change show-up rate from .6875 to .65. Required registrations and forecast update. Stop a campaign to remove its planned contribution, but spent cost remains. Edit or add allocations/plan to close gap. For stretch set target 3500, add a campaign with 728 additional planned registrations at ₹65,520 budget. Forecast 3,500 and total budget ₹4,65,520. Mark stretch campaign Planned until approved; planned contributions are forecasts, not guarantees.

## Source and data model

Authoritative source: original RISA assignment PDF (pages 1–4) and `Attendee Dataset.xlsx`. All source people and activity are fictional. Event 12–13 Apr 2025; snapshot 20 Apr 2025 end of day IST. Source interval 15 Jan–20 Apr. No edits to source. All 2026 metrics are simulated. The 2025 baseline is a final snapshot, not an as-of-date dashboard. Dates in source Excel are typed local IST; history versions interpreted at latest eligible final snapshot. No later outcomes included in historical monthly registration counts. Planned dates do not imply actual completion.

| Sheet | Grain / key | Audit and date range |
|---|---|---|
| Read me | 8 guidance rows | source definitions |
| Field guide | 86 definitions | source schema |
| Event | 1 event | 15 Jan–20 Apr coverage |
| Targets | 2 versions, effective_at | 15 Jan launch, 15 Mar revision |
| Campaigns | 7, campaign_id | created 15 Jan; planned 20 Jan–13 Apr |
| Daily Marketing | 483 rows, activity_id | 2 identical retries removed; 481 unique; 20 Jan–18 Apr |
| People | 3,685, person_id | 3,625 external, 60 others; 145 missing first campaign IDs/names; 20 Jan–13 Apr |
| Interest and Engagement | 11,650, interaction_id | no repeated IDs; 20 Jan–12 Apr; event counts, not unique people |
| Registrations | 2,840, registration_id | no repeated IDs; 2,800 distinct external people; 20 Jan–10 Apr |
| Registration History | 5,911, history_id | 4 identical retries removed; 5,907 unique; 20 Jan–11 Apr |
| Check-ins | 3,390, event_id | 20 identical retries removed; 3,370 unique; 170 missing campaign/registration fields; 12–13 Apr |

No conflicting duplicate IDs. Use stable IDs, not display names. Distinct external person set from People; registrations = distinct external people in Registrations, not current confirmed-only. Actual attendees = distinct external IDs with admitted + verified check-in; repeated admission attempts/other results/internal participants excluded. Intersection with registered set = 1,925; difference = 125 unregistered/unattributed. Attribution is supplied campaign_id in Registrations and Check-ins; no cross-channel multiple IDs among registered/verified people. Registration status uses latest eligible full-state history for registration_id; 2,500 confirmed, 183 cancelled, 88 waitlisted, 29 interested external records. These status values are not additive to unique attendance. Anonymous activity totals use deduplicated Daily Marketing only; spend is net posted whole INR and is not approved budget. Sum platform reach is non-unique. Identified interest event types (counts) are in data.json; repeated visits, opens, clicks cannot establish person-level conversion or incremental causality without a cohort definition.

### Calculation ledger (historical)

| Measure | Formula / value |
|---|---|
| Total verified external attendance | distinct admitted + verified external IDs = 2,050 |
| True show-up | 1,925 / 2,800 = 68.75% |
| Blended attendance / registrations | 2,050 / 2,800 = 73.2143%; not cohort conversion |
| Identified → registered | 2,800 / 3,625 = 77.24%; identified pool includes unregistered attendees |
| Cost per registration | 274,000 / 2,800 = ₹97.86 |
| Cost per total attendee | 274,000 / 2,050 = ₹133.66 |
| Cost per attributed attendee | 274,000 / 1,925 = ₹142.34 |
| Activity CTR | 32,070 / 1,029,015 = 3.12% |
| Session/click ratio | 24,645 / 32,070 = 76.85%; not unique-person progression |
| Starts/session ratio | 5,548 / 24,645 = 22.51% |
| Registrations/start ratio | 2,800 / 5,548 = 50.47%; different grain, proxy only, not cohort completion |
| Reach | 666,297 summed reported reach (dedup); raw earlier 668,711 overcounts 2,414 |
| Impressions | 1,029,015; raw earlier 1,032,918 overcounts 3,903 |
| Clicks | 32,070; raw earlier 32,188 overcounts 118 |
| Landing sessions | 24,645; raw earlier 24,736 overcounts 91 |
| Registration starts | 5,548; raw earlier 5,574 overcounts 26 |
| Spend | ₹2,74,000 actual, ₹3,00,000 revised cap; ₹26,000 unspent |

Source Targets: launch 3,200 identified, 2,800 reg, 1,800 attendees, ₹2,40,000; revised 3,600 / 3,200 / 2,200 / ₹3,00,000. Final attained 100.69% / 87.5% / 93.18%; budget utilization 91.33%. Use latest eligible target, not launch plan. The final target was missed despite attendance exceeding launch goal. Paid Social and Creator Partners ₹1,52,000 / ₹2,74,000 = 55.47% spend; 515/1,925 = 26.75% attributed attendees. Channel metric formulas: registrations and attendees distinct by channel, CPR = net spend / registrations, CPA = net spend / attributed attendees; attribution not causal. See data.json and dashboard for each exact source count. Monthly unique registration counts Jan 96, Feb 1,018, Mar 1,223, Apr 463 (sum 2,800); monthly spends ₹10,950, ₹1,24,400, ₹1,12,800, ₹25,850. March biggest volume; Jan/Apr partial, April event dates constrain comparisons; marketing records continue through Apr 18.

## Research, strategy and assumptions

University of Mumbai 2025 admission e-brochure (May 2025): more than 8 lakh students and 904 affiliated colleges across seven districts; not an MMR-only market count or exact reachable population. Source: https://mu.ac.in/old/wp-content/uploads/2025/05/New-Mumbai-University-Admission-EBrochure-2025-FIN.pdf . Mumbai selected for student ecosystem, cluster density and group distribution; campus-level enrollment and travel feasibility require verification. Bottom-up target 40 colleges × 500 eligible students = 20,000 possible contacts; assumed UG 16,000 / PG 4,000, not researched enrollment. Prioritize UG clubs and group organizers for peer spread; PG cohorts for programme relevance and career/interest groups. Validate college opt-in rosters, no overlapping contact lists. Repeat 2025 registration volume is a planning assumption, not guaranteed. 2026 is hypothetical; date and venue unconfirmed. 3,500 event-level unique attendance cap not actual venue or simultaneous occupancy certification. Secure venue/fire safety, day-level and concurrent capacity before scale; check walk-ins and reserve space, implement waitlist and verified check-in.

### Forecast arithmetic

Base: `ceil((3000 - 125)/.6875)=4182`, increment 1,382. 4,182 × .6875 + 125 = 3,000.125 (rounded 3,000). Holding 125 unregistered constant avoids scaling unattributed volume without evidence. Stretch: ceil((3500-125)/.6875)=4910; 4910 × .6875+125=3500.625; cap at 3500 (release bookings conservatively). Stretch incremental vs base = 728 registrations. Reach extrapolation = 666297 × forecast regs / 2800; identified extrapolation = 3625 × forecast regs / 2800. Neither is a causal conversion or unique reach estimate. At 65% conversion base needs ceil(2875/.65)=4,424; at 60% needs 4,792; with zero walk-ins 4,364. If baseline repeat volume drops 10%, add 280 net registrations or reforecast. Historical channel show-ups are higher for top bets, but pooled show-up is a conservative scenario assumption; future mix may change.

Base allocations: 650 × ₹90 = ₹58,500; 482 × ₹70 = ₹33,740; 250 × ₹75 = ₹18,750. Total ₹1,10,990; weighted marginal CPR ₹80.31. Add ₹8,000 CRM and ₹7,010 paid reserve (no base volume credit). Budget ₹2,74,000 repeat + ₹1,26,000 increment = ₹4,00,000; incremental vs revised historical budget = ₹1,00,000; vs actual spend = ₹1,26,000. Marginal registration-acquisition cost is deliberately padded vs historical channel CPR ₹68.89/₹54.29/₹56; saturation may further raise it. Stretch ₹4,00,000 + 728 × ₹90 = ₹4,65,520. Full budget CPA ₹133.33 base, ₹133.01 stretch. No venue/operations costs included. Pilot 130 + 96 + 50 = 276 incremental registrations; 130 × ₹90 + 96 × ₹70 + 50 × ₹75 = ₹22,170. Pilot costs included in total, not additive. 2025 source results not guarantees of incrementality. If repeat budget cannot reproduce baseline, renegotiate target/budget.

### Prioritization and tests

Framework: ranked by expected net incremental attendees (net unique registrations × pooled .6875), cost, evidence quality, implementation effort and dependencies. College 447, referral 331, organic 172 approximate incremental attendees. College largest scalable volume hypothesis; referrals most efficient historical CPA but overlap/fraud risk; organic cheap but constrained search demand. CRM up to +84 if 2pp true lift across 4,182, unproven and excluded from base; paid retarget pilot up to 50 regs at ₹140 cap, no base credit. Reject broad paid and creator expansion; maintain historical repeat plan for continuity but audit channel baseline retention rather than assume causal marginal returns. Community groups and ambassadors are baseline maintenance; not incremental bets. Allocate first two weeks to test top three; 20 clubs × 32.5 net regs, 1,000 inviters × .482 net regs, five organic pages × 50 net regs are operating hypotheses. Test matched college clusters, randomized referral eligibility, organic split-page test with equivalent traffic; track deduped intent-to-treat incremental registrations using control vs treatment normalized by eligible exposure. Nudge holdout randomized per registrant; paid retarget randomized holdout. Guardrails use fraud, duplicates, opt-outs, frequency and consent. Opt-in communications; avoid personally identifiable student data in demo.

Scale if ≥100% of pilot target and CPR at or below cap, guardrails met. Change if 80–99% target or CPR up to 125% cap; stop below 80% or above 125% or guardrail breach. Apply gates at pilot review, not daily before sample accumulates. Paid applies volume gate too. Nudge decision after event only: ≥2pp lift and ≤2% opt-outs scale; 0 to <2pp change; negative lift or opt-out breach stop. Organic completion proxy and holdout lift should be manually reviewed before scaling; stop if no lift after two cycles. Prototype auto rules use measurable registration/CPR/guardrail inputs; human owner confirms causal lift, sample quality, capacity and consent before release. Projected CPA = CPR/.6875; paid threshold ₹204. If underperforming fix bottleneck/reassign budget; if outperforming add stretch only after signed safety/venue approvals and marginal CPR ≤₹90. Leading indicators reach, starts, net registrations, CPR, pace, guardrail; lagging verified attendance and CPA. AI assists diagnosis but cannot establish causality or unobserved variables.

## Product architecture, data, tests

`build_data.py`: Python/openpyxl/pandas, source audit and aggregates. Rebuild: `python -m pip install openpyxl pandas`; `python build_data.py`; regenerate data.js from data.json (`const DATA = <JSON>;`). Historical data.json has baseline, channels, monthly, audit, latest_status, interaction_types. Browser `localStorage` key `campusfest-v1` stores state: scenario target/capacity/rate/walkins/repeat budget and regs; campaigns with IDs, channel/audience/owner/start/end/hypothesis/KPI/goal/cost cap/planned budget/pilot allocation/planned incremental regs/reach/starts/pilot regs/spend/attendees/guardrail/lift/status/notes; tasks with ID/campaign/title/owner/deadline/status. These are editable aggregate simulation inputs; operator is responsible for deduplicating incremental registrants and validating holdouts. Forecast is plan-based, not extrapolation of pilot speed; stopped campaigns excluded from forecast, spend remains. Actuals and forecast are separate. No backend database or cross-device synchronization. No task auto-execution: confirmation required. Local analyst does not invent answers to unsupported questions; supports common intents and previous named campaign, not arbitrary analytical queries. LLM option handles broader natural language if configured, but aggregate context lacks individual records. Historical data unchanged; future extension: read-only SQL tools over workbook, date filters, multi-user DB/auth, cohort experimental estimates, audit log, automated guardrail checks.

Tested here: source reconciliation and numerical assertions (`node test_model.js`); Chromium DOM smoke test (`python test_ui.py`, needs playwright and Chromium) with test-double storage: overview, edit, decision change, storage write, analyst proposed task confirmation, historical view, no page errors. Direct browser navigation to localhost and file URLs was blocked by the environment, so real browser reload persistence and server browser path were not end-to-end verified here. Run the demo workflow in normal Chrome/Edge; `test_browser.py` provides a navigation/reload test (change page.goto to `http://127.0.0.1:8765` for server path). Server syntax checked; live model call/public deployment unverified. PDF generated using PptxGenJS, exported by LibreOffice, three pages visually checked; source PPTX notes carry calculations. Tools: Python 3, pandas, openpyxl, standard-library HTTP server, JavaScript/HTML/CSS, Node, Chromium/Playwright, PowerPoint/PptxGenJS, LibreOffice, OpenAI-compatible optional API. No paid tooling required for offline prototype.

## Compliance checklist — original RISA PDF

| Requirement | Status / evidence |
|---|---|
| Tier 1 city selection and rationale | Complete: Mumbai, slide 1 + research |
| Challenge A, exactly three strategy slides PDF | Complete: 3 pages; candidate name placeholder must be replaced |
| Audience, size, funnel, conversions, costs, capacity, base/stretch | Complete: slide 1 + ledger; addressable size/capacity assumptions |
| Five ranked ideas, contribution, costs, owners, timing, testing, KPIs and trade-offs | Complete: slide 2 + strategy notes |
| Risks, leading signals, thresholds, adaptation, dashboard + AI | Complete: slide 3 + rules; human causal/operations checks |
| Measure funnel, KPIs, budgets, forecasts, targets/actual | Prototype: overview, historical and campaign views; limited to final snapshot, incremental simulated metrics |
| Diagnose campaigns, bottlenecks, performance changes | Prototype: gates, channel tables, monthly trends, analyst |
| Support resource decisions | Prototype: scale/change/stop gates, scenario controls, manual budget edits |
| Manage campaigns, tasks, owners, deadlines; analytics updates | Prototype: CRUD create/edit, status, recompute; browser-local persistence (storage writes tested, real reload to verify) |
| Embedded AI understands current metrics/goals/budgets/tasks | Partial: functioning deterministic local engine; optional real LLM integration requires key and live test |
| Analyze, recommend, connect to execution with confirmation | Prototype: live metrics, recommendations, confirmed task workflow tested in DOM |
| Follow-up questions, uncertainty, changed data | Local supported intents tested; arbitrary unfamiliar questions limited; model mode not live-tested |
| Original data available to test analyst | Complete: original workbook retained; historical aggregates grounded; no person-level query engine |
| Functional persistent demo / accessible link | Local demo supplied; no public deployment; browser storage reload check needed |
| README research, assumptions, calculations, prioritization, tools/setup/limits | Complete: this document |

**Before submitting:** replace name, run normal-browser persistence test, configure and test model mode for full AI credit, provide either a public static demo URL or a recorded local demo. Do not claim real LLM/deployment until verified. The local prototype is functional but the optional LLM and public deployment are outstanding.
