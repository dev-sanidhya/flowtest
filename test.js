const T=require('../mktest.js')(__dirname);const {ctx}=T;
const flow=JSON.parse(ctx.SAMPLE_INPUTS[0]),tests=JSON.parse(ctx.SAMPLE_INPUTS[1]);
const L=ctx.lint(flow),has=(r,s)=>L.some(x=>x.rule===r&&x.msg.indexOf(s)>-1);
T.truthy('unreachable state found',has('Unreachable','old_promo'));
T.truthy('dead end found',has('Dead end','hours'));
T.truthy('missing fallback found',has('No fallback','greet_retry'));
T.eq('end states are not dead ends',L.some(x=>x.msg.indexOf('"bye"')>-1),false);
T.eq('reachable states are not flagged',L.some(x=>x.rule==='Unreachable'&&x.msg.indexOf('"confirm"')>-1),false);
T.eq('missing start',ctx.lint({start:'x',states:{a:{end:true}}})[0].rule,'Start');
T.truthy('broken transition',ctx.lint({start:'a',intents:{y:['y']},states:{a:{next:{y:'ghost'},fallback:'a'}}}).some(x=>x.rule==='Broken transition'));
T.truthy('unknown intent',ctx.lint({start:'a',intents:{},states:{a:{next:{y:'b'},fallback:'b'},b:{end:true}}}).some(x=>x.rule==='Unknown intent'));
T.eq('a sound flow has no problems',ctx.lint({start:'a',intents:{y:['yes']},states:{a:{next:{y:'b'},fallback:'b'},b:{end:true}}}).length,0);
// intents
T.eq('intent by trigger phrase',ctx.intentOf(flow,'I want to book an appointment'),'book');
T.eq('longest phrase wins',ctx.intentOf({intents:{a:['book'],b:['book now']}},'please book now'),'b');
T.eq('whole words only',ctx.intentOf({intents:{no:['no']}},'I know that'),null);
T.eq('no match',ctx.intentOf(flow,'banana'),null);
// playing calls
let r=ctx.play(flow,tests[0]);
T.eq('booking call path',r.path,['greet','ask_day','confirm','bye']);T.eq('booking ends in bye',r.end,'bye');T.eq('no fallbacks',r.fallbacks,0);
r=ctx.play(flow,tests[1]);T.eq('human request transfers',r.end,'transfer');
r=ctx.play(flow,tests[2]);T.eq('hours call stops at a dead end',r.end,null);T.eq('path ends at hours',r.path[r.path.length-1],'hours');
r=ctx.play(flow,tests[3]);T.eq('fallbacks counted',r.fallbacks,2);T.eq('second mumble gets stuck: greet_retry has no fallback',r.path,['greet','greet_retry','(stuck)']);T.eq('stuck flagged',r.stuck,true);
// stuck without fallback
r=ctx.play({start:'a',intents:{},states:{a:{next:{}}}},{utterances:['hello']});
T.eq('stuck call is reported',r.stuck,true);
// results
const R=ctx.runTests(flow,tests);
T.eq('first test passes',R[0].pass,true);T.eq('transfer test passes',R[1].pass,true);T.eq('hours test fails',R[2].pass,false);T.eq('mumbling test fails',R[3].pass,false);
T.eq('test without expectEnd passes if it ends',ctx.runTests(flow,[{name:'x',utterances:['person']}])[0].pass,true);
const out=ctx.run(ctx.SAMPLE_INPUTS);T.eq('four stats',out.stats.length,4);T.eq('two of four pass',out.stats[2][1],2);T.eq('two fallbacks hit',out.stats[3][1],2);
T.eq('table row per test',out.table.rows.length,4);T.truthy('failures marked',out.table.rows[2][3].indexOf('FAIL')===0);
T.eq('sound flow says so',ctx.run([JSON.stringify({start:'a',intents:{},states:{a:{end:true}}}),'[]']).items[0].sev,'ok');
T.truthy('bad json',ctx.run(['{x','[]']).error.indexOf('valid JSON')>-1);T.truthy('missing start',ctx.run(['{}','[]']).error.indexOf('start')>-1);
T.done();
