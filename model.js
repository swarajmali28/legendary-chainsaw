(function(root){
const initial=()=>({schemaVersion:2,eventDate:'',target:3000,stretchTarget:3500,capacity:3500,rate:.6875,walkins:125,baselineRegs:2800,baselineSpend:274000,approvedBudget:400000,marginalCPR:80.31,conditionalReserve:15010,campaigns:[
{id:'P1',name:'College partnerships',channel:'College Partnerships',audience:'Club organizers',owner:'Partnerships lead',start:'T-10 weeks',end:'T-8 weeks',hypothesis:'Group RSVP increases net new registrations',kpi:'Registrations',goal:130,limit:90,budget:58500,pilot:11700,plan:650,reach:21000,starts:220,regs:115,spend:10350,attendees:0,guard:0,guardLimit:0,guardName:'Duplicate %',status:'Pilot',maturity:'Complete',notes:'Matched college holdout'},
{id:'P2',name:'Student referrals',channel:'Student Referrals',audience:'Existing student groups',owner:'Growth lead',start:'T-10 weeks',end:'T-8 weeks',hypothesis:'Buddy passes generate net new registrations',kpi:'Registrations',goal:96,limit:70,budget:33740,pilot:6720,plan:482,reach:14500,starts:180,regs:100,spend:6300,attendees:0,guard:2,guardLimit:5,guardName:'Fraud %',status:'Pilot',maturity:'Complete',notes:'Random invite holdout'},
{id:'P3',name:'Organic search',channel:'Organic Search',audience:'High-intent students',owner:'Web lead',start:'T-10 weeks',end:'T-8 weeks',hypothesis:'Programme pages increase registrations',kpi:'Registrations',goal:50,limit:75,budget:18750,pilot:3750,plan:250,reach:11000,starts:100,regs:38,spend:3500,attendees:0,guard:0,guardLimit:0,guardName:'Duplicate %',status:'Pilot',maturity:'Complete',notes:'Split landing pages; review completion proxy'},
{id:'P4',name:'Show-up nudges',channel:'CRM',audience:'Registered students',owner:'CRM lead',start:'T-4 weeks',end:'Event',hypothesis:'Opt-in reminders improve show-up by 2pp',kpi:'Show-up lift (pp)',goal:2,limit:0,budget:8000,pilot:8000,plan:0,reach:0,starts:0,regs:0,spend:0,attendees:0,guard:0,guardLimit:2,guardName:'Opt-out %',status:'Planned',maturity:'Not started',notes:'50/50 holdout; measure after event'},
{id:'P5',name:'Paid retargeting',channel:'Paid Social',audience:'High-intent visitors',owner:'Paid lead',start:'T-8 weeks',end:'T-5 weeks',hypothesis:'Retargeting is more efficient than broad paid',kpi:'Registrations',goal:50,limit:140,budget:7010,pilot:7010,plan:0,reach:0,starts:0,regs:0,spend:0,attendees:0,guard:0,guardLimit:3,guardName:'Weekly frequency',status:'Planned',maturity:'Not started',notes:'Random holdout; reserve only'}],tasks:[{id:'T1',campaign:'P1',title:'Review matched college pilot',owner:'Partnerships lead',due:'T-8 weeks',status:'Open'}]});
function migrate(saved){if(!saved||typeof saved!=='object'||Array.isArray(saved))throw Error('Saved dashboard data is invalid');const base=initial();if(!Array.isArray(saved.campaigns)||!Array.isArray(saved.tasks))throw Error('Saved dashboard records are invalid');const campaigns=saved.campaigns.map(c=>{if(!c||typeof c!=='object')throw Error('Saved campaign is invalid');const defaults=base.campaigns.find(x=>x.id===c.id)||{};return {...defaults,...c,maturity:c.maturity||(c.status==='Pilot'||c.status==='Scaling'?'Complete':c.status==='Planned'?'Not started':'In Progress'),spend:Object.prototype.hasOwnProperty.call(c,'spend')?c.spend:null}});const baseline=Number(saved.baselineSpend??base.baselineSpend),allocated=campaigns.reduce((sum,c)=>sum+(Number(c.budget)||0),0);return {...base,...saved,schemaVersion:2,approvedBudget:saved.approvedBudget===undefined?baseline+allocated:Number(saved.approvedBudget),campaigns,tasks:saved.tasks.map(t=>{if(!t||typeof t!=='object')throw Error('Saved task is invalid');return {...t}})}}
const fmt=n=>Number(n).toLocaleString('en-IN',{maximumFractionDigits:2});const money=n=>'₹'+fmt(n);const ratio=(a,b)=>a!=null&&b>0?a/b:null;
function decisionThresholds(c) {
    const registrationFloor = c.registrationFloor ?? 80;
    const stopCprPercent = c.stopCprPercent ?? 125;
    return {
        registrationFloor, stopCprPercent,
        stopRegistrations: c.goal * registrationFloor / 100,
        stopCpr: c.limit * stopCprPercent / 100
    };
}

function recommendation(c, context = {}) {
    if (c.status === 'Archived' || c.status === 'Paused') return c.status;
    if (c.status === 'Stopped' || c.status === 'Cancelled') return 'Stop';
    if (c.status === 'Planned' || c.maturity === 'Not started') return 'Planned';
    if (c.guard > c.guardLimit) return 'Stop';
    if (c.maturity && c.maturity !== 'Complete') return 'Continue testing';
    if (c.spend == null || !Number.isFinite(Number(c.spend))) return 'Insufficient data';
    const result = pilotDecision(c);
    return result === 'Scale' && scaleConstraint(c, context) ? 'Change' : result;
}

function pilotDecision(c) {
    if (c.kpi === 'Show-up lift (pp)') {
        if (!Number.isFinite(c.lift)) return 'Insufficient data';
        return c.lift < 0 ? 'Stop' : c.lift >= c.goal ? 'Scale' : 'Change';
    }
    if (!(c.goal > 0) || !(c.limit > 0)) return 'Insufficient data';
    if (!c.regs) return c.spend > 0 ? 'Stop' : 'Insufficient data';
    const cpr = c.spend / c.regs;
    const thresholds = decisionThresholds(c);
    if (c.regs < thresholds.stopRegistrations || cpr > thresholds.stopCpr) return 'Stop';
    return c.regs >= c.goal && cpr <= c.limit ? 'Scale' : 'Change';
}

function scaleConstraint(c, context) {
    if (context.capacityRemaining <= 0) return 'forecast capacity is exhausted';
    if (context.budgetRemaining <= 0) return 'no approved budget remains';
    if (c.budget > 0 && c.spend >= c.budget) return 'the campaign allocation is spent';
    return '';
}

function decisionContext(z) {
    return { capacityRemaining: z.performance.capacityRemaining, budgetRemaining: z.budgetRemaining };
}

function campaignMetrics(c) {
    const lift = c.kpi === 'Show-up lift (pp)';
    const hasMeasurement = !lift || (c.maturity === 'Complete' && Number.isFinite(c.lift));
    return {
        actual: hasMeasurement ? (lift ? c.lift : c.regs) : null,
        target: c.goal,
        cpr: c.spend == null ? null : ratio(c.spend, c.regs),
        cpa: c.spend == null ? null : ratio(c.spend, c.attendees),
        completion: ratio(c.regs, c.starts),
        budgetUsed: c.spend == null ? null : ratio(c.spend, c.budget)
    };
}

function pilotSignal(c) {
    if (c.status === 'Planned' || c.maturity === 'Not started') return 'Awaiting pilot data';
    if (c.guard > c.guardLimit) return `Guardrail breached · ${c.guardName}`;
    const { actual, cpr } = campaignMetrics(c);
    if (c.kpi === 'Show-up lift (pp)') {
        if (actual === null) return 'Awaiting matched check-ins';
        return actual < 0 ? 'Negative measured lift' : `${fmt(actual - c.goal)} pp vs scale target`;
    }
    if (!(c.goal > 0) || !(c.limit > 0)) return 'Set a registration target and CPR ceiling';
    const limits = decisionThresholds(c);
    const distance = c.regs - limits.stopRegistrations;
    const registrationSignal = `${fmt(Math.abs(distance))} registrations ${distance < 0 ? 'below' : 'above'} stop floor`;
    if (cpr === null) return `${registrationSignal} · CPR unavailable`;
    const cprDistance = limits.stopCpr - cpr;
    return `${registrationSignal} · ${money(Math.abs(cprDistance))} CPR ${cprDistance < 0 ? 'over' : 'under'} stop ceiling`;
}

function calendarDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
    const date = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : '';
}

function taskDeadline(task, eventDate) {
    const absolute = calendarDate(task.due);
    if (absolute) return absolute;
    if (!calendarDate(eventDate)) return '';
    if (task.due === 'Event') return eventDate;
    const relative = /^T-(\d{1,3}) weeks?$/.exec(task.due);
    if (!relative) return '';
    const date = new Date(`${eventDate}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - Number(relative[1]) * 7);
    return date.toISOString().slice(0, 10);
}

function taskStatus(task, eventDate, now = new Date()) {
    const due = taskDeadline(task, eventDate);
    const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(part => String(part).padStart(2, '0')).join('-');
    const open = !['Done', 'Archived'].includes(task.status);
    return { due, open, overdue: Boolean(open && due && due < today) };
}

function savePilotWeek(campaign, entry) {
    const date = calendarDate(entry.week);
    if (!date || new Date(`${date}T00:00:00Z`).getUTCDay() !== 1) throw new Error('Choose a Monday for the week start.');
    if (!['reach', 'starts', 'registrations', 'target'].every(key => Number.isSafeInteger(entry[key]) && entry[key] >= 0)
        || !Number.isFinite(entry.spend) || entry.spend < 0) {
        throw new Error('Enter nonnegative whole counts and a valid spend amount.');
    }
    const weeks = (campaign.pilotWeeks || []).filter(week => week.week !== date);
    return { ...campaign, pilotWeeks: [...weeks, entry].sort((a, b) => a.week.localeCompare(b.week)) };
}

function pilotPace(campaign) {
    const weeks = campaign.pilotWeeks || [];
    const totals = weeks.reduce((acc, week) => ({
        registrations: acc.registrations + week.registrations,
        target: acc.target + week.target,
        spend: acc.spend + week.spend
    }), { registrations: 0, target: 0, spend: 0 });
    return { ...totals, weeks, pace: ratio(totals.registrations, totals.target), cpr: ratio(totals.spend, totals.registrations) };
}

const measurementLabels = {
    reach: 'Reported reach', starts: 'Registration starts', regs: 'Net registrations',
    spend: 'Recorded spend', attendees: 'Verified incremental attendees', lift: 'Show-up lift (pp)'
};

function recordCampaignUpdate(previous, updated, recordedAt = new Date().toISOString()) {
    const changes = Object.keys(measurementLabels)
        .filter(field => (previous[field] ?? null) !== (updated[field] ?? null))
        .map(field => ({ field, before: previous[field] ?? null, after: updated[field] ?? null }));
    if (!changes.length) return updated;
    return { ...updated, measurementHistory: [...(previous.measurementHistory || []), { recordedAt, changes }].slice(-20) };
}

function measurementChanges(entry) {
    return entry.changes.map(({field, before, after}) => {
        const format = value => value == null ? 'unrecorded' : field === 'spend' ? money(value) : fmt(value);
        return `${measurementLabels[field]} ${format(before)} → ${format(after)}`;
    }).join(', ');
}

function funnel(b, z, state) {
    return [
        { stage: 'Impressions', historical: b.impressions, pilot: null },
        { stage: 'Reported reach', historical: b.reported_reach, pilot: z.reach },
        { stage: 'Clicks', historical: b.clicks, pilot: null, historicalRate: ratio(b.clicks, b.impressions), rateLabel: 'Click-through' },
        { stage: 'Landing page sessions', historical: b.landing_page_sessions, pilot: null, historicalRate: ratio(b.landing_page_sessions, b.clicks), rateLabel: 'Sessions per click' },
        { stage: 'Registration starts', historical: b.registration_starts, pilot: z.starts, historicalRate: ratio(b.registration_starts, b.reported_reach), pilotRate: ratio(z.starts, z.reach), rateLabel: 'Starts per reported reach' },
        { stage: 'Registrations', historical: b.registrations, pilot: z.regs, plan: z.projectedRegs, historicalRate: ratio(b.registrations, b.registration_starts), pilotRate: ratio(z.regs, z.starts), rateLabel: 'Registrations per start' },
        { stage: 'Verified attendees', historical: b.attendees, pilot: z.attendees, plan: z.forecast, planRate: state?.rate, historicalRate: ratio(b.attendee_reg_overlap, b.registrations), rateLabel: 'Registered show-up' }
    ];
}

function campaignFunnelSignal(c, baseline) {
    if (c.kpi !== 'Registrations' || !(c.reach > 0) || !(c.starts > 0) || c.regs > c.starts || c.starts > c.reach) return '';
    const startReference = ratio(baseline.registration_starts, baseline.reported_reach);
    const completionReference = ratio(baseline.registrations, baseline.registration_starts);
    const start = startReference ? (c.starts / c.reach) / startReference : Infinity;
    const completion = completionReference ? (c.regs / c.starts) / completionReference : Infinity;
    if (Math.min(start, completion) >= 1) return 'No measured stage is below the historical proxy';
    return start < completion ? 'Review reach → registration starts' : 'Review starts → registrations';
}

function bottleneck(s, z = summary(s)) {
    const ranked = s.campaigns
        .filter(c => c.kpi !== 'Show-up lift (pp)' && c.maturity === 'Complete'
            && !['Planned', 'Stopped', 'Paused', 'Archived', 'Cancelled'].includes(c.status)
            && c.starts > 0 && c.regs >= 0 && c.regs <= c.starts)
        .map(c => ({ campaign: c, ...campaignMetrics(c) }))
        .sort((a, b) => a.completion - b.completion || b.campaign.starts - a.campaign.starts);
    const lowest = ranked[0];
    if (!lowest) return null;
    return {
        ...lowest,
        compared: ranked.length,
        recommendation: recommendation(lowest.campaign, decisionContext(z))
    };
}

function budgetTransfer(state, from, to, amount) {
    const donor = state.campaigns.find(c => c.id === from);
    const recipient = state.campaigns.find(c => c.id === to);
    const z = summary(state);
    if (!donor || donor.status !== 'Stopped' || donor.spend == null || !Number.isFinite(donor.spend) || donor.budget <= donor.spend) {
        return { error: 'Choose a stopped campaign with recorded spend and unused funding.' };
    }
    if (!recipient || recipient.kpi !== 'Registrations' || recommendation(recipient, decisionContext(z)) !== 'Scale') {
        return { error: 'Choose an acquisition campaign that qualifies to scale.' };
    }
    const { cpr } = campaignMetrics(recipient);
    if (!(cpr > 0) || !(state.rate > 0)) return { error: 'A positive observed CPR and show-up assumption are needed to estimate capacity impact.' };
    if (z.unallocatedBudget < 0 || z.budgetRemaining <= 0) return { error: 'Resolve the approved budget shortfall first.' };
    const capacity = state.capacity - Math.max(z.unconstrainedRaw, z.performanceUnconstrained);
    const adjustment = Math.max(1, recipient.regs / recipient.goal);
    const availableRegistrations = Math.floor(capacity / (state.rate * adjustment));
    const max = Math.floor(Math.min(donor.budget - donor.spend, availableRegistrations * cpr));
    if (max < Math.ceil(cpr)) return { error: 'The available funding or forecast capacity cannot support one additional registration.' };
    if (!Number.isSafeInteger(amount) || amount < Math.ceil(cpr) || amount > max) {
        return { max, error: `Enter a whole-rupee amount from ${money(Math.ceil(cpr))} to ${money(max)}.` };
    }
    const registrations = Math.floor(amount / cpr);
    const next = { ...state, campaigns: state.campaigns.map(c => c.id === from ? { ...c, budget: c.budget - amount }
        : c.id === to ? { ...c, budget: c.budget + amount, plan: c.plan + registrations } : c) };
    return { next, max, donor, recipient, amount, registrations, cpr, forecast: summary(next).performance.forecastAttendees };
}

function campaignStatusChange(state, action) {
    const campaign = state.campaigns.find(c => c.id === action.campaign);
    const needed = { Stopped: 'Stop', Scaling: 'Scale' }[action.to];
    if (!needed || !campaign || campaign.status !== action.from || campaign.status === action.to
        || ['Archived', 'Cancelled'].includes(campaign.status)) return { error: 'The proposed status change is no longer available.' };
    if (recommendation(campaign, decisionContext(summary(state))) !== needed) {
        return { error: `Current campaign evidence does not support moving to ${action.to}.` };
    }
    return { ...state, campaigns: state.campaigns.map(c => c.id === campaign.id ? { ...c, status: action.to } : c) };
}

function performanceForecast(s){let projected=0,coverage=[],fallback=[],contributions=[];for(const c of s.campaigns){if(c.status==='Archived')continue;let value=0,source='excluded';if(['Stopped','Paused','Cancelled'].includes(c.status)){value=Math.max(0,Number(c.regs)||0);source='actuals only';}else if((c.maturity||'Not started')==='Complete'&&Number(c.goal)>0&&Number.isFinite(Number(c.regs))){value=Math.max(0,Number(c.plan)||0)*Math.max(0,Number(c.regs)||0)/Number(c.goal);source='completed pilot';coverage.push(c.id);}else if(Number(c.plan)>0){value=Number(c.plan);source='planning fallback';fallback.push(c.id);}projected+=value;contributions.push({id:c.id,name:c.name,registrations:value,source});}let registrations=(Number(s.baselineRegs)||0)+projected;let unconstrained=registrations*(Number(s.rate)||0)+(Number(s.walkins)||0);return {incrementalRegistrations:projected,projectedRegistrations:registrations,unconstrainedAttendees:unconstrained,forecastAttendees:Math.min(Number(s.capacity)||0,unconstrained),excessDemand:Math.max(0,unconstrained-(Number(s.capacity)||0)),capacityRemaining:Math.max(0,(Number(s.capacity)||0)-unconstrained),capacityUtilization:Number(s.capacity)>0?unconstrained/Number(s.capacity):null,coverage,fallback,contributions};}
function summary(s){let active=s.campaigns.filter(c=>!['Stopped','Paused','Cancelled','Archived'].includes(c.status));let sum=(k,arr=s.campaigns)=>arr.reduce((v,c)=>v+(Number(c[k])||0),0);let regs=sum('regs'), plan=sum('plan',active), spendMissing=s.campaigns.filter(c=>c.spend===null||c.spend===undefined).length, spent=sum('spend'), planned=sum('budget');let projected=(Number(s.baselineRegs)||0)+Math.max(0,plan);let required=Number(s.rate)>0?Math.ceil(Math.max(0,(Number(s.target)||0)-(Number(s.walkins)||0))/Number(s.rate)):null;let unconstrainedRaw=projected*(Number(s.rate)||0)+(Number(s.walkins)||0), performance=performanceForecast(s), approved=s.approvedBudget!==undefined&&s.approvedBudget!==null?Number(s.approvedBudget):(Number(s.baselineSpend)||0)+planned;return {regs,plan,spent,spendMissing,spendComplete:spendMissing===0,planned,reach:sum('reach'),starts:sum('starts'),attendees:sum('attendees'),required,forecast:Math.min(Number(s.capacity)||0,Math.round(unconstrainedRaw)),forecastRaw:Math.min(Number(s.capacity)||0,unconstrainedRaw),unconstrained:Math.round(unconstrainedRaw),unconstrainedRaw,projectedRegs:projected,budget:approved,remaining:Math.max(0,planned-spent),budgetRemaining:approved-spent,overspend:Math.max(0,spent-approved),unallocatedBudget:approved-(Number(s.baselineSpend)||0)-planned,actualBudgetUtilization:approved>0?spent/approved:null,cpr:spendMissing===0?ratio(spent,regs):null,performance,performanceForecast:Math.round(performance.unconstrainedAttendees),performanceUnconstrained:performance.unconstrainedAttendees,performanceGap:Math.round((Number(s.target)||0)-performance.unconstrainedAttendees),performanceGapRaw:(Number(s.target)||0)-performance.unconstrainedAttendees,projectedCPA:performance.unconstrainedAttendees>0?approved/performance.unconstrainedAttendees:null,incrementalRequired:required===null?null:Math.max(0,required-(Number(s.baselineRegs)||0)),scenarioEstimatedAcquisition:required===null?null:Math.max(0,required-(Number(s.baselineRegs)||0))*(Number(s.marginalCPR)||0),scenarioEstimatedTotal:required===null?null:(Number(s.baselineSpend)||0)+Math.max(0,required-(Number(s.baselineRegs)||0))*(Number(s.marginalCPR)||0)+(Number(s.conditionalReserve)||0)};}
function alerts(s,z=summary(s)){
    const out=[];
    const context=decisionContext(z);
    if(z.performance.forecastAttendees < (Number(s.target)||0))out.push({level:'warning',title:'Performance forecast is below target',detail:`Forecast ${fmt(z.performance.forecastAttendees)} vs target ${fmt(s.target)}; gap ${fmt(s.target-z.performance.forecastAttendees)} attendees.`,next:'Review pilot results and scenario assumptions.',tab:'performance'});
    if(z.performance.excessDemand>0)out.push({level:'critical',title:'Forecast exceeds provisional capacity',detail:`Unconstrained forecast ${fmt(z.performanceUnconstrained)} exceeds capacity ${fmt(s.capacity)} by ${fmt(z.performance.excessDemand)}.`,next:'Confirm venue capacity and manage registrations.',tab:'performance'});
    for(const c of s.campaigns){
        if(c.status==='Archived')continue;
        if(c.spend!==null&&Number(c.spend)>Number(c.budget))out.push({level:'critical',title:`${c.name}: budget exceeded`,detail:`Actual spend ${money(c.spend)} exceeds allocation ${money(c.budget)} by ${money(c.spend-c.budget)}.`,next:'Review or approve an allocation change.',tab:'campaigns'});
        const d=recommendation(c,context);
        if(d==='Scale')out.push({level:'success',title:`${c.name}: eligible to scale`,detail:decisionReason(c,context),next:'Check capacity and remaining allocation before scaling.',tab:'campaigns'});
        if(d==='Stop'&&c.status!=='Stopped')out.push({level:'warning',title:`${c.name}: stop recommendation`,detail:decisionReason(c,context),next:'Stop further investment and review the evidence.',tab:'campaigns'});
        if(d==='Change'&&pilotDecision(c)==='Scale'&&scaleConstraint(c,context))out.push({level:'warning',title:`${c.name}: scaling constrained`,detail:decisionReason(c,context),next:'Resolve capacity or budget before increasing spend.',tab:'campaigns'});
        if(d==='Insufficient data'||d==='Continue testing')out.push({level:'info',title:`${c.name}: ${d.toLowerCase()}`,detail:`Maturity: ${c.maturity||'legacy status'}; spend ${c.spend===null?'not recorded':money(c.spend)}.`,next:'Complete the pilot or add missing measurements.',tab:'campaigns'});
    }
    if(z.unallocatedBudget<0)out.push({level:'critical',title:'Campaign allocations exceed approved budget',detail:`Allocations exceed the approved budget by ${money(-z.unallocatedBudget)}.`,next:'Reconcile campaign allocations.',tab:'performance'});
    if(z.budgetRemaining<0)out.push({level:'critical',title:'Actual spend exceeds approved budget',detail:`Actual spending is over budget by ${money(-z.budgetRemaining)}.`,next:'Pause new commitments and review the budget.',tab:'performance'});
    for(const task of s.tasks){
        const {due,overdue}=taskStatus(task,s.eventDate);
        if(overdue)out.push({level:'warning',title:`Overdue task: ${task.title}`,detail:`Due ${due}; status ${task.status}.`,next:'Review ownership and deadline.',tab:'tasks'});
    }
    return out;
}
function decisionReason(c, context = {}) {
    const result = recommendation(c, context);
    const kpi = campaignMetrics(c);
    if (['Stopped', 'Cancelled', 'Paused', 'Archived'].includes(c.status)) return `Campaign status is ${c.status.toLowerCase()}.`;
    if (result === 'Planned') return 'The pilot has not started.';
    if (c.guard > c.guardLimit) return `${c.guardName} ${fmt(c.guard)} exceeds limit ${fmt(c.guardLimit)}.`;
    if (result === 'Continue testing') return 'Complete the pilot before applying the scale or stop thresholds.';
    if (result === 'Insufficient data') return c.spend == null ? 'Actual spend is missing.' : 'A valid target or performance measurement is missing.';
    const constraint = result === 'Change' && pilotDecision(c) === 'Scale' ? scaleConstraint(c, context) : '';
    if (constraint) return `The pilot passed its threshold, but ${constraint}.`;
    if (c.kpi === 'Show-up lift (pp)') return `Measured lift ${fmt(kpi.actual)} pp against ${fmt(kpi.target)} pp target; ${c.guardName} ${fmt(c.guard)} / ${fmt(c.guardLimit)}.`;
    const achievement = ratio(kpi.actual, kpi.target);
    return `Registration target achievement ${percent(achievement)}; CPR ${kpi.cpr === null ? 'unavailable' : money(kpi.cpr)} vs ${money(c.limit)} target. ${pilotSignal(c)}.`;
}

function percent(value) {
    return value == null ? 'unavailable' : fmt(100 * value) + '%';
}

function namedRecords(records, question) {
    return records.filter(record => [record.name, record.channel, record.id].some(value => {
        if (!value) return false;
        const name = String(value).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`\\b${name}\\b`).test(question);
    }));
}

function actionFor(campaign, result, z) {
    const { name, id, owner, end } = campaign;
    const changes = {
        Scale: `Scale ${name}: plan the next allocation and recheck capacity`,
        Change: `Change ${name}: ${scaleConstraint(campaign, decisionContext(z)) ? 'resolve the scaling constraint' : 'test a fix and rerun the pilot'}`,
        Stop: `Stop ${name}: pause new spend and review the pilot results`,
        Planned: `Plan ${name}: confirm the test, KPI and guardrail`,
        'Continue testing': `Complete the ${name} pilot and review the KPI`,
        'Insufficient data': `Collect missing measurements for ${name}`,
        Paused: `Review the paused ${name} campaign`
    };
    return { campaign: id, title: changes[result], owner, due: end, status: 'Open' };
}

function analyst(question, state, data, last = '') {
    const query = question.toLowerCase().trim();
    const previous = last.toLowerCase();
    const z = summary(state);
    const b = data.baseline;
    const context = decisionContext(z);
    const source = 'Source: current editable 2026 simulation.';
    const baselineSource = 'Source: synthetic 2025 workbook aggregates.';
    const explicitCampaigns = namedRecords(state.campaigns, query);
    const followUp = /\b(it|that|this|them|why|those|what about|how much)\b/.test(query);
    const historical = /\b(2025|historical|last year)\b/.test(query)
        || (!explicitCampaigns.length && !/\b(2026|pilot|current)\b/.test(query) && followUp && /\b2025\b/.test(previous));
    const campaigns = explicitCampaigns.length || !followUp ? explicitCampaigns : namedRecords(state.campaigns, previous);
    const channels = namedRecords(data.channels, query);
    const historicalChannels = channels.length || !followUp ? channels : namedRecords(data.channels, previous);
    const diagnosis = bottleneck(state, z);
    const response = (answer, focus = question, task = null, sources = ['campaigns']) => ({ answer, context: focus, task, sources });

    if (/\b(age|gender|income|causal|caused|causation|weather|rain|demographics?|profit|revenue|unique reach|statistical significance|control group)\b/.test(query)) {
        return response('Insufficient evidence. The source contains activity, registrations, check-ins and spend, but no supporting measurement for that question. Reported reach is non-unique and campaign attribution cannot establish causation.', last || question, null, ['workbook', 'campaigns']);
    }
    const statusCommand = /^(?:please\s+)?(?:mark|set|change|update)\b.*\b(?:as|to)\s+(stopped|scaling)[.!]?$/.exec(query);
    if (statusCommand) {
        if (campaigns.length !== 1) return { ...response('Name one campaign to propose a status change.', question, null, []), useLocal: true };
        const [campaign] = campaigns;
        const action = { campaign: campaign.id, name: campaign.name, from: campaign.status, to: statusCommand[1] === 'stopped' ? 'Stopped' : 'Scaling' };
        const change = campaignStatusChange(state, action);
        if (change.error) return { ...response(change.error, campaign.name, null, ['campaigns', 'scenario']), useLocal: true };
        return { ...response(`Proposed status change for ${campaign.name}. ${decisionReason(campaign, context)}`, campaign.name, null, ['campaigns', 'scenario']), action, useLocal: true };
    }
    if (/\b(tasks?|action items?)\b/.test(query) && /\b(create|assign|propose|make|add|draft|turn)\b/.test(query)) {
        if (historical) return response('Tasks need a current campaign. Name the 2026 campaign you want to act on.');
        const campaign = campaigns[0] || diagnosis?.campaign || state.campaigns.find(c => c.status !== 'Archived');
        if (!campaign || campaign.status === 'Archived') return response('Choose a current campaign before drafting a task.');
        const recommendationLabel = recommendation(campaign, context);
        const task = actionFor(campaign, recommendationLabel, z);
        return response(`Proposed: ${task.title}. ${decisionReason(campaign, context)} ${source} Confirm to save the task.`, campaign.name, task, ['campaigns', 'scenario']);
    }
    if (/\b(task|tasks|deadline|deadlines|owner|owners|overdue|action items)\b/.test(query)) {
        const tasks = campaigns.length ? state.tasks.filter(task => campaigns.some(c => c.id === task.campaign)) : state.tasks;
        const records = tasks.map(task => ({ task, ...taskStatus(task, state.eventDate) }));
        const relevant = /\boverdue\b/.test(query) ? records.filter(item => item.overdue)
            : /\bopen\b/.test(query) ? records.filter(item => item.open) : records;
        return response(relevant.length ? relevant.map(({task, due, overdue}) => `${task.title} — ${task.owner}, due ${due || task.due || 'unscheduled'}, ${overdue ? 'Overdue' : task.status}`).join('\n') : 'No matching tasks are recorded.', campaigns.map(c => c.name).join(' ') || question, null, ['tasks']);
    }
    const currentPeriod = !historical && (campaigns.length || /\b(2026|pilot|current|campaigns?)\b/.test(query));
    if (!historical && (/\b(weekly|pace)\b/.test(query) || (currentPeriod && /\btrends?\b/.test(query)))) {
        const pilots = (campaigns.length ? campaigns : state.campaigns).map(c => ({ name: c.name, ...pilotPace(c) }));
        const logged = pilots.filter(pilot => pilot.weeks.length);
        if (logged.length || /\b(weekly|pace)\b/.test(query)) {
            const answer = logged.map(pilot => {
                const weekly = pilot.weeks.slice(-4).map(week => `${week.week}: ${fmt(week.registrations)}/${fmt(week.target)} registrations, ${money(week.spend)} spend`).join('; ');
                return `${pilot.name}: ${fmt(pilot.registrations)}/${fmt(pilot.target)} across logged weeks (${percent(pilot.pace)} of target). Recent weeks: ${weekly}.`;
            }).join('\n');
            return response(answer || 'No weekly pilot results are logged for that selection. Add weekly observations to assess pace.', campaigns.map(c => c.name).join(' ') || question, null, ['pilotWeeks']);
        }
    }
    const scenario = !historical && /\b(?:what if|scenario)\b/.test(query) && /\bshow[ -]?up\b[^0-9%+-]{0,20}([+-]?\d+(?:\.\d+)?)\s*%/.exec(query);
    if (scenario) {
        const rate = Number(scenario[1]) / 100;
        if (rate < 0 || rate > 1) return { ...response('Enter a show-up rate from 0% to 100%.', question, null, []), useLocal: true };
        const projection = summary({ ...state, rate });
        return { ...response(`At ${percent(rate)} assumed show-up, the pilot-based forecast is ${fmt(Math.round(projection.performance.forecastAttendees))} after capacity, versus ${fmt(Math.round(z.performance.forecastAttendees))} now. ${projection.required == null ? 'The registration requirement cannot be calculated at zero show-up.' : `${fmt(projection.required)} registrations would be needed for the target.`} Other assumptions are held constant.`, '2026 forecast', null, ['campaigns', 'scenario']), useLocal: true };
    }
    if (/\b(month|monthly|trend|trends|march|february|january|april)\b/.test(query)
        || (currentPeriod && /\b(changed|changes)\b/.test(query))) {
        if (currentPeriod) {
            const relevant = campaigns.length ? campaigns : state.campaigns;
            const updates = relevant.flatMap(c => (c.measurementHistory || []).map(entry => ({ c, entry })))
                .sort((a, b) => b.entry.recordedAt.localeCompare(a.entry.recordedAt)).slice(0, 5);
            if (!updates.length) return response('There are no dated 2026 measurement updates for that selection. Update campaign results to compare records over time.', campaigns.map(c => c.name).join(' ') || question);
            return response(updates.map(({c, entry}) => `${entry.recordedAt.slice(0, 10)} · ${c.name}: ${measurementChanges(entry)}.`).join('\n')
                + `\nThese dates show when simulation measurements were edited. A measured time series or controlled comparison is needed to establish a trend or its cause. ${source}`, campaigns.map(c => c.name).join(' ') || question);
        }
        const months = data.monthly;
        return response(months.map(month => `${month.month}: ${fmt(month.registrations)} registrations, ${money(month.marketing_spend_inr)} spend`).join('\n') + `\nJanuary and April are partial periods. Attendance is recorded in April. ${baselineSource}`, '2025 monthly trend', null, ['workbook']);
    }
    if (historical && historicalChannels.length) {
        return response(historicalChannels.map(channel => `${channel.name}: ${fmt(channel.registrations)} registrations, ${fmt(channel.attendees)} attributed attendees, ${money(channel.marketing_spend_inr)} spend, ${channel.registrations ? money(channel.marketing_spend_inr / channel.registrations) : 'unavailable'} CPR, ${channel.attendees ? money(channel.marketing_spend_inr / channel.attendees) : 'unavailable'} CPA and ${percent(ratio(channel.attendees, channel.registrations))} registered show-up.`).join('\n') + `\n${baselineSource} Attribution does not establish causation.`, '2025 ' + historicalChannels.map(channel => channel.name).join(' '), null, ['workbook']);
    }
    if (/\b(funnel|reach|starts|sessions|clicks|impressions)\b/.test(query) && !/\b(bottleneck|drop.off)\b/.test(query) && !campaigns.length) {
        const rows = funnel(b, z);
        if (historical) {
            return response(rows.map(row => `${row.stage}: ${fmt(row.historical)}${row.rateLabel ? ` (${row.rateLabel}: ${percent(row.historicalRate)})` : ''}`).join('\n') + `\n${fmt(b.unattributed)} verified attendees had no registration. Activity ratios are aggregate proxies. ${baselineSource}`, '2025 funnel', null, ['workbook']);
        }
        return response(`Pilot: ${fmt(z.reach)} reported non-unique reach → ${fmt(z.starts)} registration starts → ${fmt(z.regs)} net registrations → ${fmt(z.attendees)} verified incremental attendees. Registrations per start: ${percent(ratio(z.regs, z.starts))}. Pilot impressions, clicks, sessions and matched registered check-ins aren’t recorded. ${source}`, '2026 funnel');
    }
    if (historical || (!campaigns.length && /\b(best channel|worst channel|baseline)\b/.test(query))) {
        const ranking = data.channels.filter(channel => channel.attendees > 0)
            .sort((a, b) => a.marketing_spend_inr / a.attendees - b.marketing_spend_inr / b.attendees);
        return response(`2025: ${fmt(b.registrations)} registrants, ${fmt(b.attendees)} verified attendees including ${fmt(b.unattributed)} unregistered attendees, ${percent(ratio(b.attendee_reg_overlap, b.registrations))} registered show-up and ${money(b.marketing_spend_inr)} spend.\nChannels ranked by cost per attributed attendee: ${ranking.map(c => `${c.name} ${money(c.marketing_spend_inr / c.attendees)}`).join('; ')}. ${baselineSource}`, '2025 baseline', null, ['workbook']);
    }
    if (campaigns.length) {
        return response(campaigns.map(c => {
            const metrics = campaignMetrics(c);
            const moneyOrMissing = value => value == null ? 'unavailable' : money(value);
            return `${c.name} (${c.status}, ${c.maturity}): ${c.kpi} ${metrics.actual == null ? 'unavailable' : fmt(metrics.actual)} vs ${fmt(metrics.target)} target. ${percent(metrics.completion)} registrations per start (${fmt(c.regs)} / ${fmt(c.starts)}). Spend ${moneyOrMissing(c.spend)} / ${money(c.budget)} full allocation; CPR ${moneyOrMissing(metrics.cpr)}. Recommendation: ${recommendation(c, context)}. ${decisionReason(c, context)}`;
        }).join('\n\n') + `\n${source} Pilot attribution does not establish causation.`, campaigns.map(c => c.name).join(' '), null, ['campaigns', 'scenario']);
    }
    if (/\b(bottleneck|drop.off|underperforming|weakest)\b/.test(query)) {
        if (!diagnosis) return response('No completed active acquisition pilot has a usable registration-start and net-registration pair. Record both measurements to compare completion rates.');
        const c = diagnosis.campaign;
        const comparison = diagnosis.compared > 1 ? `Lowest registrations per start among ${diagnosis.compared} comparable completed pilots` : 'Only one completed acquisition pilot has comparable registration measurements';
        return response(`${comparison}: ${c.name} at ${percent(diagnosis.completion)} (${fmt(c.regs)} registrations / ${fmt(c.starts)} starts). Recommendation: ${diagnosis.recommendation}. ${decisionReason(c, context)} Inspect the registration form and channel traffic before attributing the drop-off to a cause. ${source}`, c.name);
    }
    if (/\b(forecast|target|capacity|gap|conversion|show.up|walk.in|registrations needed)\b/.test(query)) {
        return response(`Plan: ${fmt(z.projectedRegs)} registrations × ${percent(state.rate)} assumed show-up + ${fmt(state.walkins)} expected walk-ins = ${fmt(z.unconstrainedRaw)} projected demand; ${fmt(z.forecastRaw)} forecast after capacity. Performance forecast: ${fmt(z.performance.forecastAttendees)} after capacity vs ${fmt(state.target)} target; ${fmt(z.performance.excessDemand)} above capacity. ${z.required === null ? 'A zero show-up rate makes a registration target unavailable.' : `${fmt(z.required)} registrations are required at the current assumptions.`} Immature pilots use planning fallbacks. ${source}`, '2026 forecast', null, ['campaigns', 'scenario']);
    }
    if (/\b(budget|spend|cost|cpr|cpa|money|allocation|allocate)\b/.test(query)) {
        return response(`Approved budget ${money(z.budget)}. Plan: ${money(state.baselineSpend)} repeat allocation + ${money(z.planned)} campaign allocations, with ${money(z.unallocatedBudget)} unallocated. Recorded campaign spend ${money(z.spent)} and approved budget less recorded spend ${money(z.budgetRemaining)}. Blended campaign CPR: ${z.cpr === null ? 'unavailable' : money(z.cpr)}. ${z.spendMissing ? `${z.spendMissing} campaign records are missing spend. ` : ''}${source}`, '2026 budget');
    }
    if (/\b(scale|stop|change|performance|diagnose|recommend|compare|prioritize|pilot)\b/.test(query)) {
        const active = state.campaigns.filter(c => c.status !== 'Archived');
        return response(active.length ? active.map(c => `${c.name}: ${recommendation(c, context)}. ${decisionReason(c, context)}`).join('\n') + `\n${source}` : 'No current campaigns are recorded.', '2026 campaign performance');
    }
    return response('I don’t have enough evidence or a supported calculation for that question. Try a named campaign, the registration funnel, a forecast, a 2025 channel or a task. The model-backed mode can handle broader questions when configured.', last || question, null, []);
}

const api = {initial, migrate, fmt, money, ratio, decision: recommendation, recommendation, decisionReason,
    decisionContext, decisionThresholds, campaignMetrics, pilotSignal, recordCampaignUpdate, measurementChanges,
    funnel, campaignFunnelSignal, bottleneck, budgetTransfer, campaignStatusChange, calendarDate, taskDeadline, taskStatus,
    savePilotWeek, pilotPace,
    performanceForecast, summary, alerts, analyst};
if(typeof module!=='undefined')module.exports=api;else root.Campus=api;
})(typeof window!=='undefined'?window:globalThis);
