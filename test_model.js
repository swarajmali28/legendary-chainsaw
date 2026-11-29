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

console.log('PASS: source reconciliation, live funnel and forecasts, decision gates, campaign edits, migration, and chatbot diagnosis, follow-ups, task proposals and uncertainty.');
