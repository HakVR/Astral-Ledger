const { test } = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
require('../web/engine.js');
require('../web/rules.js');

function roll(opts, seq = [0]) {
  const saved = Math.random;
  let i = 0;
  try {
    Math.random = () => seq[i++ % seq.length];
    return rules('advancedRoll', opts);
  } finally {
    Math.random = saved;
  }
}

test('reroll once per die, then explode from the kept value', () => {
  const r = roll({expr:'d6+2', reroll:'1, 2', explode:true}, [0, .99, .2, .2]);
  assert.equal(r.total, 10);
  assert.equal(r.detail, '1d6 (1→6! + 2→2) + 2');
  assert.equal(roll({expr:'d6',reroll:'6',explode:true}, [.99, 0]).total, 1);
});
test('explosions are bounded even on constant maximum rolls', () => {
  assert.equal(roll({expr:'d1',explode:true}).total, 1);
  const r = roll({expr:'d6',explode:true}, [.99]);
  assert.equal(r.total, 21*6);
  assert.match(r.detail, /limit/);
});
test('critical variants and negative bonuses', () => {
  const crit = {expr:'2D6 + 3',crit:true};
  assert.equal(roll(crit).total, 7);
  assert.equal(roll({...crit,critRule:'max'}).total, 17);
  assert.equal(roll({...crit,critRule:'total'}).total, 10);
  assert.equal(roll({expr:'d4 − 3 - 2d8'}).total, -4);
  assert.equal(roll({expr:'-3'}).total, -3);
});
test('bad expressions or invalid face lists fail closed', () => {
  for (const expr of ['', 'd0','0d6','1001d6','d1000001','+','d6+', 'd6*d4','d6d4','9'.repeat(600)]) {
    assert.ok(roll({expr}).error, expr);
  }
  for (const reroll of ['1,,2','-1','0','1,2x','9999999']) {
    assert.ok(roll({expr:'d6',reroll}).error, reroll);
  }
});
test('defenses apply before temporary HP and track overflow', () => {
  const hit = (defense, amount = 13) => rules('impact',{amount,defense,hp:4,temp:3,max:6});
  assert.deepEqual(hit('resist'),{amount:6,fromTemp:3,lost:3,hpTemp:0,hpCur:1,overflow:0,massive:false});
  assert.deepEqual(hit('immune'),{amount:0,fromTemp:0,lost:0,hpTemp:3,hpCur:4,overflow:0,massive:false});
  assert.deepEqual(hit('normal'),{amount:13,fromTemp:3,lost:4,hpTemp:0,hpCur:0,overflow:6,massive:true});
  assert.equal(hit('vulnerable',6).massive,false);
  assert.equal(hit('vulnerable',7).overflow,7);
  assert.equal(hit('normal',-1).amount,0);
});
test('normal impact is consistent with existing damage', () => {
  for (const hp of [0,1,40]) for (const temp of [0,2,20]) for (const amount of [0,3,20,60]) {
    const input = {hp,temp,amount,max:40};
    const {amount:adjusted,overflow,massive,...actual} = rules('impact',input);
    assert.deepEqual(actual,rules('damage',input));
    assert.equal(adjusted,amount);
    assert.equal(actual.fromTemp + actual.lost + overflow, amount);
  }
});
