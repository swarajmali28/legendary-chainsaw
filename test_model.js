const assert = require('node:assert/strict');
const M = require('./model');
const D = require('./data.json');

const state = M.initial();
const summary = M.summary(state);

assert.equal(D.baseline.registrations, 2800);
assert.equal(D.baseline.attendee_reg_overlap, 1925);
assert.equal(D.baseline.attendees - D.baseline.attendee_reg_overlap, 125);
assert.equal(D.baseline.attendee_reg_overlap / D.baseline.registrations, 0.6875);
assert.equal(D.baseline.marketing_spend_inr, 274000);
assert.equal(D.channels.reduce((sum, channel) => sum + channel.attendees, 0), 1925);
assert.equal(D.channels.reduce((sum, channel) => sum + channel.marketing_spend_inr, 0), 274000);

assert.equal(state.target, 3000);
assert.equal(summary.required, 4182);
assert.equal(summary.incrementalRequired, 1382);
assert.equal(summary.plan, 1382);
assert.equal(summary.budget, 400000);
assert.equal(summary.unallocatedBudget, 0);
assert.equal(summary.forecastRaw, 3000.125);
assert.ok(Math.abs(summary.performanceUnconstrained - 2921.1197916666665) < 1e-9);
assert.equal(M.decision(state.campaigns[1]), 'Scale');
assert.equal(M.decision(state.campaigns[2]), 'Stop');

const organic = state.campaigns[2];
organic.regs = 55;
assert.ok(Math.abs(organic.spend / organic.regs - 63.63636363636363) < 1e-9);
assert.equal(M.decision(organic), 'Scale');
assert.notEqual(M.summary(state).performanceUnconstrained, summary.performanceUnconstrained);

const immature = M.initial();
immature.campaigns[2].maturity = 'In Progress';
assert.equal(M.recommendation(immature.campaigns[2]), 'Continue testing');
assert.equal(M.performanceForecast(immature).contributions.find(c => c.id === 'P3').source, 'planning fallback');
immature.campaigns[2].guard = 1;
assert.equal(M.recommendation(immature.campaigns[2]), 'Stop');

const missingSpend = M.initial();
missingSpend.campaigns[2].spend = null;
assert.equal(M.recommendation(missingSpend.campaigns[2]), 'Insufficient data');
assert.equal(M.summary(missingSpend).cpr, null);
assert.equal(M.summary(missingSpend).spendMissing, 1);

const noSpendButValid = M.initial();
noSpendButValid.campaigns[1].spend = 0;
assert.equal(M.recommendation(noSpendButValid.campaigns[1]), 'Scale');

const scenario = M.initial();
scenario.rate = 0.6;
const lowerConversion = M.summary(scenario);
assert.equal(lowerConversion.required, 4792);
assert.equal(lowerConversion.forecastRaw, 2634.2);
scenario.rate = 0;
assert.equal(M.summary(scenario).required, null);

const capacity = M.initial();
capacity.capacity = 2800;
assert.ok(M.alerts(capacity).some(alert => alert.title === 'Forecast exceeds provisional capacity'));
assert.equal(M.recommendation(M.initial().campaigns[1], { capacityRemaining: 0, budgetRemaining: 10000 }), 'Change');

const budget = M.initial();
budget.campaigns[0].spend = 60000;
assert.ok(M.alerts(budget).some(alert => alert.title === 'College partnerships: budget exceeded'));
assert.equal(M.summary(budget).budgetRemaining, 330200);

const stopped = M.initial();
stopped.campaigns[2].status = 'Stopped';
assert.equal(M.performanceForecast(stopped).contributions.find(c => c.id === 'P3').registrations, 38);

const oldSchema = M.initial();
delete oldSchema.schemaVersion;
delete oldSchema.approvedBudget;
oldSchema.campaigns.forEach(c => delete c.maturity);
const migrated = M.migrate(oldSchema);
assert.equal(migrated.schemaVersion, 2);
assert.equal(M.summary(migrated).budget, 400000);
assert.equal(migrated.campaigns[0].maturity, 'Complete');

const campaignBeforeEdit = M.initial();
campaignBeforeEdit.campaigns[2].status = 'Stopped';
assert.ok(M.summary(campaignBeforeEdit).projectedRegs < summary.projectedRegs);

assert.match(M.analyst('2025 Student Referrals CPA', state, D).answer, /69.09/);
assert.match(M.analyst('student age', state, D).answer, /Insufficient evidence/);
assert.equal(M.analyst('Create task for Organic Search', state, D).task.campaign, 'P3');

const demo = M.initial();
const funnel = M.funnel(D.baseline, M.summary(demo));
assert.equal(funnel.find(row => row.stage === 'Impressions').pilot, null);
assert.equal(funnel.find(row => row.stage === 'Registrations').pilotRate, 253 / 500);
const verified = funnel.find(row => row.stage === 'Verified attendees');
assert.equal(verified.historical, 2050);
assert.equal(verified.historicalRate, .6875);
assert.equal(verified.pilotRate, undefined);

const diagnosis = M.analyst('Where is the biggest registration bottleneck?', demo, D);
assert.match(diagnosis.answer, /Organic search at 38%/);
assert.match(M.analyst('What should we do about it?', demo, D, diagnosis.context).answer, /Recommendation: Stop/);
const proposal = M.analyst('Create a task for it', demo, D, diagnosis.context);
assert.equal(proposal.task.campaign, 'P3');
assert.equal(proposal.task.owner, 'Web lead');
assert.equal(demo.tasks.length, 1);
assert.match(M.analyst('Do we know what caused the drop-off?', demo, D, diagnosis.context).answer, /Insufficient evidence/);
assert.match(M.analyst('Show 2026 pilot trends', demo, D).answer, /no dated 2026 measurement updates/);

demo.campaigns[2] = M.recordCampaignUpdate(demo.campaigns[2], {...demo.campaigns[2], regs: 55}, '2026-11-29T00:00:00.000Z');
assert.match(M.analyst('What changed for Organic search?', demo, D).answer, /Net registrations 38 → 55/);
assert.equal(M.migrate(demo).campaigns[2].measurementHistory.length, 1);
assert.equal(M.bottleneck(demo).campaign.id, 'P1');
assert.match(M.analyst('Organic search', demo, D).answer, /Recommendation: Scale/);
demo.campaigns[2].budget = demo.campaigns[2].spend;
assert.match(M.analyst('Organic search', demo, D).answer, /Recommendation: Change.*campaign allocation is spent/);
demo.campaigns[2].spend = null;
assert.match(M.analyst('Organic search', demo, D).answer, /Recommendation: Insufficient data/);

const operations = M.initial();
const organicPilot = operations.campaigns[2];
assert.equal(M.recommendation({...organicPilot, registrationFloor: 75}), 'Change');
assert.equal(M.recommendation({...organicPilot, registrationFloor: 75, stopCprPercent: 110}), 'Stop');
assert.equal(M.campaignFunnelSignal(organicPilot, D.baseline), 'Review starts → registrations');

const entry = { week: '2026-11-23', reach: 100, starts: 40, registrations: 20, target: 25, spend: 700 };
assert.throws(() => M.savePilotWeek(organicPilot, {...entry, week: '2026-11-22'}), /Monday/);
const recorded = M.savePilotWeek(organicPilot, entry);
operations.campaigns[2] = M.savePilotWeek(recorded, {...entry, registrations: 22});
assert.equal(M.pilotPace(operations.campaigns[2]).weeks.length, 1);
assert.equal(M.pilotPace(operations.campaigns[2]).pace, .88);
assert.match(M.analyst('What is the weekly pace for Organic search?', operations, D).answer, /88% of target/);

const task = operations.tasks[0];
assert.equal(M.taskDeadline(task, ''), '');
assert.equal(M.taskDeadline(task, '2026-12-14'), '2026-10-19');
assert.equal(M.taskStatus(task, '2026-12-14', new Date(2026, 10, 1)).overdue, true);
assert.equal(M.taskStatus({...task, status: 'Done'}, '2026-12-14', new Date(2026, 10, 1)).overdue, false);
assert.equal(M.calendarDate('2026-02-30'), '');

const proposalStop = M.analyst('Mark Organic search as Stopped', operations, D);
assert.equal(operations.campaigns[2].status, 'Pilot');
assert.equal(M.budgetTransfer(operations, 'P3', 'P2', 630).error.includes('stopped campaign'), true);
const stoppedCampaign = M.campaignStatusChange(operations, proposalStop.action);
assert.equal(stoppedCampaign.campaigns[2].status, 'Stopped');
assert.match(M.campaignStatusChange({...operations, campaigns: state.campaigns}, proposalStop.action).error, /does not support/);
const transfer = M.budgetTransfer(stoppedCampaign, 'P3', 'P2', 630);
assert.equal(transfer.registrations, 10);
assert.equal(transfer.next.campaigns[2].spend, 3500);
assert.equal(transfer.next.campaigns[2].budget, 18120);
assert.equal(transfer.next.campaigns[1].plan, 492);
assert.equal(M.summary(transfer.next).planned, M.summary(operations).planned);
assert.ok(M.budgetTransfer({...stoppedCampaign, capacity: 2800}, 'P3', 'P2', 630).error);
const maximum = M.budgetTransfer(stoppedCampaign, 'P3', 'P2', 100000).max;
assert.ok(M.budgetTransfer(stoppedCampaign, 'P3', 'P2', maximum).forecast <= stoppedCampaign.capacity);

assert.match(M.analyst('What is the average CPR?', operations, D).answer, /Blended campaign CPR/);
assert.match(M.analyst('Where is the funnel stage bottleneck?', operations, D).answer, /Organic search at 38%/);
assert.match(M.analyst('How should we manage the budget?', operations, D).answer, /Approved budget/);
assert.match(M.analyst('What is the percentage of show-up?', operations, D).answer, /68.75% assumed show-up/);
assert.match(M.analyst('What if show-up drops to 65%?', operations, D).answer, /65% assumed show-up/);
assert.match(M.analyst('What if show-up drops to -5%?', operations, D).answer, /rate from 0% to 100%/);
assert.match(M.analyst('How many attended because of rain?', operations, D).answer, /Insufficient evidence/);

console.log('PASS: source reconciliation, live funnel and forecasts, decision gates, campaign edits, migration, and chatbot diagnosis, follow-ups, task proposals and uncertainty.');
