# CampusFest 2026 — RISA Growth APM | Challenge A

## Preview and 60-second demo

[CampusFest Vercel project](https://vercel.com/swaraj-b8d0/legendary-chainsaw) · [GitHub repository](https://github.com/swarajmali28/legendary-chainsaw)

1. **Overview** shows the attendance forecast, target, and next action. Select **Ask about the bottleneck** to see why Organic search needs attention.
2. In **Chatbot**, ask **What should we do about it?**, then **Create a task for it** and confirm. Ask **Do we know what caused the drop-off?** to check the evidence limit.
3. In **Campaigns**, open **Evidence and thresholds**, or choose **Log week** to track pace. **Performance** shows the event plan and allows a preview of moving unused funding from a stopped campaign to one eligible to scale.

Model-backed chat is optional. Set `GEMINI_API_KEY` or `OPENAI_API_KEY` on the server or in the Vercel project. Offline analysis works without credentials.

### Planning assumptions

| Assumption | Initial setting | Where to edit |
| --- | --- | --- |
| Base and stretch attendance | 3,000 and 3,500 | Performance → Scenario planner |
| Event capacity | 3,500 provisional, pending venue confirmation | Performance → Scenario planner |
| Retained registrations, show-up and walk-ins | 2,800, 68.75% and 125 | Performance → Scenario planner |
| Acquisition decision thresholds | Stop below 80% of registration target or above 125% of the CPR ceiling | Campaigns → Edit |
| Festival date | Unscheduled until the team sets a planning date | Tasks → Event date for relative deadlines |

## Setup

### Deploy to Vercel

- The `index.html` build is a fully static, offline demo and does not require a build command.
- Run `npx vercel` in this directory for a preview deployment.
- Run `npx vercel --prod` to create or update the production deployment.
- Set the project framework preset to **Other** and leave the build command and output directory empty if prompted.
- The Vercel deployment includes the static dashboard and `api/ask.js` serverless Chatbot endpoint. Local static hosting supports offline analysis.

### Dashboard and calculations

- **Overview** shows the pilot-based attendance forecast, the target, current campaign decisions, and open actions.
- **Performance** shows the growth funnel, target versus recorded or forecast performance, budget allocations, scenario controls, and the evidence behind each projection. Completed acquisition pilots adjust their full registration plans by pilot target achievement. Immature pilots use their plans as a fallback, and stopped or paused pilots contribute their acquired registrations. Both displayed attendance forecasts are capped at provisional capacity. The initial pilot-based forecast is about 2,921 attendees against a 3,000 target.
- **Campaigns** shows the selected KPI against its pilot target, funnel counts, spend, and the reasoning for each decision. Guardrails, maturity, spend completeness, and remaining capacity and budget affect the recommendations. Edit the campaign to change the plan, allocation, or results. **Tasks** tracks campaign actions, owners, deadlines, and status.
- **2025 baseline** provides sourced historical comparisons, the reconciled channel and monthly tables, and a link to the original attendee workbook. Activity totals and unique registrant counts use different counting rules. Registrations per start is a diagnostic proxy. Registered show-up uses matched check-ins, excluding the 125 verified unregistered attendees.
- **Chatbot** reads the current simulation, confirmed tasks, and workbook aggregates. It can identify a measurable bottleneck, explain a campaign recommendation, and propose a task for confirmation.

Campaigns, tasks, scenario assumptions, and weekly pilot observations persist under the existing browser-local `campusfest-v1` key. The app retains previously saved records. For relative task deadlines, set a festival date in Tasks or override an individual deadline using the date picker. Weekly observations have their own targets and track pace separately from the campaign totals. The measurement edit log records changes to those totals.

Budget transfers require a stopped donor with recorded spend and an acquisition campaign that qualifies to scale. The preview uses observed CPR to estimate additional registrations and checks both attendance forecasts against provisional capacity. Confirmation updates the approved allocations and registration plan, while recorded spend stays fixed.

### Run locally

1. Open a terminal in the directory containing `server.py`.
2. Run `python3 server.py` or `py server.py` on Windows.
3. Open **http://127.0.0.1:8000**. Use **Performance → Reset demo** to restore the initial simulation.

### Chatbot data and optional model providers

**Offline analysis** computes supported answers directly from the dashboard's current records. **Model when available** uses `POST /api/ask`, with an automatic offline fallback. The configured model receives the workbook aggregates, current simulation, calculated metrics, recommendations, and recent conversation as request-time context. No fine-tuning is performed. Download the untouched `Attendee Dataset.xlsx` from the 2025 baseline tab.

Set the provider key as a local server environment variable or in **Vercel → Project Settings → Environment Variables**. Redeploy Vercel after changing variables. Keys stay on the server.

| Provider | Required | Optional |
| --- | --- | --- |
| Google Gemini | `GEMINI_API_KEY` | `GEMINI_MODEL` (default `gemini-2.5-flash`), `GEMINI_API_BASE` |
| OpenAI-compatible | `OPENAI_API_KEY` | `CAMPUS_MODEL` (default `gpt-4o-mini`), `CAMPUS_API_BASE` |

### Verification walkthrough

1. In **Overview**, select **Ask about the bottleneck**. The initial simulation identifies Organic search, with 38 registrations from 100 starts. Ask **What should we do about it?** for the recommendation and evidence.
2. Select **Create a task for it**, review the owner and due date, then confirm. Open **Tasks** to verify the saved action. Ask **Do we know what caused the drop-off?** to see the evidence limit.
3. In **Campaigns**, edit Organic search from 38 to 55 pilot registrations, keeping recorded spend at ₹3,500. Its decision changes to Scale at ₹63.64 CPR with the initial budget and capacity. Check **Performance** and ask the Chatbot about Organic search to see the updated numbers.
4. In **Performance**, lower provisional capacity to 2,800. The forecast is capped and eligible campaigns can no longer receive a Scale recommendation under that constraint. Reload to verify that the edited data and the confirmed task persist.

Run `npm test` for calculations and chatbot regressions, `python test_ui.py` for a navigation smoke test, and `python test_browser.py` for the desktop and mobile workflow with actual browser storage and a simulated model outage. The browser tests require Python Playwright and Chromium at `/usr/bin/chromium`.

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

`build_data.py`: Python/openpyxl/pandas, source audit and aggregates. Rebuild: `python -m pip install openpyxl pandas`; `python build_data.py`; regenerate data.js from data.json (`const DATA = <JSON>;`). Historical data.json has baseline, channels, monthly, audit, latest_status, interaction_types. Browser `localStorage` key `campusfest-v1` stores state: scenario target/capacity/rate/walkins/repeat budget and regs; campaigns with IDs, channel/audience/owner/start/end/hypothesis/KPI/goal/cost cap/planned budget/pilot allocation/planned incremental regs/reach/starts/pilot regs/spend/attendees/guardrail/lift/status/notes; tasks with ID/campaign/title/owner/deadline/status. These are editable aggregate simulation inputs; operator is responsible for deduplicating incremental registrants and validating holdouts. The plan forecast excludes stopped campaigns. The pilot-based forecast retains the registrations they already acquired, and recorded spend stays in both views. Actuals and forecast are separate. No backend database or cross-device synchronization. Chatbot task creation and status changes require confirmation. Offline analysis supports common intents and campaign follow-ups. The model-backed mode handles broader questions if configured and receives aggregate context. Historical data unchanged; future extension: read-only SQL tools over workbook, date filters, multi-user DB/auth, cohort experimental estimates, audit log, automated guardrail checks.

The implementation uses HTML, CSS, JavaScript, Python, and the original synthetic workbook. Browser tests exercise the full insight-to-task workflow and reload persistence. Live model behavior depends on the configured provider.

## Compliance checklist — original RISA PDF

| Requirement | Status / evidence |
|---|---|
| Tier 1 city selection and rationale | Complete: Mumbai, slide 1 + research |
| Challenge A, exactly three strategy slides PDF | `slides.js` is the slide source. The named submission PDF is prepared separately. |
| Audience, size, funnel, conversions, costs, capacity, base/stretch | Complete: slide 1 + ledger; addressable size/capacity assumptions |
| Five ranked ideas, contribution, costs, owners, timing, testing, KPIs and trade-offs | Complete: slide 2 + strategy notes |
| Risks, leading signals, thresholds, adaptation, dashboard + AI | Complete: slide 3 + rules; human causal/operations checks |
| Measure funnel, KPIs, budgets, forecasts, targets/actual | Performance, 2025 baseline and Campaigns views use sourced aggregates and editable campaign results |
| Diagnose campaigns, bottlenecks, performance changes | Completion proxy, decision thresholds, historical channel and monthly tables, Chatbot |
| Support resource decisions | Editable decision thresholds, scenario calculations, and confirmed budget transfers |
| Manage campaigns, tasks, owners, deadlines; analytics updates | Weekly pace, campaign and task edits, overdue tracking, and browser reload persistence |
| Embedded AI understands current metrics, goals, budgets and tasks | Offline analysis uses live application records, and model-backed mode uses the same data with a configured provider key |
| Analyze, recommend, connect to execution with confirmation | Prototype: live metrics, recommendations, confirmed task workflow tested in DOM |
| Follow-up questions, uncertainty, changed data | Local supported intents tested; arbitrary unfamiliar questions limited; model mode not live-tested |
| Original data available to test analyst | Complete: original workbook retained; historical aggregates grounded; no person-level query engine |
| Functional persistent demo / accessible link | Local demo and Vercel configuration provided, with browser-local reload persistence |
| README research, assumptions, calculations, prioritization, tools/setup/limits | Complete: this document |

**Submission:** Check that the three-slide PDF contains your name and that the reviewer can open the deployed dashboard or demo.
