/* 内核与象解冒烟测试：node tools/verify.js */
global.window = {};
const path = require('path');
const root = path.join(__dirname, '..', 'app/src/main/assets/www');
require(path.join(root, 'data/jieqi.js'));
require(path.join(root, 'js/engine.js'));
require(path.join(root, 'js/patterns.js'));
require(path.join(root, 'js/analyze.js'));
const XS = window.XS, XSA = window.XSA;

let failed = 0;
function check(name, cond, extra) {
  if (cond) console.log('  ok  ' + name);
  else { failed++; console.log(' FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}

console.log('== 样盘 ==');
const pan = XS.qiPan({ date: { y: 2026, m: 12, d: 12, h: 22, min: 23 }, category: '通用', question: '测试' });
const sz = pan.cal.sizhu;
console.log('四柱', sz.year, sz.month, sz.day, sz.hour);
console.log('盘', pan.day + '日', pan.jiang + '将', pan.shi + '时', '旬空', pan.kong.join(''), '课体', pan.keti, pan.ketiSub);
console.log('四课', pan.sikeCells.map(c => c.gan + c.zhi).join(' '));
console.log('三传', pan.chuanRaw.join('→'));
check('四柱', sz.year === '丙午' && sz.month === '庚子' && sz.day === '庚申' && sz.hour === '丁亥', JSON.stringify(sz));
check('月建/月将/时', pan.jian === '子' && pan.jiang === '寅' && pan.shi === '亥', [pan.jian, pan.jiang, pan.shi].join(','));
check('旬空', pan.kong.join('') === '子丑', pan.kong.join(''));
check('四课', pan.sikeCells.map(c => c.gan + c.zhi).join(' ') === '癸亥 甲寅 癸亥 甲寅', pan.sikeCells.map(c => c.gan + c.zhi).join(' '));
// 庚申为八专日：有遥克时仍先取八专；此取法经 601 例古案三传回验
check('三传', pan.chuanRaw.join('→') === '丑→亥→亥', pan.chuanRaw.join('→'));
check('课体八专', pan.keti === '八专' && pan.ketiSub === '刚日顺三', pan.keti + '/' + pan.ketiSub);
const rep = XSA.analyze(pan, '通用');
check('象解生成', rep.sections.length >= 5 && !!rep.verdict && typeof rep.score === 'number', 'sections=' + rep.sections.length);
console.log('总断', rep.verdict.label, rep.score, '|', rep.headline);
console.log('节数', rep.sections.length, '首节', rep.sections[0].title);

console.log('== 五行长生（水土同宫） ==');
check('甲亥长生', XS.changsheng('甲', '亥') === '长生', XS.changsheng('甲', '亥'));
check('乙亥长生（不分阴阳）', XS.changsheng('乙', '亥') === '长生', XS.changsheng('乙', '亥'));
check('乙午死（旧十干长生为长生）', XS.changsheng('乙', '午') === '死', XS.changsheng('乙', '午'));
check('戊寅病（土随水）', XS.changsheng('戊', '寅') === '病', XS.changsheng('戊', '寅'));
check('己寅病（土随水）', XS.changsheng('己', '寅') === '病', XS.changsheng('己', '寅'));
check('庚巳长生', XS.changsheng('庚', '巳') === '长生', XS.changsheng('庚', '巳'));
check('辛子死', XS.changsheng('辛', '子') === '死', XS.changsheng('辛', '子'));
check('壬申长生', XS.changsheng('壬', '申') === '长生', XS.changsheng('壬', '申'));
check('癸申长生', XS.changsheng('癸', '申') === '长生', XS.changsheng('癸', '申'));
let csBad = 0;
for (const z of XS.ZHI) {
  if (XS.changsheng('戊', z) !== XS.changsheng('壬', z)) csBad++;
  if (XS.changsheng('己', z) !== XS.changsheng('癸', z)) csBad++;
}
check('土十二长生同水', csBad === 0, 'bad=' + csBad);

console.log('== 太岁神煞 ==');
const taiZhi = pan.taishui || pan.yearZhi;
const taiSha = (pan.shensha[taiZhi] || []).filter((s) => s.name === '太岁');
check('太岁本支入神煞', taiSha.length === 1 && taiSha[0].src === '年', taiZhi + ' ' + JSON.stringify(taiSha));
check('岁破对宫', (pan.shensha[XS.chong(taiZhi)] || []).some((s) => s.name === '岁破'));

console.log('== 三传格局 ==');
require(path.join(root, 'data/cases.js'));
const casePan = (id) => {
  const c = window.CASES.find((x) => x.id === id);
  return XS.qiPan({ manual: true, day: c.day, jiang: c.jiang, shi: c.shi, jian: c.jiang });
};
const geOf = (id) => XSA.chuanGe(casePan(id));
const g644 = geOf('sy:A:644');
check('644 轩盖', g644.some((g) => g.name === '轩盖（高盖）'), JSON.stringify(g644));
check('644 高盖反成三交', g644.some((g) => g.tone === 'warn' && /高盖反成三交/.test(g.note)), JSON.stringify(g644));
check('644 禄乘玄武入判', g644.some((g) => /禄乘玄武/.test(g.note)), JSON.stringify(g644));
const g203 = geOf('sy:A:203');
check('203 轩盖格成', g203.some((g) => g.name === '轩盖（高盖）' && g.tone === 'good'), JSON.stringify(g203));
check('203 禄不夺', g203.some((g) => /禄不夺/.test(g.note)), JSON.stringify(g203));
check('644 盘面文本带格', /(^|\n)格：轩盖（高盖）/.test(XSA.panToText(casePan('sy:A:644'))));
check('203 盘面文本带格', /(^|\n)格：轩盖（高盖）/.test(XSA.panToText(casePan('sy:A:203'))));
check('609 铸印', geOf('sy:A:609').some((g) => g.name === '铸印'), JSON.stringify(geOf('sy:A:609')));
check('480 卯戌巳非铸印（序不同）', !geOf('sy:A:480').some((g) => g.name === '铸印'), JSON.stringify(geOf('sy:A:480')));
const duanPan = { chuan: [{ zhi: '申', jiang: '' }, { zhi: '午', jiang: '' }, { zhi: '辰', jiang: '' }], dayGan: '甲', sikeCells: [], kong: [], jiangbu: { map: {} } };
check('断轮（申午辰）', XSA.chuanGe(duanPan).some((g) => g.name === '断轮'), JSON.stringify(XSA.chuanGe(duanPan)));
check('587 辰午申非断轮（登三天）', !geOf('sy:A:587').some((g) => g.name === '断轮'), JSON.stringify(geOf('sy:A:587')));
check('654 子卯午非轩盖（序不同）', !geOf('sy:A:654').some((g) => g.name === '轩盖（高盖）'), JSON.stringify(geOf('sy:A:654')));
check('399 润下', geOf('sy:A:399').some((g) => g.name === '润下'), JSON.stringify(geOf('sy:A:399')));
check('584 炎上', geOf('sy:A:584').some((g) => g.name === '炎上'), JSON.stringify(geOf('sy:A:584')));
check('700 曲直', geOf('sy:A:700').some((g) => g.name === '曲直'), JSON.stringify(geOf('sy:A:700')));
const congPan = XS.qiPan({ manual: true, day: '乙丑', jiang: '子', shi: '辰', jian: '子' });
check('从革（乙丑日子将辰时）', XSA.chuanGe(congPan).some((g) => g.name === '从革'), congPan.chuanRaw.join('') + ' ' + JSON.stringify(XSA.chuanGe(congPan)));
check('608 稼穑（土可重）', geOf('sy:A:608').some((g) => g.name === '稼穑'), JSON.stringify(geOf('sy:A:608')));
const sjPan = { chuan: [{ zhi: '子', jiang: '' }, { zhi: '午', jiang: '' }, { zhi: '酉', jiang: '' }], dayGan: '甲', sikeCells: [], kong: [], jiangbu: { map: {} } };
check('三交（子午酉）', XSA.chuanGe(sjPan).some((g) => g.name === '三交'), JSON.stringify(XSA.chuanGe(sjPan)));

console.log('== 古案三传回验 ==');
require(path.join(root, 'data/cases.js'));
let ok = 0, bad = 0;
const fails = [];
for (const c of window.CASES) {
  if (!c.ch || !c.day || !c.jiang || !c.shi) continue;
  const p = XS.qiPan({ manual: true, day: c.day, jiang: c.jiang, shi: c.shi, jian: c.jiang });
  const want = c.ch.replace(/[、，,\s]/g, '');
  const got = p.chuanRaw.join('');
  if (want === got) ok++;
  else { bad++; if (fails.length < 5) fails.push({ id: c.id, day: c.day, j: c.jiang, s: c.shi, want: want, got: got }); }
}
console.log('回验', ok + '/' + (ok + bad), '失败样例', JSON.stringify(fails));
check('601 例三传一致', bad === 0 && ok === 601, ok + '/' + (ok + bad));

console.log('== 十二门类 ==');
for (const cat of XSA.CATS) {
  const r = XSA.analyze(pan, cat.id);
  check('门类 ' + cat.id, r.sections.length >= 4, 'sections=' + r.sections.length);
}

console.log('== 古案手排 ==');
const c = window.CASES.find(x => x.ch && x.day && x.jiang && x.shi);
const mp = XS.qiPan({ manual: true, day: c.day, jiang: c.jiang, shi: c.shi, jian: c.jiang, category: c.cat, question: c.q });
console.log(c.id, c.day + '日', c.jiang + '将', c.shi + '时', '复盘', mp.chuanRaw.join('→'), '原案', c.ch);
console.log('签名', XSA.panSignature(mp), '文本长度', XSA.panToText(mp).length);
check('古案有盘', !!mp.tp && mp.chuan.length === 3);

console.log(failed ? '\nFAILED: ' + failed : '\nALL PASS');
process.exit(failed ? 1 : 0);
