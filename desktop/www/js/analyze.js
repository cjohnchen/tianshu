/* 大六壬·玄枢 —— 离线象解
 * 以传统课体、四课三传、天将、神煞、旺衰、年命为据，生成结构化象解。
 * 只作传统文化参考，不作医疗、法律、投资等现实决策依据。
 */
(function (root) {
  'use strict';
  const XS = root.XS;
  const ZHI = XS.ZHI;

  const CATS = [
    { id: '通用', icon: '玄', hint: '总论盘面' },
    { id: '终身', icon: '命', hint: '一生格局、命途' },
    { id: '财运', icon: '财', hint: '求财、经营、回款' },
    { id: '婚姻', icon: '缘', hint: '感情、婚配、复合' },
    { id: '疾病', icon: '医', hint: '病势、医药、调养' },
    { id: '功名', icon: '仕', hint: '升迁、职位、功名' },
    { id: '前程', icon: '程', hint: '前途、事业、方向' },
    { id: '考试', icon: '文', hint: '考试、文书、录取' },
    { id: '出行', icon: '行', hint: '出行、行人、消息' },
    { id: '失物', icon: '寻', hint: '失物、走失、寻人' },
    { id: '官讼', icon: '讼', hint: '诉讼、纠纷、是非' },
    { id: '家宅', icon: '宅', hint: '家宅、搬迁、安居' },
    { id: '胎产', icon: '胎', hint: '胎孕、生产' },
    { id: '天时', icon: '天', hint: '天气、时令' }
  ];

  const JIANG_MEAN = {
    贵人: '尊长、提携、贵气；临事多有人相助，也主倚靠。',
    螣蛇: '虚惊、缠绕、反复；主心神不宁、事有牵连。',
    朱雀: '文书、口舌、消息；主言语、信件、考试文牍。',
    六合: '和合、中介、成双；主合作、婚恋、撮合。',
    勾陈: '牵连、迟滞、官讼；主纠缠、旧事、田土。',
    青龙: '喜庆、财帛、正途；主升迁、进财、吉庆。',
    天空: '虚诈、落空、不实；主约而不定、言而无信。',
    白虎: '急迫、伤病、威权；主压力、竞争、刑伤。',
    太常: '衣食、礼仪、日常；主平稳、供给、宴乐。',
    玄武: '暗昧、盗失、隐情；主隐瞒、遗失、私情。',
    太阴: '阴私、内助、暗助；主幕后、女性、隐私。',
    天后: '恩泽、妇人、护佑；主柔和、照顾、婚孕。'
  };

  const KEY_SHA = ['贵人', '驿马', '天马', '丁马', '桃花', '日禄', '羊刃', '文昌', '天医', '生气', '死气', '死神', '墓神', '丧门', '吊客', '病符', '太岁', '岁破', '月破', '旬空', '胎神', '血支', '血忌', '华盖', '将星', '劫煞', '亡神', '孤辰', '寡宿', '天喜', '天赦', '闭口'];

  const CAT_LEI = {
    终身: { lq: ['官鬼', '妻财', '子孙'], jiang: ['贵人', '青龙'], sha: ['日禄', '文昌', '天喜'] },
    财运: { lq: ['妻财'], jiang: ['青龙', '太常'], sha: ['驿马', '日禄'] },
    婚姻: { lq: [], jiang: ['六合', '天后', '太阴'], sha: ['桃花', '天喜'] },
    疾病: { lq: ['官鬼'], jiang: ['白虎', '天空'], sha: ['天医', '生气', '死气', '死神', '墓神', '病符'] },
    功名: { lq: ['官鬼', '父母'], jiang: ['青龙', '贵人'], sha: ['驿马', '日禄', '文昌'] },
    前程: { lq: ['官鬼', '父母', '妻财'], jiang: ['青龙', '贵人'], sha: ['驿马', '天马', '日禄', '文昌'] },
    考试: { lq: ['父母', '官鬼'], jiang: ['朱雀', '贵人'], sha: ['文昌', '驿马', '日禄'] },
    出行: { lq: [], jiang: ['青龙', '白虎', '玄武'], sha: ['驿马', '天马', '丁马'] },
    失物: { lq: ['妻财', '父母'], jiang: ['玄武', '天空'], sha: ['旬空', '闭口'] },
    官讼: { lq: ['官鬼', '父母'], jiang: ['勾陈', '白虎', '朱雀'], sha: ['岁破', '月破', '羊刃'] },
    家宅: { lq: ['父母', '子孙'], jiang: ['青龙', '白虎', '螣蛇'], sha: ['月破', '丧门', '吊客', '病符', '天喜'] },
    胎产: { lq: ['子孙'], jiang: ['天后', '六合'], sha: ['胎神', '血支', '血忌', '生气'] },
    天时: { lq: [], jiang: ['玄武', '天后', '朱雀'], sha: [] }
  };

  const CAT_DISCLAIMER = {
    终身: '传统象义只作文化参考，人生走向仍取决于现实选择与长期行动，不宜以一盘定终身。',
    前程: '传统象义只作文化参考，职业与学业决策请结合现实条件、能力与机会。',
    疾病: '传统象义只作文化参考，不构成诊断或用药建议；如有不适，请及时就医并以临床诊断为准。',
    官讼: '传统象义只作文化参考，不构成法律意见；涉及诉讼请咨询专业律师。',
    财运: '传统象义只作文化参考，不构成投资建议；财务决策请独立判断。',
    胎产: '传统象义只作文化参考，不构成医疗建议；孕期与生产请遵从医嘱。',
    婚姻: '传统象义只作文化参考，现实关系仍需双方沟通与选择。',
    失物: '传统象义只作文化参考，不替代实际寻找与报警处理。'
  };

  const posRank = { '初传': 0, '中传': 1, '末传': 2 };

  /* ---------------- 课体课格细读 ---------------- */
  const TIER_LABEL = { strong: '强课体', weak: '弱课体', look: '景观课体', method: '取传课体', 'ge-chuan': '传格', 'ge-kong': '空墓鬼格', 'ge-lu': '禄马贵格', 'ge-jiang': '神将格', 'ge-gz': '干支格', 'bifa-struct': '毕法·结构', 'bifa-sha': '毕法·神煞', 'bifa-li': '毕法·理气' };
  const STRONG_STRUCT = ['伏吟', '间传', '独足', '返吟', '顾祖', '闭口', '涉害', '极阴'];
  const STRONG_MEN = ['铸印', '昴星', '别责', '斩关'];
  const WEAK_14 = ['天网', '天网自裹', '弹射', '玄胎', '比用', '盘珠', '周遍', '无禄', '遥克', '登三天', '三交', '三奇', '三阳', '赘婿'];
  function tierLabelOf(t) { return TIER_LABEL[t] || t || '课格'; }
  function canonReadName(name) {
    const n = String(name || '');
    if (n.indexOf('间传') === 0) return '间传';
    if (n === '比用') return '知一';
    if (n === '高盖') return '轩盖（高盖）';
    if (n === '前后引从') return '引从';
    return n;
  }
  function readTierOf(name, entry) {
    const n = canonReadName(entry && entry.n ? entry.n : name);
    if (STRONG_MEN.indexOf(n) >= 0) return '强课体·义随门（先定门义再压，不压吉凶）';
    if (STRONG_STRUCT.indexOf(n) >= 0) return '强课体·结构义不变（压结构不压吉凶）';
    if (WEAK_14.indexOf(n) >= 0) return '弱课体（只作提示，一句带过，不压用神）';
    const e = entry !== undefined ? entry : ((root.XSP && root.XSP.lookup) ? root.XSP.lookup(name) : null);
    const t = e ? e.t : '';
    if (t === 'strong') return '强课体·结构义不变（压结构不压吉凶）';
    if (t === 'weak') return '弱课体（只作提示，一句带过，不压用神）';
    if (t === 'method') return '取传路径（只定取传，不是强课体）';
    if (t === 'look') return '景观课体（只作结构参考，不单独定成败）';
    if (t === 'ge-chuan') return '传格（结构层，压结构不压吉凶）';
    if (t === 'ge-kong') return '空墓鬼格（象位层，按本盘空／墓／鬼改口）';
    if (t === 'ge-lu') return '禄马贵格（象位层，空则减力）';
    if (t === 'ge-jiang') return '神将格（天将层，按所临位读）';
    if (t === 'ge-gz') return '干支格（干支关系层）';
    if (t === 'bifa-struct') return '毕法·结构（与课体同表查，只压结构不压吉凶）';
    if (t === 'bifa-sha') return '毕法·神煞位（落到神煞位按门读）';
    if (t === 'bifa-li') return '毕法·理气（只在取不取层用，不进判词）';
    return '课格';
  }
  function keTiGeDetail(pan) {
    const out = [];
    const seen = Object.create(null);
    const XSPx = root.XSP;
    function addDetail(name, kind, extraNote, fallback) {
      if (!name) return;
      const e = (XSPx && XSPx.lookup) ? XSPx.lookup(name) : null;
      const keys = [name, e && e.n, e && e.x].filter(Boolean);
      if (keys.some((k) => seen[k])) return;
      keys.forEach((k) => { seen[k] = 1; });
      out.push({
        kind: kind,
        name: name,
        nameCanon: e ? e.n : name,
        tier: e ? e.t : '',
        tierLabel: e ? tierLabelOf(e.t) : '课格',
        readTier: readTierOf(name, e),
        cond: e ? e.c : '',
        read: e ? e.r : '',
        note: extraNote || '',
        src: e ? ((e.s || '判据库') + (e.i ? '·第' + e.i + '法' : '')) : (fallback || '')
      });
    }
    if (pan.keti) addDetail(pan.keti, 'keti', pan.ketiSub || '', '课经');
    const ketiCanon = pan.keti ? canonReadName((XSPx && XSPx.lookup && XSPx.lookup(pan.keti) ? XSPx.lookup(pan.keti).n : pan.keti)) : '';
    let det = [];
    try { if (XSPx && XSPx.detect) det = XSPx.detect(pan) || []; } catch (e) {}
    det.forEach((g) => {
      if (pan.keti && canonReadName(g.name) === ketiCanon) return;
      addDetail(g.name, 'ge', g.note || '', '判据库');
    });
    const prio = { strong: 0, method: 1, 'ge-chuan': 2, 'bifa-struct': 3, weak: 4, 'ge-kong': 5, 'ge-lu': 6, look: 7, 'ge-jiang': 8, 'ge-gz': 9, 'bifa-sha': 10, 'bifa-li': 11 };
    const head = out.filter((d) => d.kind === 'keti');
    const rest = out.filter((d) => d.kind !== 'keti').sort((a, b) => (prio[a.tier] == null ? 99 : prio[a.tier]) - (prio[b.tier] == null ? 99 : prio[b.tier]));
    return head.concat(rest);
  }
  function keTiGeSection(pan) {
    const details = keTiGeDetail(pan);
    const lines = [];
    const ch = pan.chuan || [];
    const g0 = pan.sikeCells && pan.sikeCells[0];
    const z0 = pan.sikeCells && pan.sikeCells[2];
    function cellTxt(c) {
      if (!c) return '—';
      return (c.gan || '') + c.zhi + (c.kong ? '(空)' : '') + (c.cs === '墓' ? '(墓)' : '') + (c.jiang ? '乘' + c.jiang : '');
    }
    lines.push({
      label: '盘面校验',
      text: '三传' + ch.map(cellTxt).join('→') +
        '；干上' + cellTxt(g0) + '；支上' + cellTxt(z0) +
        (pan.benming && pan.benming.shang ? '；本命上' + cellTxt(pan.benming.shang) : '') +
        (pan.xingnian && pan.xingnian.shang ? '；行年上' + cellTxt(pan.xingnian.shang) : '') +
        '。逐格细读先落这些盘面事实，再查空／墓／破／冲／乘将／临位／生克哪一样改写。',
      tone: ''
    });
    details.forEach((d) => {
      const label = d.kind === 'keti' ? '课体' : '格·' + d.name;
      let text = '档位：' + d.readTier + '｜触发：' + (d.cond || '—') + '｜字面：' + (d.read || '—');
      if (d.note) text += '｜本课注：' + d.note;
      text += '｜本课读作：写清本盘怎么落、被什么改写；接不上本门第一读写「未用」';
      lines.push({ label: label, text: text, tone: '' });
    });
    if (!details.length) lines.push({ label: '课体课格', text: '盘面未识出课体课格，仍须按课体行核对。', tone: '' });
    return section('课体课格', '体', lines, '课体名是名词，不是判词：先读字面（原始判据），再落到本盘写「本课读作」，点出改写它的那一样；强课体压结构不压吉凶，义随门（铸印／昴星／别责／斩关）先定门义再压，弱课体只提示，盘上有但接不上本门第一读写「未用」。');
  }

  /* ---------------- 流派取法标注 ---------------- */
  const GUI_REN_VERSE = '甲戊庚牛羊，乙己鼠猴乡，丙丁猪鸡位，壬癸蛇兔藏，六辛逢马虎';
  const SEASON_MONTH_WX = { 辰: '木', 未: '火', 戌: '金', 丑: '水' };
  const SCHOOL_SHORT = '涉害按孟仲季取用｜天乙贵人「' + GUI_REN_VERSE + '」｜五行长生水土同宫、不分阴阳顺行｜胎神从五行派（火土同宫，戊己胎子）｜四季月旺衰两派并记｜墓从五行墓（十干墓仅对照不作断）';
  function wxStateByMonth(dayWx, monthWx) {
    if (!dayWx || !monthWx) return '';
    if (dayWx === monthWx) return '旺';
    if (XS.SHENG[monthWx] === dayWx) return '相';
    if (XS.SHENG[dayWx] === monthWx) return '休';
    if (XS.KE[dayWx] === monthWx) return '囚';
    return '死';
  }
  function schoolShort(pan) {
    let s = SCHOOL_SHORT;
    if (pan && SEASON_MONTH_WX[pan.jian]) {
      const dw = XS.WX_G[pan.dayGan] || (pan.wangshuai && pan.wangshuai.dayWx) || '';
      const monthSchool = (pan.wangshuai && pan.wangshuai.state) || wxStateByMonth(dw, XS.WX_Z[pan.jian]);
      const seasonState = wxStateByMonth(dw, SEASON_MONTH_WX[pan.jian]);
      s += '｜本月' + pan.jian + '月（四季月）：季节派' + SEASON_MONTH_WX[pan.jian] + '旺、日干' + seasonState +
        '／月建派土旺、日干' + monthSchool + '（两派并记）';
    } else if (pan && pan.jian) {
      s += '｜本月' + pan.jian + '月非四季月，旺衰两派一致（日干' + ((pan.wangshuai && pan.wangshuai.state) || '') + '）';
    }
    return s;
  }
  function schoolNote(pan) {
    const lines = [];
    lines.push('流派取法：');
    lines.push('1. 涉害取用：按孟仲季取用——孟深、仲浅、季休；同深取见机／察微。');
    lines.push('2. 天乙贵人：口诀「' + GUI_REN_VERSE + '」。');
    lines.push('3. 五行长生：水土同宫（土起申），不分阴阳、一律顺行；胎神用五行派火土同宫（甲乙酉、丙丁戊己子、庚辛卯、壬癸午，戊己胎子），十干派（阴干逆行）只作括号对照，不作断；除日禄外，不以十干派断长生、墓、死、绝、胎神；墓只认五行墓（金丑、木未、水辰、火土戌），十干墓（阴干逆行，如辛辰、乙戌）仅作括号对照，不作断。');
    if (pan && SEASON_MONTH_WX[pan.jian]) {
      const dw = XS.WX_G[pan.dayGan] || (pan.wangshuai && pan.wangshuai.dayWx) || '';
      const monthState = (pan.wangshuai && pan.wangshuai.state) || wxStateByMonth(dw, XS.WX_Z[pan.jian]);
      lines.push('4. 四季月旺衰两派并记：本月' + pan.jian + '月为四季月——季节派' + SEASON_MONTH_WX[pan.jian] +
        '旺、日干' + wxStateByMonth(dw, SEASON_MONTH_WX[pan.jian]) + '；月建派土旺、日干' + monthState +
        '。主表按季节派；断语须并写「季节派：＿｜月建派：＿」，两派相反而无原文可据时只调力度、不翻成败。');
    } else {
      lines.push('4. 四季月旺衰两派并记：辰戌丑未月（含土旺月）季节派（辰木旺／未火旺／戌金旺／丑水旺、土不单令）与月建派（辰戌丑未土当令）并写；本月' +
        (pan && pan.jian ? pan.jian + '月' : '') + '非四季月，两派一致' +
        (pan && pan.wangshuai && pan.wangshuai.state ? '（日干' + pan.wangshuai.state + '）' : '') + '。');
    }
    return lines.join('\n');
  }

  function uniq(arr) { return [...new Set(arr)]; }
  function txt(c) {
    return (c.gan || '') + c.zhi + (c.jiang ? '乘' + c.jiang : '') + (c.lq ? '·' + c.lq : '');
  }
  function relToDay(pan, zhi) {
    const dw = XS.WX_G[pan.dayGan], zw = XS.WX_Z[zhi];
    if (dw === zw) return { key: '比和', lq: '兄弟', text: '比和' };
    if (XS.SHENG[zw] === dw) return { key: '生我', lq: '父母', text: '生我' };
    if (XS.SHENG[dw] === zw) return { key: '我生', lq: '子孙', text: '我生（泄）' };
    if (XS.KE[zw] === dw) return { key: '克我', lq: '官鬼', text: '克我' };
    return { key: '我克', lq: '妻财', text: '我克（财）' };
  }
  function toneOfJiang(j) {
    if (XS.JIANG_GOOD[j]) return 'good';
    if (XS.JIANG_BAD[j]) return 'warn';
    return '';
  }
  function cellFlags(pan, c) {
    const flags = [];
    const rel = relToDay(pan, c.zhi);
    if (c.kong) flags.push('旬空');
    if (rel.key === '克我') flags.push('克干');
    if (rel.key === '生我') flags.push('生干');
    if (rel.key === '我生') flags.push('脱气');
    if (c.cs === '墓') flags.push('入墓');
    if (c.cs === '长生' || c.cs === '帝旺' || c.cs === '临官') flags.push(c.cs);
    return flags;
  }
  function cellLine(pan, c, pos) {
    const rel = relToDay(pan, c.zhi);
    const flags = cellFlags(pan, c);
    const seg = [];
    seg.push(`${pos}见 ${txt(c)}`);
    seg.push(`（${rel.text}${flags.length ? '，' + flags.join('、') : ''}）`);
    if (c.jiang && JIANG_MEAN[c.jiang]) seg.push(JIANG_MEAN[c.jiang]);
    return { text: seg.join(''), pos, c, tone: c.kong ? 'warn' : toneOfJiang(c.jiang) };
  }
  function findCells(pan, pred) {
    const out = [];
    pan.sikeCells.forEach((c, i) => { if (pred(c)) out.push({ c, pos: ['干上', '干阴', '支上', '支阴'][i] }); });
    pan.chuan.forEach((c) => { if (pred(c)) out.push({ c, pos: c.label }); });
    if (pan.benming && pan.benming.shang && pred(pan.benming.shang)) out.push({ c: pan.benming.shang, pos: '本命上' });
    if (pan.xingnian && pan.xingnian.shang && pred(pan.xingnian.shang)) out.push({ c: pan.xingnian.shang, pos: '行年上' });
    const seen = new Set();
    return out.filter((x) => {
      const k = x.pos + x.c.zhi;
      if (seen.has(k)) return false;
      seen.add(k); return true;
    });
  }
  function findJiang(pan, names) {
    return findCells(pan, (c) => names.includes(c.jiang));
  }
  function findShaCells(pan, names) {
    return findCells(pan, (c) => (c.sha || []).some((s) => names.includes(s.name)));
  }
  function shaNames(c) {
    const seen = new Set();
    return (c.sha || []).filter((s) => {
      if (!KEY_SHA.includes(s.name)) return false;
      if (seen.has(s.name)) return false;
      seen.add(s.name); return true;
    }).map((s) => s.name + '(' + s.src + ')');
  }
  function sanchuanPattern(pan) {
    const [a, b, c] = pan.chuan.map((x) => x.zhi);
    const wx = [a, b, c].map((z) => XS.WX_Z[z]);
    const idx = [a, b, c].map((z) => XS.zi(z));
    const step1 = (idx[1] - idx[0] + 12) % 12;
    const step2 = (idx[2] - idx[1] + 12) % 12;
    const res = [];
    if (xsheng(wx[0], wx[1]) && xsheng(wx[1], wx[2])) res.push({ name: '三传递生', text: '初生中、中生末，事有源流，层层相续，主得人助、渐入佳境。', tone: 'good' });
    if (xsheng(wx[2], wx[1]) && xsheng(wx[1], wx[0])) res.push({ name: '三传递生（逆）', text: '末生中、中生初，事从根起，后力回护，主晚成或后得。', tone: 'good' });
    if (xke(wx[0], wx[1]) && xke(wx[1], wx[2])) res.push({ name: '三传递克', text: '初克中、中克末，环节相制，事多阻滞，宜防内耗与反复。', tone: 'warn' });
    if (xke(wx[2], wx[1]) && xke(wx[1], wx[0])) res.push({ name: '三传递克（逆）', text: '末克中、中克初，压力从后返前，主后段反制前段。', tone: 'warn' });
    const labels = [];
    if (step1 === 1 && step2 === 1) labels.push({ name: '进茹', text: '三传顺连而进，事势向前，宜顺势推进。', tone: 'good' });
    if (step1 === 11 && step2 === 11) labels.push({ name: '退茹', text: '三传逆连而退，事势回撤，宜守成或另图。', tone: 'warn' });
    if (!(step1 === 1 && step2 === 1) && !(step1 === 11 && step2 === 11) && step1 !== 0 && step2 !== 0) {
      labels.push({ name: '间传', text: '三传之间有间隔，事有转折，不是一线直下。', tone: '' });
    }
    if (a === b && b === c) labels.push({ name: '三传伏吟', text: '三传同一字，事多原地打转，宜静守待时。', tone: 'warn' });
    if (b === c && a !== b) labels.push({ name: '中末同传', text: '中末同字，过程与结果同归一处，后段力量集中。', tone: '' });
    return res.concat(labels);
  }
  function chuanGe(pan) {
    const z = pan.chuan.map((x) => x.zhi);
    const earth = ['辰', '戌', '丑', '未'];
    const uniq3 = new Set(z).size === 3;
    const seq = z.join('');
    const has = (arr) => arr.every((x) => z.includes(x));
    const out = [];
    if (uniq3 || z.every((x) => earth.includes(x))) {
      if (seq === '午卯子') {
        const lu = XS.LU[pan.dayGan];
        const luJiang = (pan.jiangbu && pan.jiangbu.map[lu]) || '';
        const cells = pan.sikeCells || [];
        const kong = pan.kong || [];
        const bad = [];
        if (!cells[0] || cells[0].kong) bad.push('干上旬空');
        if (kong.includes(lu)) bad.push('禄空');
        const luCell = [cells[0], cells[2]].find((c) => c && c.zhi === lu);
        if (luCell && (luJiang === '玄武' || luJiang === '天空')) bad.push('禄乘' + luJiang);
        const c1 = pan.chuan[0];
        if (c1 && (c1.jiang === '玄武' || c1.jiang === '天空')) bad.push('发用乘' + c1.jiang);
        out.push({
          name: '轩盖（高盖）',
          tier: 'look',
          tone: bad.length ? 'warn' : 'good',
          note: bad.length ? '高盖反成三交：' + bad.join('、') : '禄不夺·干上不空·发用不乘玄空'
        });
      }
      if (seq === '巳戌卯') out.push({ name: '铸印', tier: 'strong', tone: '', note: '巳炉·戌印·卯模' });
      if (seq === '申午辰') out.push({ name: '断轮', tier: 'look', tone: '', note: '轮转改任' });
      const sanhe = [
        [['申', '子', '辰'], '润下', '水'],
        [['寅', '午', '戌'], '炎上', '火'],
        [['亥', '卯', '未'], '曲直', '木'],
        [['巳', '酉', '丑'], '从革', '金']
      ];
      sanhe.forEach(([arr, name, wx]) => {
        if (has(arr)) out.push({ name: name, tier: 'ge-chuan', tone: '', note: '三合' + wx + '局' });
      });
      if (z.every((x) => ['辰', '戌', '丑', '未'].includes(x))) out.push({ name: '稼穑', tier: 'ge-chuan', tone: '', note: '三传皆土' });
      if (!out.some((g) => g.name.indexOf('轩盖') === 0) && z.every((x) => ['子', '午', '卯', '酉'].includes(x))) {
        out.push({ name: '三交', tier: 'weak', tone: '', note: '三传皆四正，事多交缠' });
      }
    }
    const XSPx = root.XSP || (typeof XSP !== 'undefined' ? XSP : null);
    if (XSPx && XSPx.detect) {
      const PRI = { strong: 0, method: 1, 'ge-chuan': 2, 'bifa-struct': 3, weak: 4, 'ge-kong': 5, 'ge-lu': 6, look: 7, 'ge-jiang': 8, 'ge-gz': 9, 'bifa-sha': 10, 'bifa-li': 11 };
      try {
        XSPx.detect(pan)
          .filter((g) => !out.some((x) => x.name === g.name))
          .sort((x, y) => (PRI[x.tier] == null ? 99 : PRI[x.tier]) - (PRI[y.tier] == null ? 99 : PRI[y.tier]))
          .slice(0, 16)
          .forEach((g) => out.push(g));
      } catch (e) {}
    }
    return out;
  }
  function xsheng(a, b) { return XS.SHENG[a] === b; }
  function xke(a, b) { return XS.KE[a] === b; }

  function passScore(pan, cat) {
    const factors = [];
    const add = (name, delta, why) => { if (delta) factors.push({ name, delta, why }); };
    const gu = pan.sikeCells[0], zhi = pan.sikeCells[2];
    const dg = XS.WX_G[pan.dayGan];
    const relG = relToDay(pan, gu.zhi), relZ = relToDay(pan, zhi.zhi);
    const w = {
      '克我': -2.5, '我克': -0.5, '生我': 2.0, '我生': -1.0, '比和': 0.5
    };
    add('干上', w[relG.key], '日干' + pan.dayGan + '与干上' + gu.zhi + '：' + relG.text);
    add('支上', { '克我': -1.5, '我克': 0.5, '生我': 1.5, '我生': -0.5, '比和': 0.5 }[relZ.key], '日支' + pan.dayZhi + '与支上' + zhi.zhi + '：' + relZ.text);

    const last = pan.chuan[2];
    add('末传', { '克我': -1.5, '我克': 0.5, '生我': 1.5, '我生': -0.5, '比和': 0.3 }[relToDay(pan, last.zhi).key], '末传' + last.zhi + '为结果位：' + relToDay(pan, last.zhi).text);
    if (last.kong) add('末传空', -1.0, '末传旬空，后段易虚，宜留余地');

    const pat = sanchuanPattern(pan);
    if (pat.some((p) => p.name === '三传递生')) add('递生', 1.5, '三传递生，事有源流');
    if (pat.some((p) => p.name === '三传递克')) add('递克', -1.5, '三传递克，环节相制');
    if (pat.some((p) => p.name === '进茹')) add('进茹', 0.6, '三传进茹，事势向前');
    if (pat.some((p) => p.name === '退茹')) add('退茹', -0.6, '三传退茹，事势回撤');

    let good = 0, bad = 0;
    const jiangCells = pan.sikeCells.concat(pan.chuan);
    for (const c of jiangCells) {
      if (XS.JIANG_GOOD[c.jiang]) good++;
      if (XS.JIANG_BAD[c.jiang]) bad++;
    }
    if (good) add('吉将', Math.min(1.6, good * 0.4), '四课三传见吉将 ' + good + ' 处');
    if (bad) add('凶将', -Math.min(1.6, bad * 0.4), '四课三传见凶将 ' + bad + ' 处');

    for (const key of ['ming', 'nian']) {
      const m = key === 'ming' ? pan.benming : pan.xingnian;
      if (m && m.shang) {
        const r = relToDay(pan, m.shang.zhi);
        if (r.key === '克我') add(key === 'ming' ? '命上' : '年上', -1.5, (key === 'ming' ? '本命' : '行年') + '上神克日干');
        else if (r.key === '生我') add(key === 'ming' ? '命上' : '年上', 1.0, (key === 'ming' ? '本命' : '行年') + '上神生日干');
        if (m.shang.kong) add(key === 'ming' ? '命空' : '年空', -1.0, (key === 'ming' ? '本命' : '行年') + '上神旬空');
      }
    }

    const ketiW = { 元首: 0.5, 重审: 0.2, 知一: 0, 涉害: -0.8, 遥克: -0.5, 昴星: -1.0, 别责: -1.0, 八专: -0.8, 伏吟: -1.0, 返吟: -1.0 };
    add('课体', ketiW[pan.keti] || 0, '课体' + pan.keti + (pan.ketiSub ? '（' + pan.ketiSub + '）' : ''));

    // 分门加权
    const cfg = CAT_LEI[cat] || { lq: [], jiang: [], sha: [] };
    let leiZhi = [];
    if (cat === '婚姻') {
      const isMale = pan.sex !== '女';
      const lq = isMale ? '妻财' : '官鬼';
      const arr = findCells(pan, (c) => c.lq === lq);
      if (arr.length) { add('配偶星', 1.0, '配偶星（' + lq + '）入课传：' + uniq(arr.map((x) => x.c.zhi)).join('、')); leiZhi = uniq(arr.map((x) => x.c.zhi)); }
      else add('配偶星', -0.5, '配偶星（' + lq + '）不入四课三传');
    } else if (cfg.lq.length) {
      const arr = findCells(pan, (c) => cfg.lq.includes(c.lq));
      if (arr.length) { add('类神', 1.0, '类神（' + cfg.lq.join('/') + '）入课传：' + uniq(arr.map((x) => x.c.zhi)).join('、')); leiZhi = uniq(arr.map((x) => x.c.zhi)); }
      else add('类神', -0.5, '类神（' + cfg.lq.join('/') + '）不入四课三传，事象不显');
    }
    if (cfg.jiang.length) {
      const arr = findJiang(pan, cfg.jiang);
      if (arr.length) add('将神', Math.min(1.2, arr.length * 0.5), '门内将神：' + arr.map((x) => x.pos + x.c.jiang).join('、'));
    }
    if (cfg.sha.length) {
      const arr = findShaCells(pan, cfg.sha);
      if (arr.length) add('神煞', 0.6, '门内神煞：' + arr.map((x) => x.pos + x.c.zhi + shaNames(x.c).join('/')).join('；'));
    }
    for (const x of leiZhi) {
      const cell = findCellByZhi(pan, x);
      if (cell && cell.kong) add('类神空', -1.2, '类神' + x + '落空，先虚后实或难即到手');
    }

    let score = factors.reduce((s, f) => s + f.delta, 0);
    score = Math.max(-8, Math.min(8, score));
    let verdict;
    if (score >= 4) verdict = { label: '气象和顺', key: 'good', note: '盘面生扶较多，传统象义偏顺；仍须看门与实际条件。' };
    else if (score >= 1.5) verdict = { label: '偏顺', key: 'good', note: '生扶略多，行事有助力，但过程仍有波折。' };
    else if (score > -1.5) verdict = { label: '中平', key: 'neutral', note: '生克相抵，吉凶不显，成败多取决于现实条件与后续动作。' };
    else if (score > -4) verdict = { label: '偏滞', key: 'warn', note: '克泄略多，事多阻力，宜先稳住基本盘再图进。' };
    else verdict = { label: '多阻', key: 'warn', note: '盘面克泄偏重，传统象义主阻；宜退守、求助、分步推进。' };
    return { verdict, factors };
  }
  function findCellByZhi(pan, zhi) {
    for (const c of pan.sikeCells) if (c.zhi === zhi) return c;
    for (const c of pan.chuan) if (c.zhi === zhi) return c;
    if (pan.benming && pan.benming.shang && pan.benming.shang.zhi === zhi) return pan.benming.shang;
    if (pan.xingnian && pan.xingnian.shang && pan.xingnian.shang.zhi === zhi) return pan.xingnian.shang;
    return null;
  }

  /* ---------------- 应期 ---------------- */
  function baseDate(pan) {
    if (pan.cal && pan.cal.correct) return { y: pan.cal.correct.y, m: pan.cal.correct.m, d: pan.cal.correct.d };
    const n = new Date();
    return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() };
  }
  function nextZhiDay(base, zhi) {
    const gz = XS.dayGZ(base.y, base.m, base.d);
    let diff = (XS.zi(zhi) - XS.zi(gz[1]) + 12) % 12;
    const j = XS.jdn(base.y, base.m, base.d) + diff;
    const d = jdnToDate(j);
    return { ...d, diff };
  }
  function jdnToDate(n) {
    let l = n + 68569;
    const n4 = Math.floor(l / 146097);
    l -= Math.floor((146097 * n4) / 4);
    const i = Math.floor((4000 * (l + 1)) / 1461001);
    l = l - Math.floor((1461 * i) / 4) + 31;
    const j = Math.floor((80 * l) / 2447);
    const d = l - Math.floor((2447 * j) / 80);
    l = Math.floor(j / 11);
    const m = j + 2 - 12 * l;
    const y = 100 * (n4 - 49) + i + l;
    return { y, m, d };
  }
  const JIE_MONTH = { 立春: '寅', 惊蛰: '卯', 清明: '辰', 立夏: '巳', 芒种: '午', 小暑: '未', 立秋: '申', 白露: '酉', 寒露: '戌', 立冬: '亥', 大雪: '子', 小寒: '丑' };
  function nextMonthStart(base, zhi) {
    const table = root.JIEQI_DATA || {};
    const names = Object.keys(JIE_MONTH).filter((n) => JIE_MONTH[n] === zhi);
    if (!names.length) return null;
    let best = null;
    for (let y = base.y; y <= base.y + 2; y++) {
      for (const it of (table[y] || [])) {
        const nm = it[4];
        if (!names.includes(nm)) continue;
        const date = { y, m: it[0], d: it[1], h: it[2], min: it[3] };
        const v = y * 100000000 + it[0] * 1000000 + it[1] * 10000 + it[2] * 100 + it[3];
        const bv = base.y * 100000000 + base.m * 1000000 + base.d * 10000;
        if (v >= bv && (!best || v < best.v)) best = { ...date, v };
      }
    }
    return best;
  }
  function fmtDate(d) { return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`; }
  function buildYingqi(pan, cat, report) {
    const base = baseDate(pan);
    const out = [];
    const push = (zhi, type, date, why) => {
      if (!zhi || !date) return;
      const key = type + zhi + fmtDate(date);
      if (out.some((x) => x.key === key)) return;
      out.push({ key, zhi, type, date: fmtDate(date), why });
    };
    const leiSet = new Set(report.leiZhi || []);
    const last = pan.chuan[2].zhi;
    for (const z of leiSet) {
      push(z, '日', nextZhiDay(base, z), '类神' + z + '值日（传统取法）');
    }
    if (!out.length) push(last, '日', nextZhiDay(base, last), '末传' + last + '值日（结果位）');
    for (const z of pan.kong) {
      push(z, '月', nextMonthStart(base, z), '旬空' + z + '填实之月');
      const c = XS.chong(z);
      push(c, '月', nextMonthStart(base, c), '冲空' + z + '之月');
    }
    push(last, '日', nextZhiDay(base, last), '末传' + last + '值日（结果位）');
    const sorted = out.slice().sort((a, b) => a.date.localeCompare(b.date));
    return sorted.slice(0, 3);
  }

  /* ---------------- 分门 ---------------- */
  function section(title, icon, lines, note) {
    return { title, icon, lines: lines.filter(Boolean), note: note || '' };
  }
  function linesFromCells(arr, pan) {
    return arr.map((x) => cellLine(pan, x.c, x.pos));
  }
  function generalSection(pan) {
    const gu = pan.sikeCells[0], zhi = pan.sikeCells[2], last = pan.chuan[2];
    const lines = [];
    lines.push({ label: '定位', text: `日干${pan.dayGan}为求测人，日支${pan.dayZhi}为所测之事、对方或宅；三传为事之始、中、终。`, tone: '' });
    lines.push({ label: '干上', text: `${txt(gu)}临干，${relToDay(pan, gu.zhi).text}；${gu.kong ? '旬空，主我方之心或行动落虚。' : JIANG_MEAN[gu.jiang] || ''}`, tone: gu.kong ? 'warn' : toneOfJiang(gu.jiang) });
    lines.push({ label: '支上', text: `${txt(zhi)}临支，${relToDay(pan, zhi.zhi).text}；${zhi.kong ? '对方/事体之宫落空。' : JIANG_MEAN[zhi.jiang] || ''}`, tone: zhi.kong ? 'warn' : toneOfJiang(zhi.jiang) });
    lines.push({ label: '末传', text: `${txt(last)}为结果位，${relToDay(pan, last.zhi).text}${last.kong ? '，且旬空，事之后段易虚，宜留退路' : ''}。`, tone: last.kong ? 'warn' : '' });
    const pat = sanchuanPattern(pan);
    for (const p of pat.slice(0, 2)) lines.push({ label: p.name, text: p.text, tone: p.tone });
    return lines;
  }
  function lifetimeSection(pan) {
    const lines = [];
    const gu = pan.sikeCells[0], zhi = pan.sikeCells[2];
    lines.push({ label: '定位', text: `日干${pan.dayGan}为本人，日支${pan.dayZhi}为根基；三传为一生之序，初传看少年起手，中传看中年转折，末传看晚景归着。`, tone: '' });
    lines.push({ label: '干上', text: `${txt(gu)}临干，${relToDay(pan, gu.zhi).text}；为本人当下之气与处事方式。${gu.kong ? '旬空，主心志或根基有虚。' : JIANG_MEAN[gu.jiang] || ''}`, tone: gu.kong ? 'warn' : toneOfJiang(gu.jiang) });
    lines.push({ label: '支上', text: `${txt(zhi)}临支，${relToDay(pan, zhi.zhi).text}；为家世、根基与所依。${zhi.kong ? '支上空，早年根基或居所多变动。' : ''}`, tone: zhi.kong ? 'warn' : '' });
    [['初传', 0, '少年'], ['中传', 1, '中年'], ['末传', 2, '晚景']].forEach(function (it) {
      const c = pan.chuan[it[1]];
      lines.push({ label: it[0], text: `${txt(c)}为${it[2]}位，${relToDay(pan, c.zhi).text}${c.kong ? '；旬空，此段多虚或需再起' : ''}。${c.jiang && JIANG_MEAN[c.jiang] ? JIANG_MEAN[c.jiang] : ''}`, tone: c.kong ? 'warn' : toneOfJiang(c.jiang) });
    });
    if (pan.benming && pan.benming.shang) {
      const m = pan.benming.shang;
      lines.push({ label: '本命', text: `${pan.ming}命上见${txt(m)}，为一生根底；${m.kong ? '命上落空，传统称禄命无根，起落多靠后天。' : relToDay(pan, m.zhi).text + '。'}`, tone: m.kong ? 'warn' : toneOfJiang(m.jiang) });
    }
    if (pan.xingnian && pan.xingnian.shang) {
      const n = pan.xingnian.shang;
      lines.push({ label: '行年', text: `${pan.nian}年上见${txt(n)}，为当前阶段之气；${n.kong ? '年上落空，当年之事易虚。' : relToDay(pan, n.zhi).text + '。'}`, tone: n.kong ? 'warn' : toneOfJiang(n.jiang) });
    }
    const lu = findShaCells(pan, ['日禄', '文昌']);
    if (lu.length) lines.push(...linesFromCells(lu, pan).map((l) => ({ label: '禄文', text: l.text + '日禄/文昌主衣食、才学与立身之本。', tone: 'good' })));
    const pat = sanchuanPattern(pan).filter((p) => ['三传递生', '三传递生（逆）', '三传递克', '三传递克（逆）', '进茹', '退茹'].includes(p.name)).slice(0, 2);
    for (const p of pat) lines.push({ label: p.name, text: p.text, tone: p.tone });
    lines.push({ label: '取法', text: '终身以本命为根、行年为用、三传为序；课体只定格局，吉凶随门与年代，不可一句定终身。', tone: '' });
    return lines;
  }
  function careerSection(pan) {
    const lines = [];
    const guan = findCells(pan, (c) => c.lq === '官鬼');
    const fu = findCells(pan, (c) => c.lq === '父母');
    const cai = findCells(pan, (c) => c.lq === '妻财');
    lines.push({ label: '定位', text: '官鬼为职位、权责与门槛，父母为平台、文书与资格，妻财为报酬；干上为本人，支上为单位或去处。', tone: '' });
    if (guan.length) lines.push(...linesFromCells(guan, pan).map((l) => ({ label: '官鬼', text: l.text + '职位之门已现，能否得手看旺衰与末传。', tone: l.tone })));
    else lines.push({ label: '官鬼', text: '官鬼不入四课三传，职位之象不显；先看平台与文书，或另寻门路。', tone: 'warn' });
    if (fu.length) lines.push(...linesFromCells(fu, pan).map((l) => ({ label: '父母', text: l.text + '平台/文书有象；空则承诺、名额或资格易虚，宜逐一核对。', tone: l.tone })));
    if (cai.length) lines.push(...linesFromCells(cai, pan).map((l) => ({ label: '妻财', text: l.text + '报酬、待遇之象；旺相可得，空则先谈后变。', tone: l.tone })));
    const long = findJiang(pan, ['青龙', '贵人']);
    if (long.length) lines.push(...linesFromCells(long, pan).map((l) => ({ label: '贵助', text: l.text + '青龙/贵人主提携、正途；得之易有师长或平台之助。', tone: 'good' })));
    const ma = findShaCells(pan, ['驿马', '天马', '丁马']);
    if (ma.length) lines.push(...linesFromCells(ma, pan).map((l) => ({ label: '动马', text: l.text + '驿马/天马/丁马主变动、外放、远行；问前程见马，多有换岗或异地之机。', tone: 'good' })));
    const gu = pan.sikeCells[0], zhi = pan.sikeCells[2];
    lines.push({ label: '人去', text: `干上${txt(gu)}为本人，支上${txt(zhi)}为平台；${relToDay(pan, zhi.zhi).text}${zhi.kong ? '，支上空，单位或去处之象虚。' : '，支上生干则平台助我，克干则压力在我。'}`, tone: zhi.kong ? 'warn' : relToDay(pan, zhi.zhi).key === '克我' ? 'warn' : relToDay(pan, zhi.zhi).key === '生我' ? 'good' : '' });
    const last = pan.chuan[2];
    lines.push({ label: '末传', text: `${txt(last)}为结果位，${relToDay(pan, last.zhi).text}${last.kong ? '；末传空，前景先虚后实或需再等。' : '。'}`, tone: last.kong ? 'warn' : '' });
    const pat = sanchuanPattern(pan).filter((p) => ['进茹', '退茹', '三传递生', '三传递克'].includes(p.name)).slice(0, 2);
    for (const p of pat) lines.push({ label: p.name, text: p.text, tone: p.tone });
    lines.push({ label: '取法', text: '前程先看官鬼与父母是否现，再看支上是否生干、末传是否归干；见马主变，空亡主虚，吉象只说明有这条路。', tone: '' });
    return lines;
  }
  function wealthSection(pan) {
    const lines = [];
    const cai = findCells(pan, (c) => c.lq === '妻财');
    if (cai.length) {
      lines.push(...linesFromCells(cai, pan).map((l) => ({ label: l.label, text: l.text + '财爻现于盘上，是求财有门之象，但须看旺衰与天将。', tone: l.tone })));
    } else {
      lines.push({ label: '财爻', text: '妻财不入四课三传，财不现前；求财宜从支上（对方/市场）与末传（结果）另寻门路。', tone: 'warn' });
    }
    const bro = findCells(pan, (c) => c.lq === '兄弟');
    if (bro.length) lines.push(...linesFromCells(bro, pan).map((l) => ({ label: '兄弟', text: l.text + '兄弟为分财、竞争之象，合作与分配宜先讲清。', tone: l.tone })));
    const zs = findCells(pan, (c) => c.lq === '子孙');
    if (zs.length) lines.push(...linesFromCells(zs, pan).map((l) => ({ label: '子孙', text: l.text + '子孙为财之源，主产品、客源、后劲。', tone: l.tone })));
    const gui = findCells(pan, (c) => c.lq === '官鬼');
    if (gui.length) lines.push(...linesFromCells(gui, pan).map((l) => ({ label: '官鬼', text: l.text + '官鬼为成本、压力、规则，也可能是大客户或平台。', tone: l.tone })));
    const xuan = findJiang(pan, ['玄武']);
    if (xuan.length) lines.push({ label: '玄武', text: '玄武入课传，财务上防暗耗、隐瞒、账目不清；合作对象宜核验。', tone: 'warn' });
    const kongCai = cai.filter((x) => x.c.kong);
    if (kongCai.length) lines.push({ label: '财空', text: '财爻落空：或先见后失，或需待填实/出空方到手；不宜把预期当已得。', tone: 'warn' });
    lines.push({ label: '取法', text: '财以“对方肯给、东西到手”为成：支上生干、末传归干为助；仅财旺而无入手之处，多是看见吃不着。', tone: '' });
    return lines;
  }
  function marriageSection(pan) {
    const male = pan.sex !== '女';
    const spouseLq = male ? '妻财' : '官鬼';
    const spouseName = male ? '妻财（女方）' : '官鬼（男方）';
    const lines = [];
    const sp = findCells(pan, (c) => c.lq === spouseLq);
    if (sp.length) lines.push(...linesFromCells(sp, pan).map((l) => ({ label: '配偶星', text: l.text + spouseName + '现于盘上，缘分有着落处，但须看空亡与天将。', tone: l.tone })));
    else lines.push({ label: '配偶星', text: spouseName + '不入四课三传，缘分未显或对方不在当前局中。', tone: 'warn' });
    const he = findJiang(pan, ['六合']);
    if (he.length) lines.push(...linesFromCells(he, pan).map((l) => ({ label: '六合', text: l.text + '六合主和合、媒介、成双，是婚恋之吉将。', tone: 'good' })));
    const hou = findJiang(pan, ['天后', '太阴']);
    if (hou.length) lines.push(...linesFromCells(hou, pan).map((l) => ({ label: '阴神', text: l.text + '天后/太阴主女性、内助与暗中情意。', tone: l.tone })));
    const gu = pan.sikeCells[0], zhi = pan.sikeCells[2];
    const gRel = relToDay(pan, gu.zhi), zRel = relToDay(pan, zhi.zhi);
    if (gRel.key === '生我' && zRel.key === '生我') lines.push({ label: '两情', text: '干上生干、支上生干，双方皆向我，主对方有意、相处有助。', tone: 'good' });
    if (gRel.key === '克我' && zRel.key === '克我') lines.push({ label: '两情', text: '干上、支上皆克日干，双方压力皆落在我，主关系中有强势一方，宜先沟通边界。', tone: 'warn' });
    if ((gRel.key === '克我') !== (zRel.key === '克我')) lines.push({ label: '两情', text: '干支上神一生一克，关系有冷热不均之象；单向克不等于不成，须看末传与年命。', tone: '' });
    const kongHe = he.filter((x) => x.c.kong);
    if (kongHe.length) lines.push({ label: '合空', text: '六合落空，情意或承诺易虚，宜看实际行动而非口头。', tone: 'warn' });
    if (pan.keti === '返吟') lines.push({ label: '课体', text: '返吟主反复；若问复合，先看有无回环之象，不可只因“反复”即断回。', tone: '' });
    if (pan.keti === '伏吟') lines.push({ label: '课体', text: '伏吟主静守；关系易停在原地，推进需外力或明确动作。', tone: '' });
    lines.push({ label: '取法', text: '未在一起问“成不成”，看干支上神是否相生、六合是否落空；已在一起问“散不散”，兼看末传空破与返吟。', tone: '' });
    return lines;
  }
  function healthSection(pan) {
    const lines = [];
    const ws = pan.wangshuai;
    lines.push({ label: '日干', text: `日干${pan.dayGan}属${ws.dayWx}，月令${pan.jian}属${ws.monthWx}，日干${ws.state}。传统以日干为元气，旺相则体气尚足，休囚死则宜多调养。`, tone: ws.state === '死' || ws.state === '囚' ? 'warn' : '' });
    const baihu = findJiang(pan, ['白虎']);
    if (baihu.length) lines.push(...linesFromCells(baihu, pan).map((l) => ({ label: '白虎', text: l.text + '白虎主急迫、病势与压力；临干、临命尤宜早查早治。', tone: 'warn' })));
    const gui = findCells(pan, (c) => c.lq === '官鬼');
    if (gui.length) lines.push(...linesFromCells(gui, pan).map((l) => ({ label: '病气', text: l.text + '官鬼为病气、压力；空则病气无根，旺则来势急。', tone: l.tone })));
    const tianyi = findShaCells(pan, ['天医', '生气']);
    if (tianyi.length) lines.push(...linesFromCells(tianyi, pan).map((l) => ({ label: '医药', text: l.text + '天医/生气为医药、转机之象；临干临命，主有医治之力。', tone: 'good' })));
    const si = findShaCells(pan, ['死气', '死神', '墓神']);
    if (si.length) lines.push(...linesFromCells(si, pan).map((l) => ({ label: '衰气', text: l.text + '死气/死神/墓神主气机沉滞；象义如此，不等于现实结论，务必以检查结果为准。', tone: 'warn' })));
    if (pan.benming && pan.benming.shang) {
      const m = pan.benming.shang;
      lines.push({ label: '命上', text: `本命${pan.ming}上见${txt(m)}；${m.kong ? '命上落空，传统称“禄命无根”，更宜稳养。' : relToDay(pan, m.zhi).text + '。'}`, tone: m.kong ? 'warn' : '' });
    }
    const chuan = sanchuanPattern(pan);
    const chuanTxt = chuan.find((p) => p.name.includes('递克')) ? '三传递克，病势有传变、相制之象。' : chuan.find((p) => p.name.includes('递生')) ? '三传递生，病势有转机、得助之象。' : '';
    if (chuanTxt) lines.push({ label: '传变', text: chuanTxt, tone: chuanTxt.includes('递克') ? 'warn' : 'good' });
    lines.push({ label: '提醒', text: CAT_DISCLAIMER.疾病, tone: 'warn' });
    return lines;
  }
  function examSection(pan, isExam) {
    const lines = [];
    const fu = findCells(pan, (c) => c.lq === '父母');
    const guan = findCells(pan, (c) => c.lq === '官鬼');
    if (fu.length) lines.push(...linesFromCells(fu, pan).map((l) => ({ label: '父母', text: l.text + '父母为文书、录取、学校；现于盘上，文书之事有着落。', tone: l.tone })));
    else lines.push({ label: '父母', text: '父母不入四课三传，文书/录取之象不显；仍须看现实准备与门槛。', tone: 'warn' });
    if (guan.length) lines.push(...linesFromCells(guan, pan).map((l) => ({ label: '官鬼', text: l.text + (isExam ? '官鬼为名次、竞争与门槛。' : '官鬼为职位、权责与提携。'), tone: l.tone })));
    const zhu = findJiang(pan, ['朱雀']);
    if (zhu.length) lines.push(...linesFromCells(zhu, pan).map((l) => ({ label: '朱雀', text: l.text + '朱雀主文书、考试、口试；临干则文事及身。', tone: l.tone })));
    const long = findJiang(pan, ['青龙', '贵人']);
    if (long.length) lines.push(...linesFromCells(long, pan).map((l) => ({ label: '贵助', text: l.text + '青龙/贵人主提携、正途；有之则易得师长或平台之助。', tone: 'good' })));
    const kongFu = fu.filter((x) => x.c.kong);
    if (kongFu.length) lines.push({ label: '文书空', text: '父母落空：文书、名额或承诺有虚，报名、材料、资格宜逐一核对。', tone: 'warn' });
    const ming = pan.benming && pan.benming.shang;
    if (ming && ming.kong) lines.push({ label: '命空', text: '本命上神落空，传统称“禄命无根”；心态与准备需更稳，不宜只押一处。', tone: 'warn' });
    lines.push({ label: '取法', text: isExam ? '考试门先看父母（文书）与本人是否上场；吉象只说明有这条链，不等于必过，凶象也不等于必败。' : '功名门先看官鬼与父母是否成格；再看支上（单位）是否生干。', tone: '' });
    return lines;
  }
  function travelSection(pan) {
    const lines = [];
    const ma = findShaCells(pan, ['驿马', '天马', '丁马']);
    if (ma.length) lines.push(...linesFromCells(ma, pan).map((l) => ({ label: '马', text: l.text + '驿马/天马/丁马主行动、启程、消息；入课传则动象明显。', tone: 'good' })));
    else lines.push({ label: '马', text: '驿马不入课传，动象不显；若问出行，多有延迟或改期。', tone: 'warn' });
    const chuan = sanchuanPattern(pan);
    for (const p of chuan.filter((x) => x.name === '进茹' || x.name === '退茹')) lines.push({ label: p.name, text: p.text, tone: p.tone });
    const gu = pan.sikeCells[0], zhi = pan.sikeCells[2];
    lines.push({ label: '干上', text: `${txt(gu)}临干，${relToDay(pan, gu.zhi).text}；干为行者，生干则行路有助，克干则途中多阻。`, tone: relToDay(pan, gu.zhi).key === '克我' ? 'warn' : '' });
    lines.push({ label: '支上', text: `${txt(zhi)}临支，${relToDay(pan, zhi.zhi).text}；支为目的地，生干则地头相接，克干则水土不服。`, tone: relToDay(pan, zhi.zhi).key === '克我' ? 'warn' : '' });
    const last = pan.chuan[2];
    lines.push({ label: '末传', text: `${txt(last)}为归着，${relToDay(pan, last.zhi).text}${last.kong ? '；末传空，行程易有变数' : ''}。`, tone: last.kong ? 'warn' : '' });
    lines.push({ label: '取法', text: '问行人归期，先看马与末传；问自己出行，先看干上是否受克、初传是否发动。', tone: '' });
    return lines;
  }
  function lostSection(pan) {
    const lines = [];
    const xuan = findJiang(pan, ['玄武', '天空']);
    if (xuan.length) lines.push(...linesFromCells(xuan, pan).map((l) => ({ label: '玄武', text: l.text + '玄武主暗昧、隐藏、盗失；天空主不实、遗忘。看其所临之支，可知大致方向。', tone: 'warn' })));
    const cai = findCells(pan, (c) => c.lq === '妻财' || c.lq === '父母');
    if (cai.length) lines.push(...linesFromCells(cai, pan).map((l) => ({ label: '类神', text: l.text + '财物/文书之类神现于盘上，有可寻之象；空则难即得。', tone: l.tone })));
    else lines.push({ label: '类神', text: '财物/文书类神不入课传，物象不显；可先从记忆中的最后位置找起。', tone: 'warn' });
    const gu = pan.sikeCells[0], zhi = pan.sikeCells[2];
    lines.push({ label: '内外', text: `干上${txt(gu)}为随身、近处；支上${txt(zhi)}为家中、原地。先内后外，先近后远。`, tone: '' });
    const last = pan.chuan[2];
    lines.push({ label: '去向', text: `三传${pan.chuan.map((c) => c.zhi).join('→')}，末传${last.zhi}为物之所止；${last.kong ? '末传空，物易散失或记错位置。' : '可围绕末传方位与类神地支寻找。'}`, tone: last.kong ? 'warn' : '' });
    lines.push({ label: '取法', text: '失物门先估能不能回，再问在哪；玄武所乘定谁拿，类神三传定往而止处。', tone: '' });
    return lines;
  }
  function lawsuitSection(pan) {
    const lines = [];
    const gou = findJiang(pan, ['勾陈', '白虎', '朱雀']);
    if (gou.length) lines.push(...linesFromCells(gou, pan).map((l) => ({ label: '讼神', text: l.text + '勾陈主拘系、田土；白虎主刑伤；朱雀主口舌、文书。', tone: 'warn' })));
    const gui = findCells(pan, (c) => c.lq === '官鬼');
    if (gui.length) lines.push(...linesFromCells(gui, pan).map((l) => ({ label: '官鬼', text: l.text + '官鬼为对方、官方与压力；旺则势强，空则事虚或拖延。', tone: l.tone })));
    const fu = findCells(pan, (c) => c.lq === '父母');
    if (fu.length) lines.push(...linesFromCells(fu, pan).map((l) => ({ label: '文书', text: l.text + '父母为证据、文书、判决；现于盘上，证据之事可着力。', tone: l.tone })));
    const gu = pan.sikeCells[0], zhi = pan.sikeCells[2];
    const gRel = relToDay(pan, gu.zhi), zRel = relToDay(pan, zhi.zhi);
    if (gRel.key === '我克' && zRel.key === '克我') lines.push({ label: '胜负', text: '干克支、支克干，两强相争，胜负不在象而在证据与程序。', tone: 'warn' });
    else if (zRel.key === '生我') lines.push({ label: '胜负', text: '支上生干，对方/官方于我有利，宜循程序争取。', tone: 'good' });
    else if (zRel.key === '克我') lines.push({ label: '胜负', text: '支上克干，对方/官方压力在我，宜谨慎应对、补强证据。', tone: 'warn' });
    const last = pan.chuan[2];
    lines.push({ label: '末传', text: `${txt(last)}为结局位，${relToDay(pan, last.zhi).text}${last.kong ? '；末传空，事易拖而不决。' : ''}。`, tone: last.kong ? 'warn' : '' });
    lines.push({ label: '提醒', text: CAT_DISCLAIMER.官讼, tone: 'warn' });
    return lines;
  }
  function houseSection(pan) {
    const lines = [];
    const gu = pan.sikeCells[0], zhi = pan.sikeCells[2], zhiYin = pan.sikeCells[3];
    lines.push({ label: '人宅', text: `干上${txt(gu)}为家长/人，支上${txt(zhi)}为宅/居所，支阴${txt(zhiYin)}为宅内。`, tone: '' });
    const relZ = relToDay(pan, zhi.zhi);
    if (relZ.key === '生我') lines.push({ label: '宅气', text: '支上生干，宅气养人，居住有助。', tone: 'good' });
    if (relZ.key === '克我') lines.push({ label: '宅气', text: '支上克干，宅气逼人，居住易感压力；宜查采光、通风、噪音与邻里。', tone: 'warn' });
    if (zhi.kong) lines.push({ label: '宅空', text: '支上落空，宅象虚；或人不在宅，或居所之事未定。', tone: 'warn' });
    const po = findShaCells(pan, ['月破', '岁破', '丧门', '吊客', '病符']);
    if (po.length) lines.push(...linesFromCells(po, pan).map((l) => ({ label: '宅煞', text: l.text + '月破/岁破/丧吊病符临宅，传统主宅中人事多扰，宜修整与关怀家人。', tone: 'warn' })));
    const long = findJiang(pan, ['青龙', '贵人', '太常']);
    if (long.length) lines.push(...linesFromCells(long, pan).map((l) => ({ label: '吉将', text: l.text + '青龙/贵人/太常临宅，主宅有喜气、衣食安稳。', tone: 'good' })));
    if (pan.keti === '伏吟') lines.push({ label: '课体', text: '伏吟主静，宅事不易骤变；宜守成、修缮，不宜大动。', tone: '' });
    if (pan.keti === '返吟') lines.push({ label: '课体', text: '返吟主反复、迁移；宅事多有来回，搬迁宜三思。', tone: '' });
    return lines;
  }
  function pregnancySection(pan) {
    const lines = [];
    const tai = findShaCells(pan, ['胎神']);
    if (tai.length) lines.push(...linesFromCells(tai, pan).map((l) => ({ label: '胎神', text: l.text + '胎神现于盘上；空则胎气偏虚，旺则胎气足。', tone: l.tone })));
    else lines.push({ label: '胎神', text: '胎神不入四课三传，胎象不显。', tone: '' });
    const hou = findJiang(pan, ['天后', '六合']);
    if (hou.length) lines.push(...linesFromCells(hou, pan).map((l) => ({ label: '孕神', text: l.text + '天后/六合主孕育、护佑。', tone: 'good' })));
    const xue = findShaCells(pan, ['血支', '血忌']);
    if (xue.length) lines.push(...linesFromCells(xue, pan).map((l) => ({ label: '血煞', text: l.text + '血支/血忌临支或临命，传统主产程宜多留意；请以产检与医嘱为准。', tone: 'warn' })));
    const zhi = pan.sikeCells[2];
    lines.push({ label: '母宫', text: `支上${txt(zhi)}为母宫，${relToDay(pan, zhi.zhi).text}${zhi.kong ? '；支上空，孕期宜多休息、按时产检。' : '。'}`, tone: zhi.kong ? 'warn' : '' });
    lines.push({ label: '提醒', text: CAT_DISCLAIMER.胎产, tone: 'warn' });
    return lines;
  }
  function weatherSection(pan) {
    const lines = [];
    const water = findCells(pan, (c) => XS.WX_Z[c.zhi] === '水');
    const fire = findCells(pan, (c) => XS.WX_Z[c.zhi] === '火');
    lines.push({ label: '水象', text: water.length ? '课传见水神：' + water.map((x) => x.pos + x.c.zhi).join('、') + '，主雨、湿、阴。' : '课传不见水神，雨象不显。', tone: water.length ? 'good' : '' });
    lines.push({ label: '火象', text: fire.length ? '课传见火神：' + fire.map((x) => x.pos + x.c.zhi).join('、') + '，主晴、热、燥。' : '课传不见火神，晴象不显。', tone: fire.length ? 'good' : '' });
    const xuan = findJiang(pan, ['玄武', '天后']);
    const zhu = findJiang(pan, ['朱雀']);
    if (xuan.length) lines.push({ label: '雨将', text: '玄武/天后临课传，主云雨、湿润。', tone: '' });
    if (zhu.length) lines.push({ label: '晴将', text: '朱雀临课传，主晴明、燥热。', tone: '' });
    lines.push({ label: '取法', text: '天时以水神、火神与三传为准；象义只作参考，实际请以天气预报为准。', tone: '' });
    return lines;
  }

  function buildSections(pan, cat) {
    const secs = [];
    // 盘面总览
    const cal = pan.cal;
    const dateStr = cal && cal.correct ? `${cal.correct.y}-${String(cal.correct.m).padStart(2, '0')}-${String(cal.correct.d).padStart(2, '0')} ${String(cal.correct.h).padStart(2, '0')}:${String(cal.correct.min).padStart(2, '0')}` : '古案手排';
    const sizhu = cal && cal.sizhu ? [cal.sizhu.year, cal.sizhu.month, cal.sizhu.day, cal.sizhu.hour].filter(Boolean).join('　') : pan.day + '日';
    secs.push(section('盘面', '盘', [
      { label: '时刻', text: dateStr + (cal && cal.correct && cal.correct.offsetMin ? `（真太阳时校正 ${cal.correct.offsetMin >= 0 ? '+' : ''}${cal.correct.offsetMin.toFixed(1)} 分）` : ''), tone: '' },
      { label: '四柱', text: sizhu, tone: '' },
      { label: '课式', text: `${pan.day}日 ${pan.jiang}将 ${pan.shi}时 · 月建${pan.jian} · ${pan.xun}旬 · 空${pan.kong.join('')}`, tone: '' },
      { label: '课体', text: `${pan.keti}${pan.ketiSub ? '（' + pan.ketiSub + '）' : ''}${pan.ketiInfo && pan.ketiInfo.nature ? '：' + pan.ketiInfo.nature : ''}`, tone: pan.ketiInfo && pan.ketiInfo.level === '滞' ? 'warn' : '' },
      { label: '旺衰', text: `日干${pan.dayGan}属${pan.wangshuai.dayWx}，月令${pan.jian}属${pan.wangshuai.monthWx}，日干${pan.wangshuai.state}。`, tone: '' }
    ]));

    // 课体课格细读（课体名不是判词，逐格写字面/落点/本课读作）
    secs.push(keTiGeSection(pan));

    // 四课
    const sikeLines = pan.sikeCells.map((c, i) => {
      const pos = ['干上', '干阴', '支上', '支阴'][i];
      const l = cellLine(pan, c, pos);
      return { label: pos, text: l.text, tone: l.tone };
    });
    secs.push(section('四课', '课', sikeLines, '四课为当下之局：干上为外显，干阴为内里；支上为对方/事体，支阴为其内里。'));

    // 三传
    const chuanLines = pan.chuan.map((c) => {
      const l = cellLine(pan, c, c.label);
      return { label: c.label, text: l.text, tone: l.tone };
    });
    const pat = sanchuanPattern(pan);
    for (const p of pat) chuanLines.push({ label: p.name, text: p.text, tone: p.tone });
    secs.push(section('三传', '传', chuanLines, '初传为发端，中传为过程，末传为归结；三传的五行关系比单个字更重要。'));

    // 天将与神煞
    const jiangCount = {};
    pan.sikeCells.concat(pan.chuan).forEach((c) => { if (c.jiang) jiangCount[c.jiang] = (jiangCount[c.jiang] || 0) + 1; });
    const jiangLines = Object.keys(jiangCount).sort((a, b) => jiangCount[b] - jiangCount[a]).map((j) => ({
      label: j, text: `${j} × ${jiangCount[j]}　${JIANG_MEAN[j] || ''}`, tone: toneOfJiang(j)
    }));
    secs.push(section('天将', '将', jiangLines, `贵人${pan.jiangbu.gui}临${pan.jiangbu.pos}，天将${pan.jiangbu.dir}行（${pan.jiangbu.day ? '昼' : '夜'}占）。`));

    const shaMap = {};
    for (const z of ZHI) {
      for (const s of (pan.shensha[z] || [])) {
        if (!KEY_SHA.includes(s.name)) continue;
        if (!shaMap[s.name]) shaMap[s.name] = [];
        if (!shaMap[s.name].includes(z + '(' + s.src + ')')) shaMap[s.name].push(z + '(' + s.src + ')');
      }
    }
    const keyOnly = ['贵人', '驿马', '天马', '丁马', '桃花', '日禄', '羊刃', '天医', '生气', '死气', '死神', '墓神', '丧门', '吊客', '病符', '太岁', '岁破', '月破', '胎神', '血支', '血忌', '文昌', '旬空'];
    const shaLines = keyOnly.filter((n) => shaMap[n]).map((n) => ({ label: n, text: shaMap[n].join('　'), tone: ['丧门', '吊客', '病符', '岁破', '月破', '死气', '死神', '墓神', '羊刃'].includes(n) ? 'warn' : ['贵人', '日禄', '天医', '生气', '天喜', '天赦'].includes(n) ? 'good' : '' }));
    secs.push(section('神煞', '煞', shaLines, '神煞只作旁证；先看课体与三传，再以神煞加减，不可单凭一煞下断。'));

    // 年命
    if (pan.ming || pan.nian) {
      const nl = [];
      if (pan.benming) nl.push({ label: '本命', text: `${pan.ming}命，上见${txt(pan.benming.shang)}；${pan.benming.shang.kong ? '命上落空，传统称禄命无根。' : relToDay(pan, pan.benming.shang.zhi).text + '。'}`, tone: pan.benming.shang.kong ? 'warn' : '' });
      if (pan.xingnian) nl.push({ label: '行年', text: `${pan.nian}年，上见${txt(pan.xingnian.shang)}；${pan.xingnian.shang.kong ? '年上落空，行年之事易虚。' : relToDay(pan, pan.xingnian.shang.zhi).text + '。'}`, tone: pan.xingnian.shang.kong ? 'warn' : '' });
      secs.push(section('年命', '命', nl, '年命为第二张盘：本命看根底，行年看当年。'));
    }

    // 分门
    let catLines = [];
    if (cat === '通用') catLines = generalSection(pan);
    else if (cat === '终身') catLines = lifetimeSection(pan);
    else if (cat === '财运') catLines = wealthSection(pan);
    else if (cat === '婚姻') catLines = marriageSection(pan);
    else if (cat === '疾病') catLines = healthSection(pan);
    else if (cat === '功名') catLines = examSection(pan, false);
    else if (cat === '前程') catLines = careerSection(pan);
    else if (cat === '考试') catLines = examSection(pan, true);
    else if (cat === '出行') catLines = travelSection(pan);
    else if (cat === '失物') catLines = lostSection(pan);
    else if (cat === '官讼') catLines = lawsuitSection(pan);
    else if (cat === '家宅') catLines = houseSection(pan);
    else if (cat === '胎产') catLines = pregnancySection(pan);
    else if (cat === '天时') catLines = weatherSection(pan);
    secs.push(section('分门 · ' + cat, '门', catLines, CAT_DISCLAIMER[cat] || ''));

    // 应期
    const report = { leiZhi: [], factors: [], verdict: null };
    const cfg = CAT_LEI[cat];
    if (cat === '婚姻') {
      const lq = pan.sex !== '女' ? '妻财' : '官鬼';
      report.leiZhi = uniq(findCells(pan, (c) => c.lq === lq).map((x) => x.c.zhi));
    } else if (cfg && cfg.lq.length) {
      report.leiZhi = uniq(findCells(pan, (c) => cfg.lq.includes(c.lq)).map((x) => x.c.zhi));
    }
    const yq = buildYingqi(pan, cat, report);
    const yqLines = yq.map((x) => ({ label: `${x.type}应`, text: `${x.date}（${x.zhi}${x.type}）— ${x.why}`, tone: '' }));
    if (!yqLines.length) yqLines.push({ label: '应期', text: '盘面无明显应期可取，宜以现实节点为准。', tone: '' });
    secs.push(section('应期', '期', yqLines, '应期取类神值日、末传值日与空亡填实/冲空，属传统取象，不是确定日期。'));

    return { sections: secs, leiZhi: report.leiZhi };
  }

  function analyze(pan, cat) {
    cat = cat || pan.category || '通用';
    const { sections, leiZhi } = buildSections(pan, cat);
    const sc = passScore(pan, cat);
    const sikeLine = pan.sikeCells.map((c) => c.gan + c.zhi).join('／');
    const chuanLine = pan.chuan.map((c) => (c.gan || '') + c.zhi).join(' → ');
    const headline = `${pan.day}日 ${pan.jiang}将 ${pan.shi}时 · ${pan.keti}${pan.ketiSub ? '（' + pan.ketiSub + '）' : ''} · 三传 ${chuanLine}`;
    const summary = `四课 ${sikeLine}；三传 ${chuanLine}。${sc.verdict.note}`;
    return {
      cat,
      headline,
      summary,
      verdict: sc.verdict,
      factors: sc.factors,
      sections,
      leiZhi,
      disclaimer: '以上为传统六壬象义整理，仅供文化研究与参考，不构成医疗、法律、投资、婚恋等现实决策建议。'
    };
  }

  /* ---------------- 盘面事实卡 ---------------- */
  const SHI_GAN_MU = XS.SHI_GAN_MU || { 甲: '未', 乙: '戌', 丙: '戌', 丁: '丑', 戊: '戌', 己: '丑', 庚: '丑', 辛: '辰', 壬: '辰', 癸: '未' };
  const WX_MU = XS.WX_MU || { 木: '未', 火: '戌', 土: '戌', 金: '丑', 水: '辰' };

  function wxStateOf(pan, zhi) {
    const mw = XS.WX_Z[pan.jian] || '土';
    const w = XS.WX_Z[zhi];
    if (!w) return '';
    if (w === mw) return '旺';
    if (XS.SHENG[mw] === w) return '相';
    if (XS.SHENG[w] === mw) return '休';
    if (XS.KE[w] === mw) return '囚';
    return '死';
  }
  function muKindOf(pan, zhi) {
    const st = wxStateOf(pan, zhi);
    return (st === '旺' || st === '相') ? '库' : '墓';
  }
  function dayTombsOf(pan) {
    const gan = SHI_GAN_MU[pan.dayGan] || '';
    const wx = WX_MU[XS.WX_G[pan.dayGan]] || '';
    return { gan, wx, ganKind: gan ? muKindOf(pan, gan) : '', wxKind: wx ? muKindOf(pan, wx) : '' };
  }
  function positionsOf(pan, pred) {
    const out = [];
    const names = ['干上', '干阴', '支上', '支阴'];
    (pan.sikeCells || []).forEach(function (c, i) {
      if (pred(c)) out.push(names[i] + c.zhi + (c.kong ? '(空)' : ''));
    });
    (pan.chuan || []).forEach(function (c) {
      if (pred(c)) out.push((c.label || '') + c.zhi + (c.kong ? '(空)' : ''));
    });
    if (pan.benming && pan.benming.shang && pred(pan.benming.shang)) out.push('本命上' + pan.benming.shang.zhi + (pan.benming.shang.kong ? '(空)' : ''));
    if (pan.xingnian && pan.xingnian.shang && pred(pan.xingnian.shang)) out.push('行年上' + pan.xingnian.shang.zhi + (pan.xingnian.shang.kong ? '(空)' : ''));
    return out;
  }
  function fillSourcesOf(pan, zhi) {
    const src = [];
    if (pan.jian === zhi) src.push('月建（当令填实）');
    if (pan.shi === zhi) src.push('占时');
    if (pan.ming === zhi) src.push('本命');
    if (pan.nian === zhi) src.push('行年');
    if ((pan.taishui || pan.yearZhi) === zhi) src.push('太岁');
    return src;
  }
  function cellDetail(pan, c, extra) {
    const parts = [];
    parts.push('将' + (c.jiang || '—'));
    parts.push('亲' + (c.lq || relToDay(pan, c.zhi).lq));
    parts.push('旺衰' + wxStateOf(pan, c.zhi));
    parts.push('长生' + (c.cs || '—'));
    parts.push('遁干' + (c.gan || '无'));
    if (c.kong) parts.push('旬空');
    const t = dayTombsOf(pan);
    if (t.wx && c.zhi === t.wx) parts.push('日干五行墓(' + t.wxKind + ')');
    if (t.gan && t.gan !== t.wx && c.zhi === t.gan) parts.push('十干墓对照(仅对照不作断)');
    if (extra) parts.push(extra);
    return parts.join('·');
  }
  function liuqinLine(pan) {
    return ['兄弟', '子孙', '妻财', '官鬼', '父母'].map(function (lq) {
      const arr = positionsOf(pan, function (c) { return c.lq === lq; });
      return lq + '：' + (arr.length ? arr.join('、') : '不现');
    }).join('；');
  }
  function shaPositionsLine(pan) {
    const byName = {};
    ZHI.forEach(function (z) {
      (pan.shensha[z] || []).forEach(function (s) {
        if (KEY_SHA.indexOf(s.name) < 0) return;
        if (!byName[s.name]) byName[s.name] = [];
        let item = null;
        for (const it of byName[s.name]) if (it.z === z) { item = it; break; }
        if (!item) { item = { z: z, src: [] }; byName[s.name].push(item); }
        if (s.src && item.src.indexOf(s.src) < 0) item.src.push(s.src);
      });
    });
    return KEY_SHA.filter(function (n) { return byName[n]; }).map(function (n) {
      return n + '：' + byName[n].map(function (it) {
        const pos = positionsOf(pan, function (c) { return c.zhi === it.z; });
        return it.z + (it.src.length ? '(' + it.src.join('/') + ')' : '') + '→' + (pos.length ? pos.join('/') : '不入课传');
      }).join('；');
    }).join('\n');
  }

  /* ---------------- 盘面文本 ---------------- */
  function panToText(pan) {
    const cal = pan.cal || {};
    const c = cal.correct ? `${cal.correct.y}-${String(cal.correct.m).padStart(2, '0')}-${String(cal.correct.d).padStart(2, '0')} ${String(cal.correct.h).padStart(2, '0')}:${String(cal.correct.min).padStart(2, '0')}` : '手排';
    const sz = cal.sizhu ? [cal.sizhu.year, cal.sizhu.month, cal.sizhu.day, cal.sizhu.hour].filter(Boolean).join(' ') : '';
    const tp = ZHI.map((d) => d + '→' + pan.tp[d]).join(' ');
    const sha = ZHI.map((z) => (pan.shensha[z] || []).length ? z + '[' + (pan.shensha[z] || []).map((s) => s.name + (s.src ? '(' + s.src + ')' : '')).join('·') + ']' : '').filter(Boolean).join(' ');
    const sike = pan.sikeCells.map((x, i) => ['干上', '干阴', '支上', '支阴'][i] + '：' + (x.gan || '') + x.zhi + '(' + x.jiang + '·' + x.lq + (x.kong ? '·空' : '') + ')').join(' ');
    const chuan = pan.chuan.map((x) => x.label + '：' + (x.gan || '') + x.zhi + '(' + x.jiang + '·' + x.lq + (x.kong ? '·空' : '') + ')').join(' ');
    const ge = chuanGe(pan);
    const geLine = ge.length ? '格：' + ge.map((g) => g.name + (g.tier ? '〔' + tierLabelOf(g.tier) + '〕' : '') + (g.note ? '（' + g.note + '）' : '')).join('；') : '';
    const ws = pan.wangshuai || {};
    const t = dayTombsOf(pan);
    const muLine = `墓库（正断只认五行墓；十干墓仅括号对照、不作断）：日干${pan.dayGan}五行${ws.dayWx || XS.WX_G[pan.dayGan]}墓=${t.wx || '—'}（${t.wxKind || '—'}）｜十干墓对照=${t.gan || '—'}（${t.gan === t.wx ? '与五行墓同支' : '五行长生为' + (XS.changsheng(pan.dayGan, t.gan) || '—')}，仅对照不作断）` +
      (pan.ming && ZHI.includes(pan.ming) ? `｜本命${pan.ming}（${XS.WX_Z[pan.ming]}）五行墓=${WX_MU[XS.WX_Z[pan.ming]]}（${muKindOf(pan, WX_MU[XS.WX_Z[pan.ming]])}）` : '') +
      (pan.nian && ZHI.includes(pan.nian) ? `｜行年${pan.nian}（${XS.WX_Z[pan.nian]}）五行墓=${WX_MU[XS.WX_Z[pan.nian]]}（${muKindOf(pan, WX_MU[XS.WX_Z[pan.nian]])}）` : '');
    const kongLine = `空亡：${pan.kong.map(function (z) {
      const fs = fillSourcesOf(pan, z);
      const pos = positionsOf(pan, function (x) { return x.zhi === z; });
      return z + '（填实源：' + (fs.length ? fs.join('/') : '无') + '；落位：' + (pos.length ? pos.join('/') : '不在课传年命') + '）';
    }).join('；')}`;
    const sikeDetail = pan.sikeCells.map(function (x, i) {
      const pos = ['干上', '干阴', '支上', '支阴'][i];
      return `${pos} ${(x.gan || '') + x.zhi}：${cellDetail(pan, x, '下神' + (x.lower || x.di || '—'))}`;
    }).join('\n');
    const chuanDetail = pan.chuan.map(function (x) {
      return `${x.label} ${(x.gan || '') + x.zhi}：${cellDetail(pan, x, '临地盘' + (x.di || '—'))}`;
    }).join('\n');
    let nian = '';
    if (pan.benming) {
      const m = pan.benming.shang;
      let ex = '';
      const mu = WX_MU[XS.WX_Z[pan.ming]];
      if (mu && m.zhi === mu) ex = '本命支五行墓(' + muKindOf(pan, m.zhi) + ')';
      nian += `本命${pan.ming}上见${(m.gan || '') + m.zhi}：${cellDetail(pan, m, ex)}；`;
      if (m.kong) nian += '命上落空（禄命无根）；';
    }
    if (pan.xingnian) {
      const m = pan.xingnian.shang;
      let ex = '';
      const mu = WX_MU[XS.WX_Z[pan.nian]];
      if (mu && m.zhi === mu) ex = '行年支五行墓(' + muKindOf(pan, m.zhi) + ')';
      nian += `行年${pan.nian}上见${(m.gan || '') + m.zhi}：${cellDetail(pan, m, ex)}；`;
      if (m.kong) nian += '年上落空（当年之事易虚）；';
    }
    const dayState = wxStateOf(pan, pan.dayZhi);
    return [
      `【大六壬盘】${c}${pan.cal && pan.cal.correct && pan.cal.correct.offsetMin ? '（真太阳时）' : ''}`,
      `四柱：${sz || pan.day + '日'}`,
      `课式：${pan.day}日 ${pan.jiang}将 ${pan.shi}时 · 月建${pan.jian} · ${pan.xun}旬 · 旬空${pan.kong.join('')} · 课体${pan.keti}${pan.ketiSub ? '（' + pan.ketiSub + '）' : ''}`,
      `旺衰：日干${pan.dayGan}属${ws.dayWx || XS.WX_G[pan.dayGan]}，月令${pan.jian}属${ws.monthWx || XS.WX_Z[pan.jian]}，日干${ws.state || ''}；日支${pan.dayZhi}属${XS.WX_Z[pan.dayZhi]}，${dayState}`,
      `流派取法：${schoolShort(pan)}`,
      muLine,
      kongLine,
      geLine,
      `四课：${sike}`,
      `四课详：\n${sikeDetail}`,
      `三传：${chuan}`,
      `三传详：\n${chuanDetail}`,
      `天盘（地盘→天盘）：${tp}`,
      `六亲现处（四课三传年命）：${liuqinLine(pan)}`,
      `神煞：${sha}`,
      `神煞落位（支(起例来源)→课传年命落位）：\n${shaPositionsLine(pan)}`,
      nian ? `年命：${nian}` : '',
      pan.question ? `占事：${pan.category || '通用'}｜${pan.question}` : `占事：${pan.category || '通用'}`
    ].filter(Boolean).join('\n');
  }

  function panSignature(pan) {
    return pan.sikeCells.map((c) => c.zhi).join('') + '|' + pan.chuan.map((c) => c.zhi).join('');
  }

  root.XSA = { CATS, CAT_LEI, analyze, panToText, panSignature, relToDay, JIANG_MEAN, CAT_DISCLAIMER, sanchuanPattern, chuanGe, keTiGeDetail, readTierOf, tierLabelOf, findCells, findJiang, findShaCells, shaNames, buildYingqi, wxStateOf, muKindOf, dayTombsOf, positionsOf, cellDetail, fillSourcesOf, SCHOOL_SHORT, schoolShort, schoolNote };
})(typeof window !== 'undefined' ? window : globalThis);
