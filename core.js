function lint(flow) {
  var out = [], states = flow.states || {}, names = Object.keys(states);
  if (!states[flow.start]) { out.push({ sev: 'high', rule: 'Start', msg: 'The start state "' + flow.start + '" does not exist.' }); return out; }
  var seen = {}, queue = [flow.start]; seen[flow.start] = true;
  while (queue.length) { var s = states[queue.shift()]; var targets = Object.keys(s.next || {}).map(function (k) { return s.next[k]; }).concat(s.fallback ? [s.fallback] : []); targets.forEach(function (t) { if (!states[t]) out.push({ sev: 'high', rule: 'Broken transition', msg: 'A transition points to "' + t + '", which does not exist.' }); else if (!seen[t]) { seen[t] = true; queue.push(t); } }); }
  names.forEach(function (n) {
    var s = states[n];
    if (!seen[n]) out.push({ sev: 'medium', rule: 'Unreachable', msg: 'State "' + n + '" can never be reached.' });
    if (!s.end && !Object.keys(s.next || {}).length && !s.fallback) out.push({ sev: 'high', rule: 'Dead end', msg: 'State "' + n + '" is not an end state and has no way out.' });
    if (!s.end && Object.keys(s.next || {}).length && !s.fallback) out.push({ sev: 'medium', rule: 'No fallback', msg: 'State "' + n + '" has no fallback for unexpected answers.' });
    Object.keys(s.next || {}).forEach(function (i) { if (!(flow.intents || {})[i]) out.push({ sev: 'medium', rule: 'Unknown intent', msg: 'State "' + n + '" uses intent "' + i + '", which has no trigger phrases.' }); });
  });
  return out;
}
function intentOf(flow, utterance) {
  var u = ' ' + String(utterance || '').toLowerCase().replace(/[^a-z0-9\s']/g, ' ') + ' ', best = null, bestLen = 0;
  Object.keys(flow.intents || {}).forEach(function (i) { flow.intents[i].forEach(function (k) { if (u.indexOf(' ' + k.toLowerCase() + ' ') > -1 && k.length > bestLen) { best = i; bestLen = k.length; } }); });
  return best;
}
function play(flow, test) {
  var state = flow.start, path = [state], fallbacks = 0, steps = 0;
  for (var i = 0; i < test.utterances.length && steps < 50; i++, steps++) {
    var s = flow.states[state]; if (!s || s.end) break;
    var intent = intentOf(flow, test.utterances[i]), next = intent && (s.next || {})[intent];
    if (!next) { fallbacks++; next = s.fallback; if (!next) { path.push('(stuck)'); return { path: path, end: null, fallbacks: fallbacks, stuck: true }; } }
    state = next; path.push(state);
  }
  var endState = flow.states[state] && flow.states[state].end ? state : null;
  return { path: path, end: endState, fallbacks: fallbacks, stuck: false };
}
function runTests(flow, tests) {
  return tests.map(function (t) { var r = play(flow, t); r.name = t.name; r.expect = t.expectEnd; r.pass = t.expectEnd ? r.end === t.expectEnd : !!r.end; return r; });
}
function run(inputs) {
  var flow, tests; try { flow = JSON.parse(inputs[0]); tests = JSON.parse(inputs[1] || '[]'); } catch (e) { return { error: 'Both inputs must be valid JSON: ' + e.message }; }
  if (!flow.states || !flow.start) return { error: 'The flow needs "start" and "states".' };
  var L = lint(flow), R = runTests(flow, Array.isArray(tests) ? tests : []);
  return {
    stats: [['structure problems', L.length], ['test calls', R.length], ['passed', R.filter(function (r) { return r.pass; }).length], ['fallbacks hit', R.reduce(function (a, r) { return a + r.fallbacks; }, 0)]],
    table: { head: ['Test call', 'Path', 'Ends in', 'Result'], rows: R.map(function (r) { return [r.name, r.path.join(' > '), r.end || 'no end state', r.pass ? 'pass' : 'FAIL' + (r.expect ? ' (wanted ' + r.expect + ')' : '')]; }) },
    items: L.map(function (x) { return { sev: x.sev, title: x.rule, text: x.msg }; }).concat(L.length ? [] : [{ sev: 'ok', title: 'Flow structure is sound', text: 'Every state is reachable and has a way out.' }])
  };
}
var SAMPLE_INPUTS = [
  JSON.stringify({ start: 'greet', intents: { book: ['book', 'appointment', 'schedule'], hours: ['hours', 'open', 'close'], human: ['human', 'person', 'agent'], yes: ['yes', 'yeah', 'sure'], no: ['no', 'nope'] }, states: {
    greet: { say: 'Hi, how can I help?', next: { book: 'ask_day', hours: 'hours', human: 'transfer' }, fallback: 'greet_retry' },
    greet_retry: { say: 'Sorry, I missed that. Booking or opening hours?', next: { book: 'ask_day', hours: 'hours', human: 'transfer' } },
    ask_day: { say: 'Which day suits you?', next: { yes: 'confirm' }, fallback: 'ask_day' },
    confirm: { say: 'You are booked. Anything else?', next: { no: 'bye', yes: 'greet' }, fallback: 'bye' },
    hours: { say: 'We are open nine to six.' },
    transfer: { say: 'Connecting you now.', end: true },
    bye: { say: 'Goodbye.', end: true },
    old_promo: { say: 'Ask about our offer.', next: { book: 'ask_day' }, fallback: 'bye' }
  } }, null, 1),
  JSON.stringify([
    { name: 'books an appointment', utterances: ['I want to book an appointment', 'yes Tuesday works', 'no thanks'], expectEnd: 'bye' },
    { name: 'asks for a person', utterances: ['let me talk to a person'], expectEnd: 'transfer' },
    { name: 'asks opening hours', utterances: ['what are your hours'], expectEnd: 'bye' },
    { name: 'mumbles twice', utterances: ['uh', 'hmm', 'book it'], expectEnd: 'bye' }
  ], null, 1)
];
