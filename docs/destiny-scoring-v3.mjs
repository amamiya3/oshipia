// Internal scoring module. Never expose raw idol answers to browsers.
const AXES=[{"id":"lead","weight":10},{"id":"listen","weight":8},{"id":"pace","weight":5},{"id":"humor","weight":7},{"id":"calm","weight":7},{"id":"welcome","weight":10},{"id":"natural","weight":6},{"id":"energy","weight":6},{"id":"empathy","weight":6},{"id":"vocal","weight":5},{"id":"dance","weight":5},{"id":"expression","weight":5},{"id":"crowd","weight":5},{"id":"growth","weight":5},{"id":"pace_support","weight":5},{"id":"talk_activity","weight":5}];
const TYPES=[{"id":"PULSE","axes":["energy","crowd","dance"]},{"id":"UNISON","axes":["pace","natural","calm"]},{"id":"ECHO","axes":["listen","empathy","humor"]},{"id":"DUET","axes":["lead","welcome"]},{"id":"CHORD","axes":["vocal","expression","talk_activity"]},{"id":"ENCORE","axes":["growth","pace_support"]}];
const valid=v=>Number.isInteger(v)&&v>=1&&v<=5;

// v3: positive needs only; normalize importance across preference domains.
// Missing positive preferences cannot inflate a candidate's score.
export function match(fan,idol){
 const answered=AXES.filter(a=>valid(fan[a.id]));
 const pairs=answered.filter(a=>valid(idol[a.id]));
 if(pairs.length<12)return null;
 const weight=a=>a.weight*((fan[a.id]-1)/4)**2;
 const fit=a=>valid(idol[a.id])&&fan[a.id]>1?Math.min(1,(idol[a.id]-1)/(fan[a.id]-1)):0;
 const denom=answered.reduce((s,a)=>s+weight(a),0);
 if(!denom)return null;
 const covered=pairs.reduce((s,a)=>s+weight(a),0);
 if(covered/denom<.8)return null;
 const score=100*answered.reduce((s,a)=>s+weight(a)*fit(a),0)/denom;
 const types=TYPES.flatMap(t=>{
 const rows=t.axes.map(id=>pairs.find(a=>a.id===id));
 if(rows.some(a=>!a))return [];
 // Equal axis weights within types; strong preference and actual strength both matter.
 const preference=rows.reduce((s,a)=>s+((fan[a.id]-1)/4)**2,0)/rows.length;
 const evidence=rows.reduce((s,a)=>s+((fan[a.id]-1)/4)**2*fit(a),0)/rows.length;
 return evidence>0?[{id:t.id,evidence,preference}]:[];
 }).sort((a,b)=>b.evidence-a.evidence||b.preference-a.preference||a.id.localeCompare(b.id));
 const reasons=pairs.filter(a=>fan[a.id]>=4&&idol[a.id]>=4).sort((a,b)=>weight(b)*fit(b)-weight(a)*fit(a)||a.id.localeCompare(b.id)).slice(0,3).map(a=>a.id);
 return {score,coverage:pairs.length,type:types[0]?.id??null,reasons,priorityFit:types[0]?.evidence??0};
}
export function rank(fan,candidates){
 return candidates.filter(c=>c.eligible===true).flatMap(c=>{const m=match(fan,c.answers);return m?[{id:c.id,...m}]:[]}).sort((a,b)=>b.score-a.score||b.priorityFit-a.priorityFit||b.coverage-a.coverage||String(a.id).localeCompare(String(b.id)));
}
// Equal evidence is genuinely ambiguous. Return a pool, not a fabricated winner.
// The caller can show equally suitable recommendations without exposing raw scores.
export function bestPool(fan,candidates){
 const rows=rank(fan,candidates);
 if(!rows.length)return [];
 const top=rows[0];
 return rows.filter(r=>Math.abs(r.score-top.score)<1e-9&&Math.abs(r.priorityFit-top.priorityFit)<1e-9&&r.coverage===top.coverage);
}
