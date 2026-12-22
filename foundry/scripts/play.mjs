// Ledger's optional actor tools. Keep formulas constrained before passing dice to Foundry.
const list = v => Array.isArray(v) ? v : [];
const txt = (v,n) => typeof v === 'string' ? v.slice(0,n) : '';
export function cleanPlay(d) {
  return {
    hpReduction: Number.isInteger(d?.hpReduction) ? Math.min(9999, Math.max(0,d.hpReduction)) : 0,
    injuries: list(d?.injuries).slice(0,50).map(x=>txt(x,160)).filter(Boolean),
    defenses: Object.fromEntries(Object.entries(d?.defenses || {}).filter(([k,v])=>/^[a-z][a-z -]{0,39}$/.test(k) && ['resist','immune','vulnerable'].includes(v)).slice(0,50)),
    critRule: ['max','total'].includes(d?.critRule) ? d.critRule : 'double',
    qr: list(d?.qr).slice(0,24).map(q=>({id:txt(q?.id,80), n:txt(q?.n,40), f:txt(q?.f,80), explode:q?.explode===true, reroll:txt(q?.reroll,80)})).filter(q=>q.f)
  };
}
export function defense(type,traits,custom) {
  if (!type) return 'normal';
  const has = key => new Set(traits?.[key]?.value || []).has(type);
  if (has('di')) return 'immune';
  if (has('dr') && has('dv')) return 'both';
  if (has('dr')) return 'resist';
  if (has('dv')) return 'vulnerable';
  return Object.hasOwn(custom,type) ? custom[type] : 'normal';
}
export function adjust(hp,amount,mode) {
  if (!Number.isSafeInteger(amount) || amount<1 || amount>99999) return null;
  const {value,max,temp}=hp;
  if (mode==='heal') return {value:Math.min(value+amount,max),temp,max};
  const taken = {immune:0,resist:Math.floor(amount/2),vulnerable:amount*2,both:Math.floor(amount/2)*2}[mode] ?? amount;
  return {value:Math.max(0,value-Math.max(0,taken-temp)),temp:Math.max(0,temp-taken),max};
}
export function equalHP(a,b) {
  return a && b && ['value','max','temp'].every(k=>Number.isSafeInteger(a[k]) && a[k]>=0 && a[k]===b[k]);
}
export function terms(expr,stats,crit) {
  const raw=expr.toUpperCase().replace(/\s+/g,'').replace(/−/g,'-');
  const parts=raw.match(/[+-]?(?:\d*D\d+|\d+|STR|DEX|CON|INT|WIS|CHA|PB|LVL)/g);
  if (!parts || parts.join('')!==raw || parts.length>30) throw Error('Invalid formula');
  let count=0;
  return parts.map((token,i)=>{
    if (i && !/^[+-]/.test(token)) throw Error('Missing operator');
    const sign=token.startsWith('-')?-1:1;
    const key=token.replace(/^[+-]/,'');
    const dice=key.match(/^(\d*)D(\d+)$/);
    if (!dice) {
      const value=stats[key] ?? Number(key);
      if (!Number.isSafeInteger(value) || Math.abs(value)>1000000) throw Error('Invalid modifier');
      return {key,value:value*sign};
    }
    const n=Number(dice[1]||1)*(crit==='double'?2:1), sides=Number(dice[2]);
    count+=n;
    if (!n || !sides || sides>1000000 || count>1000) throw Error('Invalid dice');
    return {sign,n,sides};
  });
}
export async function playRoll(q,stats,crit,draw) {
  if (q.f.length>80 || q.reroll.length>80 || (q.reroll.trim() && !/^\s*\d+(?:\s*,\s*\d+)*\s*$/.test(q.reroll))) throw Error('Invalid input');
  const parts=terms(q.f,stats,crit);
  const reroll=new Set(q.reroll.split(',').map(Number));
  let total=0, budget=4096;
  const detail=[];
  for(const t of parts) {
    if ('value' in t) {
      total+=t.value;
      detail.push(/^\d+$/.test(t.key)?String(t.value):t.key+' ('+t.value+')');
      continue;
    }
    let n=t.n;
    const rolls=[];
    const batch=async size=>{
      budget-=size;
      if (budget<0) throw Error('Too many dice');
      const values=await draw(size,t.sides);
      if (values.length!==size || values.some(v=>!Number.isInteger(v)||v<1||v>t.sides)) throw Error('Invalid roll');
      return values;
    };
    for(let depth=0;n && depth<=20;depth++) {
      const faces=await batch(n);
      const replace=faces.filter(v=>reroll.has(v)).length;
      const extra=replace?await batch(replace):[];
      let j=0; n=0;
      for(const raw of faces) {
        const v=reroll.has(raw)?extra[j++]:raw;
        if(q.explode && v===t.sides && v>1 && depth<20) n++;
        total+=t.sign*v;
        rolls.push((reroll.has(raw)?raw+'→':'')+v);
      }
    }
    detail.push((t.sign<0?'−':'')+t.n+'d'+t.sides+' ('+rolls.slice(0,40).join(', ')+(rolls.length>40?' …':'')+')');
    if (crit==='max') {
      const bonus=t.sign*t.n*t.sides;
      total+=bonus;
      detail.push('Max '+bonus);
    }
  }
  if (crit==='total') { total*=2; detail.push('×2 total'); }
  return {total,detail:detail.join(' · ')};
}
