/* 大六壬·玄枢 —— 本课触发判据与本门必答（确定性）
 * 依赖：XS（排盘）、XSP（自动识格）、XSA（象解/盘面事实）。
 * 作用：把「库里有判据但模型看不到」变为「按盘自动列出本课触发条文 + 本门必答事实」，
 *       并提供输出漏项检查与补断提示。只作传统文化参考，不作现实决策依据。
 */
(function (root) {
  'use strict';
  var XS = root.XS;
  var XSP = root.XSP;
  var XSA = root.XSA;

  var SHI_GAN_MU = (XS && XS.SHI_GAN_MU) || { 甲: '未', 乙: '戌', 丙: '戌', 丁: '丑', 戊: '戌', 己: '丑', 庚: '丑', 辛: '辰', 壬: '辰', 癸: '未' };
  var WX_MU = (XS && XS.WX_MU) || { 木: '未', 火: '戌', 土: '戌', 金: '丑', 水: '辰' };
  var GUI = {
    甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
    乙: ['子', '申'], 己: ['子', '申'],
    丙: ['亥', '酉'], 丁: ['亥', '酉'],
    壬: ['巳', '卯'], 癸: ['巳', '卯'],
    辛: ['午', '寅']
  };
  var CAT_ALIAS = { 官: '功名', 试: '考试', 病: '疾病', 财: '财运', 婚: '婚姻', 行: '出行', 失: '失物', 讼: '官讼', 宅: '家宅', 胎: '胎产', 其他: '通用' };
  var CAT_CHAIN = {
    '通用': '谁问→问哪件事→现在到哪一步→要问成不成／何时／何果',
    '终身': '此人→一生格局→出身／学业／事业／家口各阶段→靠什么活、寿数家口如何',
    '财运': '谁求财／谁欠谁→求财或讨债事体→找项目→投入→回收（或催讨→对方给不给）→到手／落空、数额',
    '婚姻': '谁与谁、现在在一起还是未在一起→恋爱／复合／婚配→相识→相处→成婚（或冲突→分合）→成不成、回不回',
    '疾病': '谁病、何病框架（中医辨证／现代医学）→问病名／有无救／愈期→起病→诊治→转归→生死、愈期',
    '功名': '谁求官／升迁→哪一级、哪一关→报名→考核／笔试→面试→任命→成不成、名次',
    '前程': '谁问前程→事业方向／去留→选路→变动→落点→哪条路成、何时动',
    '考试': '谁考、考什么→科名还是差遣→备考→笔试→面试→录取→过不过、哪一关败',
    '出行': '谁行、去哪→出行事体→启程→途中→到达／返回→去得成否、平安否、归期',
    '失物': '谁失何物→失物事体→遗失→寻找→归还→找回能不能、在内在外、被谁拿',
    '官讼': '谁与谁、因何事→诉讼／纠纷→立案→审理→判决→罪成不成、胜负、何时了结',
    '家宅': '谁家、何宅→宅运／迁居／买卖→现状→动土／交易→入住→吉凶、动不动、成不成',
    '胎产': '谁孕、第几胎→问男女／产期／顺难→怀胎→临产→母子→男女、顺剖、平安',
    '天时': '问何地（干＝外／陆／天，支＝内／海／地，随题面定）→何天气→起风→登陆→降雨→会否登陆、成灾与否'
  };
  var TIER_PRIO = { strong: 0, method: 1, 'ge-chuan': 2, 'bifa-struct': 3, weak: 4, 'ge-kong': 5, 'ge-lu': 6, look: 7, 'ge-jiang': 8, 'ge-gz': 9, 'bifa-sha': 10, 'bifa-li': 11 };
  var TIER_LABEL = { strong: '强课体', weak: '弱课体', look: '景观课体', method: '取传课体', 'ge-chuan': '传格', 'ge-kong': '空墓鬼格', 'ge-lu': '禄马贵格', 'ge-jiang': '神将格', 'ge-gz': '干支格', 'bifa-struct': '毕法·结构', 'bifa-sha': '毕法·神煞', 'bifa-li': '毕法·理气' };
  var STRONG_STRUCT = ['伏吟', '间传', '独足', '返吟', '顾祖', '闭口', '涉害', '极阴'];
  var STRONG_MEN = ['铸印', '昴星', '别责', '斩关'];
  var WEAK_14 = ['天网', '天网自裹', '弹射', '玄胎', '比用', '盘珠', '周遍', '无禄', '遥克', '登三天', '三交', '三奇', '三阳', '赘婿'];
  function canonReadName(name) {
    var n = String(name || '');
    if (n.indexOf('间传') === 0) return '间传';
    if (n === '比用') return '知一';
    if (n === '高盖') return '轩盖（高盖）';
    if (n === '前后引从') return '引从';
    return n;
  }
  function readTierOf(name) {
    if (XSA && typeof XSA.readTierOf === 'function') return XSA.readTierOf(name);
    var n = canonReadName(name);
    if (STRONG_MEN.indexOf(n) >= 0) return '强课体·义随门（先定门义再压，不压吉凶）';
    if (STRONG_STRUCT.indexOf(n) >= 0) return '强课体·结构义不变（压结构不压吉凶）';
    if (WEAK_14.indexOf(n) >= 0) return '弱课体（只作提示，一句带过，不压用神）';
    var e = XSP && XSP.lookup ? XSP.lookup(name) : null;
    var t = e ? e.t : '';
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
  var LQS = ['兄弟', '子孙', '妻财', '官鬼', '父母'];
  var REL_NAMES = { '兄弟': '兄弟', '父母': '父母', '子孙': '子孙', '妻财': '妻财', '官鬼': '官鬼' };

  function normCat(cat) { return CAT_ALIAS[cat] || cat || '通用'; }
  function posOf(pan, pred) { return XSA.positionsOf(pan, pred); }
  function zhiPos(pan, z) { return posOf(pan, function (c) { return c.zhi === z; }); }
  function allCells(pan) { return (pan.sikeCells || []).concat(pan.chuan || []); }
  function cellGZ(c) { return (c.gan || '') + c.zhi; }
  function cellBrief(pan, c) {
    if (!c) return '无';
    return cellGZ(c) + '（' + XSA.cellDetail(pan, c) + '）';
  }
  function posList(ps) { return ps && ps.length ? ps.join('、') : '不现'; }
  function lqCells(pan, lq) { return XSA.findCells(pan, function (c) { return c.lq === lq; }); }
  function lqCellsMany(pan, lqs) { return XSA.findCells(pan, function (c) { return lqs.indexOf(c.lq) >= 0; }); }
  function jiangCells(pan, names) { return XSA.findCells(pan, function (c) { return names.indexOf(c.jiang) >= 0; }); }
  function shaCells(pan, names) {
    return XSA.findCells(pan, function (c) {
      return (c.sha || []).some(function (s) { return names.indexOf(s.name) >= 0; });
    });
  }
  function briefFound(arr) {
    if (!arr || !arr.length) return '不现';
    return arr.map(function (x) {
      return x.pos + cellGZ(x.c) + (x.c.jiang ? '乘' + x.c.jiang : '') + (x.c.kong ? '(空)' : '');
    }).join('、');
  }
  function shaBrief(pan, names) {
    var arr = shaCells(pan, names);
    var present = [];
    names.forEach(function (n) {
      var bs = [];
      XS.ZHI.forEach(function (z) {
        ((pan.shensha && pan.shensha[z]) || []).forEach(function (s) {
          var key = z + (s.src ? '(' + s.src + ')' : '');
          if (s.name === n && bs.indexOf(key) < 0) bs.push(key);
        });
      });
      if (bs.length) present.push(n + '：' + bs.join('/'));
    });
    var inC = arr.length ? arr.map(function (x) { return x.pos + cellGZ(x.c) + (x.c.kong ? '(空)' : ''); }).join('、') : '不进四课三传年命';
    return (present.length ? present.join('；') : names.join('/') + '：不现') + ' → ' + inC;
  }
  function shaBranches(pan, name) {
    var out = [];
    XS.ZHI.forEach(function (z) {
      ((pan.shensha && pan.shensha[z]) || []).forEach(function (s) {
        if (s.name === name) {
          var tag = z + (s.src ? '(' + s.src + ')' : '');
          if (out.indexOf(tag) < 0) out.push(tag);
        }
      });
    });
    return out;
  }
  function hasShaCell(pan, cell, name) {
    return (cell.sha || []).some(function (s) { return s.name === name; });
  }
  function fillOf(pan, z) { return XSA.fillSourcesOf(pan, z); }
  function tombOf(pan) { return XSA.dayTombsOf(pan); }
  function muTag(pan, z) { return XSA.muKindOf(pan, z); }
  function relationByWx(a, b) {
    if (!a || !b) return '';
    if (a === b) return '比和';
    if (XS.SHENG[a] === b) return a + '生' + b;
    if (XS.SHENG[b] === a) return b + '生' + a;
    if (XS.KE[a] === b) return a + '克' + b;
    return b + '克' + a;
  }
  function catLei(pan, cat) {
    if (cat === '婚姻') {
      return { lq: [pan.sex !== '女' ? '妻财' : '官鬼'], jiang: ['六合', '天后', '太阴'], sha: ['桃花', '天喜'] };
    }
    var cfg = XSA.CAT_LEI && XSA.CAT_LEI[cat];
    return cfg || { lq: [], jiang: [], sha: [] };
  }
  function leiLqList(pan, cat) { return catLei(pan, cat).lq || []; }

  /* ---------------- 自动识格 → 触发判据 ---------------- */
  function geTriggers(pan) {
    if (!XSP || !XSP.detect) return [];
    var list = [];
    var seen = {};
    try {
      (XSP.detect(pan) || []).forEach(function (g) {
        if (seen[g.name]) return;
        seen[g.name] = 1;
        var e = XSP.lookup ? XSP.lookup(g.name) : null;
        if (!e) return;
        var prio = ['strong', 'method', 'weak', 'bifa-struct', 'bifa-sha', 'bifa-li', 'ge-kong', 'ge-lu', 'ge-jiang', 'ge-gz', 'ge-chuan'].indexOf(e.t) >= 0 ? 1 : 2;
        list.push({
          kind: '格',
          name: e.n,
          tier: e.t,
          tierLabel: TIER_LABEL[e.t] || e.t,
          readTier: readTierOf(e.n),
          gate: '通用',
          cond: e.c,
          read: e.r + (g.note ? '（本盘注：' + g.note + '）' : ''),
          src: (e.s || '判据库') + (e.i ? '·第' + e.i + '法' : ''),
          prio: prio,
          sortKey: (TIER_PRIO[e.t] == null ? 99 : TIER_PRIO[e.t])
        });
      });
    } catch (err) {}
    list.sort(function (a, b) { return a.sortKey - b.sortKey; });
    return list.map(function (it, i) { it.id = 'G' + String(i + 1).padStart(2, '0'); return it; });
  }

  /* ---------------- 规则触发器（盘面直接可见的关键点） ---------------- */
  function customTriggers(pan, cat) {
    var out = [];
    var t = tombOf(pan);
    var ch = pan.chuan || [];
    var last = ch[2];
    var mid = ch[1];
    var first = ch[0];
    var cells = allCells(pan);
    var all = cells.slice();
    if (pan.benming && pan.benming.shang) all.push(pan.benming.shang);
    if (pan.xingnian && pan.xingnian.shang) all.push(pan.xingnian.shang);
    var dayGan = pan.dayGan, dayZhi = pan.dayZhi;
    var dayState = pan.wangshuai && pan.wangshuai.state;

    function add(name, gate, cond, read, src, prio, gates) {
      out.push({ kind: '机', name: name, gate: gate || '通用', cond: cond, read: read, src: src || '判据库', prio: prio || 1, gates: gates || null });
    }

    // 1. 日干墓库两套（十干墓/五行墓）落位
    if (t.gan || t.wx) {
      var pGan = t.gan ? zhiPos(pan, t.gan) : [];
      var pWx = t.wx ? zhiPos(pan, t.wx) : [];
      if (pGan.length || pWx.length) {
        var cond = '日干' + dayGan + '：十干墓' + t.gan + '（' + t.ganKind + '，落位：' + posList(pGan) + '）；五行' + (XS.WX_G[dayGan] || '') + '墓' + t.wx + '（' + t.wxKind + '，落位：' + posList(pWx) + '）';
        add('日干墓库（十干墓/五行墓两套）', '通用', cond,
          '墓有两套：十干墓与五行墓都要查，别只认一套；旺则为库（能住能进、能存能用），衰则为墓（陷进去）；财旺之课先问这财是不是墓神（财支＝日干或本命之墓＝迷眼之财，读墓不读财）。',
          '铁律42·财门①⅕·368/595', 1);
      }
    }

    // 2. 本命上神为命支五行墓
    if (pan.benming && pan.benming.shang) {
      var m = pan.benming.shang;
      var muMing = WX_MU[XS.WX_Z[pan.ming]];
      if (muMing && m.zhi === muMing) {
        add('命上见本命五行墓', '通用',
          '本命' + pan.ming + '（' + XS.WX_Z[pan.ming] + '）上神' + cellGZ(m) + '为' + muMing + '（' + muTag(pan, m.zhi) + '）',
          '本命上神见本命之墓（如巳命上戌为火墓）；368 原案例以墓库读财/运，先分旺库衰墓，再谈吉凶。',
          '铁律42·368', 1);
      }
    }

    // 3. 官门三断：帘幕临干 / 魁度天门 / 二贵相冲
    if (pan.sikeCells && pan.sikeCells[0] && pan.sikeCells[0].jiang === '贵人') {
      add('帘幕临干', '官', '干上神' + cellGZ(pan.sikeCells[0]) + '乘贵人（按日干起例：甲戊庚丑未、乙己子申、丙丁亥酉、壬癸卯巳、辛寅午；丑未只在甲戊庚日算）',
        '帘幕临干＝官门线索（旧读下野不从政、落选），不是硬否决；先查该位旺不旺、有没有填源（月建／年命／末传日德贵人马），旺或有填者只降过程层，要判落选须另举无力、被克且无填源的硬证（2026-12-15 改）。',
        '铁律45·官门青龙取象', 1, ['功名', '考试', '前程', '通用']);
    }
    var kui = posOf(pan, function (c) { return c.zhi === '戌' && c.di === '亥'; });
    if (kui.length) {
      add('魁度天门', '官', '戌临亥：' + kui.join('、'),
        '魁度天门（戌临亥）＝收官那一步的阻象线索；先查该位旺衰与填源（月建／年命／末传日德贵人马），旺／有填者只作过程层，不单凭此判不成（2026-12-15 改）。',
        '铁律45/61·322', 1);
    }
    var gp = GUI[dayGan] || [];
    if (gp.length === 2 && XS.chong(gp[0]) === gp[1]) {
      var a = zhiPos(pan, gp[0]), b = zhiPos(pan, gp[1]);
      if (a.length && b.length) {
        add('二贵相冲', '官', dayGan + '日两贵' + gp[0] + gp[1] + '同见而相冲（' + posList(a) + '；' + posList(b) + '）',
          '二贵相冲（甲戊庚日丑未两贵同见而相冲）＝少声援线索，不是硬否决；先查该位旺衰填源，旺／有填者只作过程层（2026-12-15 改）；丑未只在甲戊庚日算，不许无条件把丑未当幕贵。',
          '铁律45', 1, ['功名', '考试', '前程', '通用']);
      }
    }

    // 3½. 官门末传带日德／贵人／马：先记成，再谈应期曲折（2026-12-15）
    var guanCats = ['功名', '前程', '考试', '通用'];
    var gGui = GUI[dayGan] || [];
    var maZ = XS.MA && XS.MA[dayZhi];
    var lastHasDe = !!(last && XS.DE && XS.DE[dayGan] === last.zhi);
    var lastHasGui = !!(last && last.jiang === '贵人');
    var lastHasMa = !!(last && maZ && last.zhi === maZ);
    if (last && guanCats.indexOf(cat) >= 0) {
      var gdTags = [];
      if (lastHasGui) gdTags.push('乘贵人');
      if (gGui.length && last.zhi === gGui[0]) gdTags.push('昼贵');
      if (lastHasDe) gdTags.push('带日德');
      if (lastHasMa) gdTags.push('带驿马');
      if (hasShaCell(pan, last, '天马')) gdTags.push('带天马');
      if (gdTags.length) {
        add('官门末传贵德马', '官', '末传' + cellGZ(last) + '：' + gdTags.join('、'),
          '官门末传带日德／贵人／马者先记成，再谈应期曲折；末传归贵人＝有人托底、非孤身；末传巳带日德／昼贵／日马＝归计落贵人，不是空亡；巳休绝、临戌为狱、贵临狱、贵受克只写过程（托的人眼下不周全、要多跑一趟），不否定结果（2026-12-15 改）。',
          '铁律49·官门改', 1, ['功名', '前程', '考试', '通用']);
      }
    }

    // 3¾. 官门三样同向：断轮＋六仪＋末传贵人日德须合并（2026-12-15）
    if (last && mid && first && guanCats.indexOf(cat) >= 0) {
      var detNames = [];
      try { if (XSP && XSP.detect) detNames = (XSP.detect(pan) || []).map(function (g) { return g.name; }); } catch (err) {}
      var hasDuanlun = detNames.indexOf('断轮') >= 0 || (first.zhi + mid.zhi + last.zhi) === '申午辰' || !!(pan.tp && pan.tp['申'] === '卯' && first.zhi === '卯');
      var hasLiuyi = !!(pan.xun && pan.xun[1] && [first.zhi, mid.zhi, last.zhi].indexOf(pan.xun[1]) >= 0);
      if (hasDuanlun && hasLiuyi && (lastHasDe || lastHasGui || lastHasMa)) {
        var sanCond = '三传' + first.zhi + mid.zhi + last.zhi + (hasDuanlun ? '断轮' : '') + '；旬首' + (pan.xun || '') + '六仪入传；末传' + cellGZ(last) +
          ((lastHasDe ? '带日德' : '') + (lastHasGui ? '乘贵人' : '') + (lastHasMa ? '带日马' : '') || '见贵德马');
        add('官门三样同向', '官', sanCond,
          '断轮（轮转改任、官职迁擢）＋六仪旬首＋末传贵人日德三样同向须合并读成一件事，不拆开互相抵消；末传归贵人＝有人托底、非孤身（2026-12-15 改）。',
          '铁律45·官门三样合并', 1, ['功名', '前程', '考试', '通用']);
      }
    }

    // 3⅞. 干上空亡得占时同支填源：占时即填只改应期不改性质（2026-12-15）
    var ganShang = pan.sikeCells && pan.sikeCells[0];
    if (ganShang && ganShang.kong && pan.shi === ganShang.zhi && guanCats.indexOf(cat) >= 0) {
      add('干上占时填源', '官', '干上' + cellGZ(ganShang) + '旬空，占时即' + pan.shi + '（占时同支填实）',
        '占时即填：干上空亡得占时同支为填源（填空五源之一），只改应期不改性质，不读虚名落空；官门干上申空乘玄武同此读（2026-12-15 改）。',
        '铁律60·官门填源', 1, ['功名', '前程', '考试', '通用']);
    }

    // 4. 空亡相关：末传空、中传空、中末空、末空兼病墓死绝、填空源
    if (last && last.kong) {
      add('末传旬空', '通用', '末传' + cellGZ(last) + '落旬空（长生' + (last.cs || '—') + '）',
        '末传空两读：末为鬼而空＝鬼无力可解；末为墓/财/父母/子孙而空＝局断无后（重）；末空总体不入通用凶格，须结合中初传与所问，不可单凭末空判凶。',
        '铁律4·601', 1);
    }
    if (mid && mid.kong) {
      add('中传旬空', '通用', '中传' + cellGZ(mid) + '落旬空',
        '中传空＝断桥折腰（601 唯一立得住的空亡条款）：问成不成＝半途落空；问断没断/通不通＝中途断了；问还有没有下文＝到此为止。',
        '铁律36·601', 1);
    }
    if (first && mid && last && !first.kong && mid.kong && last.kong) {
      add('中末空而初实', '通用', '初传' + first.zhi + '实，中传' + mid.zhi + '、末传' + last.zhi + '皆空',
        '中末空而初实＝不行传，事停中段，不是结局为空；退回干支二处分断。',
        '总则·中末空', 2);
    }
    if (last && last.kong && ['病', '死', '墓', '绝'].indexOf(last.cs) >= 0) {
      add('末传空兼病墓死绝', '通用', '末传' + cellGZ(last) + '旬空且十二长生为' + last.cs,
        '末传空而兼病/墓/死/绝：这一局结算不下来，禁在末传取应期，退取初传；冲实能解空，解不了病。',
        '铁律31', 1);
    }
    var fillParts = [];
    (pan.kong || []).forEach(function (z) {
      var fs = fillOf(pan, z);
      if (fs.length) fillParts.push(z + '←' + fs.join('/'));
    });
    if (fillParts.length) {
      add('空亡有填实源', '通用', '旬空' + (pan.kong || []).join('') + '：' + fillParts.join('；'),
        '空亡先查填空五源（月建·本命·太岁·占时·行年）：月建填实＝当令不为空，不许再写落空/拿不到，只把应期落本月；占时/太岁/本命/行年同支亦为填实源，先查冲空/出空。',
        '铁律36·填空五源', 1);
    }

    // 5. 年命上神空 / 死墓绝
    if (pan.benming && pan.benming.shang && pan.benming.shang.kong) {
      add('本命上神旬空', '通用', '本命' + pan.ming + '上见' + cellGZ(pan.benming.shang) + '落空',
        '命上落空＝禄命无根；查五源填实与冲空，不可只作拖延。',
        '铁律7·年命第二张盘', 1);
    }
    if (pan.xingnian && pan.xingnian.shang && pan.xingnian.shang.kong) {
      add('行年上神旬空', '通用', '行年' + pan.nian + '上见' + cellGZ(pan.xingnian.shang) + '落空',
        '年上落空＝当年之事易虚；查五源填实与冲空。',
        '铁律7·年命第二张盘', 1);
    }
    var nm = [];
    if (pan.benming && pan.benming.shang) {
      var ms = pan.benming.shang;
      if (['死', '墓', '绝'].indexOf(ms.cs) >= 0 || ms.zhi === t.gan || ms.zhi === t.wx) nm.push('本命上' + cellGZ(ms) + (ms.cs ? '（长生' + ms.cs + '）' : ''));
    }
    if (pan.xingnian && pan.xingnian.shang) {
      var xs = pan.xingnian.shang;
      if (['死', '墓', '绝'].indexOf(xs.cs) >= 0 || xs.zhi === t.gan || xs.zhi === t.wx) nm.push('行年上' + cellGZ(xs) + (xs.cs ? '（长生' + xs.cs + '）' : ''));
    }
    if (nm.length) {
      add('年命上神见死墓绝/日墓', '通用', nm.join('；'),
        '年命是第二张盘：命上/年上见墓、死神、死气、空即压命；先分旺库衰墓，再定轻重。',
        '铁律7', 1);
    }

    // 6. 墓发用
    if (first && (first.zhi === t.gan || first.zhi === t.wx)) {
      add('墓发用', '通用', '初传' + cellGZ(first) + '为日干墓（十干墓' + t.gan + '/五行墓' + t.wx + '；' + muTag(pan, first.zhi) + '）',
        '墓发用＝事到收尾，不论墓的是谁；凶象的空是冲实之月应凶，不是减免。',
        '病门㉞·㊱', 1);
    }

    // 7. 本门类神现处 / 空 / 墓 / 闭口 / 不现
    var lqs = leiLqList(pan, cat);
    if (cat !== '通用' && lqs.length) {
      var cls = lqCellsMany(pan, lqs);
      if (!cls.length) {
        add('本门类神不现', '本门', '本门类神（' + lqs.join('/') + '）不入四课三传年命',
          '类神不现＝事象不显；先看支上与末传，不可硬造类神；失物/胎产等门另有硬规（类神三传、子孙胎神不现之否决组合）。',
          '毕法·所筮不入仍凭类', 1);
      } else {
        var kongCls = cls.filter(function (x) { return x.c.kong; });
        if (kongCls.length) {
          add('类神落空', '本门', '类神' + lqs.join('/') + '：' + kongCls.map(function (x) { return x.pos + cellGZ(x.c); }).join('、') + '落空',
            '类神落空＝先虚后实/此刻未见；查五源填实与出空/冲空，不单独否最终成败。',
            '铁律3/36', 1);
        }
        var muCls = cls.filter(function (x) { return x.c.cs === '墓' || x.c.zhi === t.gan || x.c.zhi === t.wx; });
        if (muCls.length) {
          add('类神入墓', '本门', '类神' + lqs.join('/') + '：' + muCls.map(function (x) { return x.pos + cellGZ(x.c) + '（' + (x.c.cs === '墓' ? '五行墓' : '日干墓') + '）'; }).join('、'),
            '类神入墓：旺则为库、衰则为墓；财门先问这财是不是墓神，财支＝日干或本命之墓＝迷眼之财，读墓不读财。',
            '铁律42·368/595', 1);
        }
        var biCls = cls.filter(function (x) { return hasShaCell(pan, x.c, '闭口') || x.c.zhi === '戌' || x.c.zhi === '亥'; });
        if (biCls.length) {
          add('类神乘闭口', '本门', '类神' + lqs.join('/') + '：' + biCls.map(function (x) { return x.pos + cellGZ(x.c); }).join('、') + '临闭口（戌亥）',
            '闭口压在类神上，先读封住/否（马乘闭口＝动不了、财乘闭口＝不松口、官乘闭口＝不予须该位无力或被克）；先查该位旺衰与填源，旺／有填者只降过程层，不单凭闭口判不予（2026-12-15 改）；戌旺、当令或带六仪者，闭口只写口风紧、流程封、文书写得晚（过程层，不是「不予」）；破法只有冲开且冲神不空。',
            '铁律11', 1);
        }
      }
    }

    // 8. 官讼：官鬼不现 ≠ 无刑狱
    if (cat === '官讼' && lqCells(pan, '官鬼').length === 0) {
      add('官鬼不现≠无刑狱', '讼', '本课四课三传年命官鬼不现',
        '官鬼不现 ≠ 无刑狱：羊刃＋飞刃＋白虎＋血支血忌成局＝血光刑狱（331），不可只凭官鬼不现断无牢狱。',
        '铁律65·331', 1);
    }

    // 9. 日干休囚（身弱）与身担财提示
    if (['休', '囚', '死'].indexOf(dayState) >= 0) {
      add('日干休囚（身弱）', '通用', '日干' + dayGan + '在月令' + pan.jian + '为' + dayState,
        '日干休囚：财门身弱有否决权（日干休囚/坐墓/禄空＝人担不起，递生有人推荐也不作成）；别门只作过程与承载力看，不可单判不成。',
        '财门十五问·身弱·47', 2, ['财运', '前程', '功名', '考试', '婚姻', '通用']);
    }

    // 10. 贵人/禄马要点（缺位或受制时明确提示）
    var lu = XS.LU && XS.LU[dayGan];
    if (lu) {
      var lp = zhiPos(pan, lu);
      if (!lp.length) {
        add('日禄不入课传', '通用', '日禄' + lu + '不入四课三传年命',
          '日禄不现：求财看禄、占官看禄；不可把不现直接写成有禄。官门遇禄不临只是线索，不是硬限制——先查「月建旺相官鬼居中传＋六仪旬首＋末传贵人日德」组合（升迁第二条路，年命德马同看），组合成立先记成，再谈应期曲折（2026-12-15 改）。',
          '财门·求财看禄', 2, ['财运', '功名', '考试', '前程', '通用']);
      }
    }
    var maBranch = XS.MA && XS.MA[dayZhi];
    if (maBranch && !zhiPos(pan, maBranch).length) {
      add('驿马不入课传', '行', '驿马' + maBranch + '不入四课三传年命',
        '马主动：驿马不现，动象不显；问行期/变动先说明马不现，再看天马/丁马与三传。',
        '毕法·马临支/发用/入传', 2, ['出行', '失物', '前程', '功名', '通用']);
    }

    // 11. 关键神煞成组：羊刃 + 白虎 / 二血（官讼、疾病、通用）
    var ren = shaCells(pan, ['羊刃']);
    var hu = jiangCells(pan, ['白虎']);
    if (ren.length && hu.length && (cat === '官讼' || cat === '疾病' || cat === '通用')) {
      add('羊刃见白虎', cat === '官讼' ? '讼' : cat === '疾病' ? '病' : '通用',
        '羊刃：' + briefFound(ren) + '；白虎：' + briefFound(hu),
        '羊刃（禄前一位）＋白虎＋血支血忌成组＝血光刑狱/斗伤动刀；二血并非所有门都作同读，病门问血光先数血支血忌。',
        '铁律65·病门⑦/㉔', 2, ['官讼', '疾病', '通用']);
    }

    // 12. 闭口压日干/发用
    var biFirst = first && (hasShaCell(pan, first, '闭口') || first.zhi === '戌' || first.zhi === '亥');
    if (biFirst) {
      add('闭口发用', '通用', '初传' + cellGZ(first) + '临闭口（戌亥/旬中闭口）',
        '闭口主隐、言而不露；发用闭口：讼宜止、谋宜密，事难明说；先问封住的是哪一类神。',
        '毕法·闭口卦体两般推', 1);
    }

    return out;
  }

  /* ---------------- 本门必答（事实已算好，模型只需回答/引用） ---------------- */
  function mustItems(pan, cat, ge) {
    var out = [];
    ge = ge || [];
    function add(label, text) { out.push({ label: label, text: text }); }
    var c0 = pan.sikeCells && pan.sikeCells[0];
    var c1 = pan.sikeCells && pan.sikeCells[1];
    var c2 = pan.sikeCells && pan.sikeCells[2];
    var c3 = pan.sikeCells && pan.sikeCells[3];
    var ch = pan.chuan || [];
    var first = ch[0], mid = ch[1], last = ch[2];
    var t = tombOf(pan);

    // 通用 8 项
    add('干上（我/人）', c0 ? '干上' + cellBrief(pan, c0) + '；对日干：' + XSA.relToDay(pan, c0.zhi).text + (c0.kong ? '；旬空' : '') : '无');
    add('支上（事体/对方/宅）', c2 ? '支上' + cellBrief(pan, c2) + '；对日干：' + XSA.relToDay(pan, c2.zhi).text + (c2.kong ? '；旬空' : '') : '无');
    add('末传（结果位）', last ? '末传' + cellBrief(pan, last) + '；对日干：' + XSA.relToDay(pan, last.zhi).text + (last.kong ? '；旬空' : '') : '无');
    add('空亡填实与落位', (pan.kong || []).map(function (z) {
      var fs = fillOf(pan, z), ps = zhiPos(pan, z);
      return z + '：填实源[' + (fs.length ? fs.join('/') : '无') + ']，落位[' + posList(ps) + ']';
    }).join('；') || '无旬空');
    add('墓库两套（十干墓/五行墓）', '日干' + pan.dayGan + '：十干墓' + t.gan + '（' + t.ganKind + '）落位[' + posList(zhiPos(pan, t.gan)) + ']；五行' + (XS.WX_G[pan.dayGan] || '') + '墓' + t.wx + '（' + t.wxKind + '）落位[' + posList(zhiPos(pan, t.wx)) + ']');
    add('年命上神（第二张盘）', (function () {
      var arr = [];
      if (pan.benming) {
        var m = pan.benming.shang;
        arr.push('本命' + pan.ming + '上见' + cellBrief(pan, m) + (m.kong ? '（命上落空）' : ''));
        var mu = WX_MU[XS.WX_Z[pan.ming]];
        if (mu && m.zhi === mu) arr.push('命支五行墓=' + mu + '（' + muTag(pan, m.zhi) + '）');
      }
      if (pan.xingnian) {
        var n = pan.xingnian.shang;
        arr.push('行年' + pan.nian + '上见' + cellBrief(pan, n) + (n.kong ? '（年上落空）' : ''));
        var mu2 = WX_MU[XS.WX_Z[pan.nian]];
        if (mu2 && n.zhi === mu2) arr.push('行年支五行墓=' + mu2 + '（' + muTag(pan, n.zhi) + '）');
      }
      return arr.length ? arr.join('；') : '本命/行年未填，本课只据四课三传断，需注明第二张盘缺';
    })());
    add('六亲现处（四课三传年命）', LQS.map(function (lq) {
      return lq + '：' + posList(posOf(pan, function (c) { return c.lq === lq; }));
    }).join('；'));
    add('禄马贵人要点', '日禄→' + shaBrief(pan, ['日禄']) + '；驿马→' + shaBrief(pan, ['驿马']) + '；天马→' + shaBrief(pan, ['天马']) + '；丁马→' + shaBrief(pan, ['丁马']) + '；贵人→' + shaBrief(pan, ['贵人']));
    add('事理链与要素定位', '断前先拆人物→事体→动作节点→结果，写清「甲＝＿（法）｜乙＝＿（法）｜七法冲突＝＿」；取类象先列候选定位表（候选项｜盘面落位｜语境条件｜权重｜反证或冲突），同向多处才加强、孤证降参考；同向／异向证据都列，冲突写「取 A 舍 B，因…」或「两可／存疑」。');
    add('本门事理链模板', '按本门模板写成一句人话：' + (CAT_CHAIN[normCat(cat)] || CAT_CHAIN['通用']) + '（写不出＝没定位）。');
    add('流派取法与输出四层', '流派取法：涉害按孟仲季取用；天乙贵人「甲戊庚牛羊，乙己鼠猴乡，丙丁猪鸡位，壬癸蛇兔藏，六辛逢马虎」；五行长生水土同宫、不分阴阳顺行；四季月（含土旺月）旺衰两派并记。判断细节按四层：盘面事实／判据推断／语境假设／待现实核实。' +
      (normCat(cat) === '疾病' ? '病门先声明中医辨证或现代医学框架，不硬套六亲。' : ''));
    (function () {
      var ke = null;
      try { ke = (XSP && XSP.lookup && pan.keti) ? XSP.lookup(pan.keti) : null; } catch (e) {}
      var kLine = pan.keti ? ('课体' + pan.keti + (pan.ketiSub ? '（' + pan.ketiSub + '）' : '') +
        '｜档位：' + readTierOf(pan.keti) +
        '｜触发：' + (ke ? ke.c : '—') +
        '｜字面：' + (ke ? ke.r : ((pan.ketiInfo && pan.ketiInfo.nature) || '—'))) : '未取课体';
      var gList = (ge || []).map(function (it) {
        return it.id + ' ' + it.name + '〔' + (it.readTier || readTierOf(it.name)) + '〕';
      });
      add('课体课格细读（逐项作答）', kLine + '。盘面已识课格 ' + gList.length + ' 条：' + (gList.length ? gList.join('；') : '无') +
        '。正文必须另写「### 课体课格细读」：课体一行＋每个 G 格一行，格式「名称（G编号）｜档位｜字面（原始判据）｜本课落点（盘面事实）｜本课读作（被什么改写：空／墓／破／冲／乘将／临位／生克）｜本门处置（用／不用／未用＋理由）」。' +
        '强课体压结构不压吉凶；义随门（铸印／昴星／别责／斩关）先定门义再压；弱课体只一句带过不压用神；景观／取传格不单独定成败；盘上有但接不上本门第一读写「未用」，不许只抄课体名或格名。');
    })();

    // 分门必答
    if (cat === '财运') {
      var cai = lqCells(pan, '妻财');
      add('本门类神·妻财', '妻财现处：' + briefFound(cai) + (cai.length ? '' : '（不现）'));
      add('财空/财墓/财旺衰', '财空：' + (cai.filter(function (x) { return x.c.kong; }).length ? briefFound(cai.filter(function (x) { return x.c.kong; })) : '否') +
        '；财入日干墓：' + (cai.filter(function (x) { return x.c.zhi === t.gan || x.c.zhi === t.wx || x.c.cs === '墓'; }).length ? briefFound(cai.filter(function (x) { return x.c.zhi === t.gan || x.c.zhi === t.wx || x.c.cs === '墓'; })) : '否') +
        '；财爻旺衰：' + (cai.length ? cai.map(function (x) { return x.pos + x.c.zhi + XSA.wxStateOf(pan, x.c.zhi); }).join('、') : '无'));
      add('身弱与财的出口', '日干' + pan.dayGan + '在月令' + pan.jian + '为' + (pan.wangshuai && pan.wangshuai.state) +
        '；日禄→' + shaBrief(pan, ['日禄']) + '；干上对日干：' + (c0 ? XSA.relToDay(pan, c0.zhi).text : '无') +
        '；末传对日干：' + (last ? XSA.relToDay(pan, last.zhi).text + (last.kong ? '/空' : '') : '无') +
        '；财爻临干侧：' + (cai.filter(function (x) { return x.pos === '干上' || x.pos === '干阴'; }).length ? '是' : '否'));
      add('玄武/兄弟与行业类神', '玄武：' + briefFound(jiangCells(pan, ['玄武'])) + '；兄弟：' + briefFound(lqCells(pan, '兄弟')) +
        '；行业类神需按题面行业取支象（酉鸡鸭、丑鞋、卯床车、巳炉火、辰污秽、申运输、寅木器）');
    } else if (cat === '婚姻') {
      var spouse = pan.sex !== '女' ? '妻财' : '官鬼';
      add('定位·谁在问/配偶星', '性别' + (pan.sex || '男') + '→配偶星取' + spouse + '；现处：' + briefFound(lqCells(pan, spouse)));
      add('六合/天后太阴', '六合：' + briefFound(jiangCells(pan, ['六合'])) + '；天后：' + briefFound(jiangCells(pan, ['天后'])) + '；太阴：' + briefFound(jiangCells(pan, ['太阴'])));
      add('干支上神生克', '干上对日干：' + (c0 ? XSA.relToDay(pan, c0.zhi).text : '无') + '；支上对日干：' + (c2 ? XSA.relToDay(pan, c2.zhi).text : '无') +
        '；双向互克：' + ((c0 && c2 && XSA.relToDay(pan, c0.zhi).key === '克我' && XSA.relToDay(pan, c2.zhi).key === '克我') ? '是' : '否'));
      add('婚门硬闸', '三传全阳：' + (ch.every(function (x) { return XS.zi(x.zhi) % 2 === 0; }) ? '是' : '否') +
        '；支上旬空：' + (c2 && c2.kong ? '是' : '否') + '；末传：' + (last ? cellGZ(last) + (last.kong ? '（空）' : '') : '无') +
        '；课体：' + pan.keti);
    } else if (cat === '疾病') {
      add('日干元气', '日干' + pan.dayGan + '属' + (XS.WX_G[pan.dayGan]) + '，月令' + pan.jian + '属' + XS.WX_Z[pan.jian] + '，日干' + (pan.wangshuai && pan.wangshuai.state));
      add('白虎/官鬼/子孙', '白虎：' + briefFound(jiangCells(pan, ['白虎'])) + '；官鬼（病气）：' + briefFound(lqCells(pan, '官鬼')) + '；子孙（制鬼/抗体）：' + briefFound(lqCells(pan, '子孙')));
      add('天医生气/死气墓神', '天医→' + shaBrief(pan, ['天医']) + '；生气→' + shaBrief(pan, ['生气']) + '；死气→' + shaBrief(pan, ['死气']) + '；死神→' + shaBrief(pan, ['死神']) + '；墓神→' + shaBrief(pan, ['墓神']));
      add('占病分题', '先分生死题/虚实题；中传' + (mid ? cellGZ(mid) + (mid.kong ? '（空）' : '') : '无') + '；末传' + (last ? cellGZ(last) + (last.kong ? '（空）' : '') + '长生' + last.cs : '无') + '；本命上神见上；空分新旧，近病逢空不死');
      add('提醒', '传统象义不构成诊断或用药建议；如有不适请及时就医并以临床诊断为准。');
    } else if (cat === '功名' || cat === '考试') {
      var guan = lqCells(pan, '官鬼'), fu = lqCells(pan, '父母'), caiL = lqCells(pan, '妻财');
      add('官鬼/父母/妻财', '官鬼：' + briefFound(guan) + '；父母：' + briefFound(fu) + '；妻财：' + briefFound(caiL));
      add('官门否定项先查旺衰填源', '禄不临只是线索→先查「月建旺相官鬼居中传＋六仪旬首＋末传贵人日德」组合（升迁第二条路，年命德马同看），不许当硬性限制；闭口·空亡·白虎·鬼旺先问该位旺不旺、有没有填源（月建·本命·太岁·占时·行年·日德贵人禄马），旺或有填者降过程层；闭口「不予」须该位无力或被克，戌旺当令或带六仪只写口风紧／流程封／文书写得晚；官门里鬼即官，鬼旺只说明位置重／抢的人多，不是不成；白虎只定多挤／压力／急；断轮＋六仪＋末传贵人日德三样同向须合并；末传归贵人＝有人托底非孤身，末传巳带日德／昼贵／日马＝归计落贵人不是空亡；休绝、临狱、贵受克只写过程（托的人眼下不周全、要多跑一趟），不否定结果；占时即填只改应期不改性质，不读虚名落空；驿马、天马并见＝调迁之象真；重审课先写「事宜再议、不可躁进」（2026-12-15 改）');
      add('朱雀/贵人/青龙/文昌', '朱雀：' + briefFound(jiangCells(pan, ['朱雀'])) + '；贵人：' + briefFound(jiangCells(pan, ['贵人'])) + '；青龙：' + briefFound(jiangCells(pan, ['青龙'])) + '；文昌→' + shaBrief(pan, ['文昌']));
      add('官门三断事实', '帘幕临干（干上乘贵人）：' + (c0 && c0.jiang === '贵人' ? '是' : '否') +
        '；魁度天门（戌临亥）：' + (posOf(pan, function (c) { return c.zhi === '戌' && c.di === '亥'; }).length ? posOf(pan, function (c) { return c.zhi === '戌' && c.di === '亥'; }).join('、') : '否') +
        '；二贵相冲：' + (function () {
          var gp = GUI[pan.dayGan] || [];
          return (gp.length === 2 && XS.chong(gp[0]) === gp[1] && zhiPos(pan, gp[0]).length && zhiPos(pan, gp[1]).length) ? gp[0] + gp[1] : '否';
        })());
      add('干阴/支上与末传', '干阴（上司/内部）：' + cellBrief(pan, c1) + '；支上（平台/学校）：' + cellBrief(pan, c2) + '；末传：' + cellBrief(pan, last));
      add('本命上神与空', '本命上神：' + (pan.benming ? cellBrief(pan, pan.benming.shang) + (pan.benming.shang.kong ? '（空）' : '') : '未填') + '；考试先验66.7%，吉象只说明有这条链，不等于必过');
    } else if (cat === '前程') {
      add('官鬼/父母/妻财', '官鬼：' + briefFound(lqCells(pan, '官鬼')) + '；父母：' + briefFound(lqCells(pan, '父母')) + '；妻财：' + briefFound(lqCells(pan, '妻财')));
      add('青龙/贵人/禄马', '青龙：' + briefFound(jiangCells(pan, ['青龙'])) + '；贵人：' + briefFound(jiangCells(pan, ['贵人'])) + '；日禄→' + shaBrief(pan, ['日禄']) + '；驿马→' + shaBrief(pan, ['驿马']));
      add('平台与结果', '支上对日干：' + (c2 ? XSA.relToDay(pan, c2.zhi).text + (c2.kong ? '（空）' : '') : '无') + '；干上：' + cellBrief(pan, c0) + '；末传：' + cellBrief(pan, last));
      add('官门否定项先查旺衰填源', '禄不临只是线索→先查「月建旺相官鬼居中传＋六仪旬首＋末传贵人日德」组合（升迁第二条路，年命德马同看），不许当硬性限制；闭口·空亡·白虎·鬼旺先问该位旺不旺、有没有填源（月建·本命·太岁·占时·行年·日德贵人禄马），旺或有填者降过程层；闭口「不予」须该位无力或被克，戌旺当令或带六仪只写口风紧／流程封／文书写得晚；官门里鬼即官，鬼旺只说明位置重／抢的人多，不是不成；白虎只定多挤／压力／急；断轮＋六仪＋末传贵人日德三样同向须合并；末传归贵人＝有人托底非孤身，末传巳带日德／昼贵／日马＝归计落贵人不是空亡；休绝、临狱、贵受克只写过程（托的人眼下不周全、要多跑一趟），不否定结果；占时即填只改应期不改性质，不读虚名落空；驿马、天马并见＝调迁之象真；重审课先写「事宜再议、不可躁进」（2026-12-15 改）');
    } else if (cat === '出行') {
      add('马与动象', '驿马→' + shaBrief(pan, ['驿马']) + '；天马→' + shaBrief(pan, ['天马']) + '；丁马→' + shaBrief(pan, ['丁马']));
      add('干上/支上/末传', '干上：' + cellBrief(pan, c0) + '；支上（目的地）：' + cellBrief(pan, c2) + '；末传（归着）：' + cellBrief(pan, last));
      add('三传走势', (function () {
        var pat = XSA.sanchuanPattern(pan).map(function (p) { return p.name; });
        return '三传' + ch.map(function (x) { return x.zhi; }).join('→') + '；格局：' + (pat.length ? pat.join('、') : '无') + '；课体：' + pan.keti;
      })());
    } else if (cat === '失物') {
      var wu = lqCellsMany(pan, ['妻财', '父母']);
      add('类神（财物/文书）', '妻财/父母类神现处：' + briefFound(wu) + (wu.length ? '' : '（不现）'));
      add('玄武/天空', '玄武：' + briefFound(jiangCells(pan, ['玄武'])) + '；天空：' + briefFound(jiangCells(pan, ['天空'])));
      add('内外与末传', '类神干侧（随身/外）：' + (wu.filter(function (x) { return x.pos === '干上' || x.pos === '干阴'; }).length ? '是' : '否') +
        '；支侧（宅/对方处）：' + (wu.filter(function (x) { return x.pos === '支上' || x.pos === '支阴'; }).length ? '是' : '否') +
        '；末传：' + cellBrief(pan, last) + '；末传闭口：' + ((last && (hasShaCell(pan, last, '闭口') || last.zhi === '戌' || last.zhi === '亥')) ? '是' : '否'));
      add('回否与应期', '失物先估能不能回（日常七成能回；押不回须硬证：物出四课/类神无生扶/末传闭口）；类神落空/落墓见上；应期查出空/冲空/末传值日');
    } else if (cat === '官讼') {
      add('讼神', '勾陈：' + briefFound(jiangCells(pan, ['勾陈'])) + '；白虎：' + briefFound(jiangCells(pan, ['白虎'])) + '；朱雀：' + briefFound(jiangCells(pan, ['朱雀'])));
      add('官鬼/父母/羊刃二血', '官鬼：' + briefFound(lqCells(pan, '官鬼')) + '；父母（证据文书）：' + briefFound(lqCells(pan, '父母')) + '；羊刃→' + shaBrief(pan, ['羊刃']) + '；血支→' + shaBrief(pan, ['血支']) + '；血忌→' + shaBrief(pan, ['血忌']));
      add('胜负与末传', '干上对日干：' + (c0 ? XSA.relToDay(pan, c0.zhi).text : '无') + '；支上对日干：' + (c2 ? XSA.relToDay(pan, c2.zhi).text : '无') + '；末传：' + cellBrief(pan, last));
    } else if (cat === '家宅') {
      add('人/宅/宅内', '干上（人）：' + cellBrief(pan, c0) + '；支上（宅）：' + cellBrief(pan, c2) + '；支阴（宅内）：' + cellBrief(pan, c3));
      add('宅气/宅空', '支上对日干：' + (c2 ? XSA.relToDay(pan, c2.zhi).text : '无') + '；支上旬空：' + (c2 && c2.kong ? '是' : '否') + '；月破→' + shaBrief(pan, ['月破']) + '；岁破→' + shaBrief(pan, ['岁破']));
      add('宅煞与吉将', '丧门→' + shaBrief(pan, ['丧门']) + '；吊客→' + shaBrief(pan, ['吊客']) + '；病符→' + shaBrief(pan, ['病符']) + '；青龙/贵人/太常：' + briefFound(jiangCells(pan, ['青龙', '贵人', '太常'])));
      add('课体', '课体：' + pan.keti + (pan.ketiSub ? '（' + pan.ketiSub + '）' : '') + '；伏吟主静、返吟主反复迁移');
    } else if (cat === '胎产') {
      var zi = lqCells(pan, '子孙');
      add('胎神（事实煞）', '胎神干胎／支胎两路并列看（只算干胎会漏一半）→' + shaBrief(pan, ['胎神']) + '；空而见合仍作已结胎（只记防损胎），空而无合才是胎不实；课体名「元胎／炎上」不是有孕证据');
      add('子孙（胎象）', '子孙现处：' + briefFound(zi) + (zi.length ? '' : '（不现）') + '；空：' + (zi.filter(function (x) { return x.c.kong; }).length ? '有' : '否') + '；子孙／胎爻先查坐处与受克、死气死地月破传空——单见子孙现不等于有孕，也不加平安分');
      add('没怀四路/有孕', '没怀四路：①胎神不入课传且天地盘空亡无合；②腹（丑）空；③胎爻／子孙临死气·死地·月破·传空；④本命／行年上神落空乘玄武天空。须至少两路独立同指且无反证才断没怀；有孕＝胎神入课传＋干支两胎见合（合者皆胎神）＋胎爻有气不空；有胎后另查保胎条款，不把有胎写平安');
      add('天后/六合与母宫', '天后：' + briefFound(jiangCells(pan, ['天后'])) + '；六合：' + briefFound(jiangCells(pan, ['六合'])) + '；血支→' + shaBrief(pan, ['血支']) + '；血忌→' + shaBrief(pan, ['血忌']) + '；支上（母宫）：' + cellBrief(pan, c2));
      add('应期与男女', '月经应期：亥（月经）／申（红鸾）乘天后／玄武，填实或冲开闭口之日＝来月经／见分晓；男女硬句保持 p=0.5，不按三传阴阳硬断');
    } else if (cat === '天时') {
      add('水神', '课传水神：' + posList(posOf(pan, function (c) { return XS.WX_Z[c.zhi] === '水'; })));
      add('火神', '课传火神：' + posList(posOf(pan, function (c) { return XS.WX_Z[c.zhi] === '火'; })));
      add('天将/三传', '玄武：' + briefFound(jiangCells(pan, ['玄武'])) + '；天后：' + briefFound(jiangCells(pan, ['天后'])) + '；朱雀：' + briefFound(jiangCells(pan, ['朱雀'])) + '；三传：' + ch.map(function (x) { return x.zhi; }).join('→'));
    } else if (cat === '终身') {
      add('五轴事实', '身：日干' + pan.dayGan + '月令' + (pan.wangshuai && pan.wangshuai.state) + '；业：官鬼' + briefFound(lqCells(pan, '官鬼')) + '/父母' + briefFound(lqCells(pan, '父母')) +
        '；家口：妻财' + briefFound(lqCells(pan, '妻财')) + '/子孙' + briefFound(lqCells(pan, '子孙')) + '；父母祖业看父母爻；寿看年命与末传');
      add('三传三段', '初传（少年）：' + cellBrief(pan, first) + '；中传（中年）：' + cellBrief(pan, mid) + '；末传（晚景）：' + cellBrief(pan, last));
      add('禄文昌与课体', '日禄→' + shaBrief(pan, ['日禄']) + '；文昌→' + shaBrief(pan, ['文昌']) + '；课体：' + pan.keti);
    } else {
      add('三传关系', (function () {
        var rel1 = relationByWx(XS.WX_Z[first.zhi], XS.WX_Z[mid.zhi]);
        var rel2 = relationByWx(XS.WX_Z[mid.zhi], XS.WX_Z[last.zhi]);
        var pat = XSA.sanchuanPattern(pan).map(function (p) { return p.name; });
        return '初→中：' + rel1 + '；中→末：' + rel2 + '；三传格局：' + (pat.length ? pat.join('、') : '无');
      })());
      add('天将分布', (function () {
        var m = {};
        (pan.sikeCells || []).concat(ch).forEach(function (c) { if (c.jiang) m[c.jiang] = (m[c.jiang] || 0) + 1; });
        return Object.keys(m).map(function (k) { return k + '×' + m[k]; }).join('、') || '无';
      })());
    }

    return out.map(function (it, i) { it.id = 'M' + String(i + 1).padStart(2, '0'); return it; });
  }

  function build(pan, cat) {
    cat = normCat(cat);
    var ge = geTriggers(pan);
    var custom = customTriggers(pan, cat).filter(function (it) {
      return !it.gates || cat === '通用' || it.gates.indexOf(cat) >= 0;
    }).map(function (it, i) { it.id = 'T' + String(i + 1).padStart(2, '0'); return it; });
    var triggers = ge.concat(custom);
    var must = mustItems(pan, cat, ge);
    return { cat: cat, ge: ge, custom: custom, triggers: triggers, must: must };
  }

  function format(pan, cat) {
    var b = build(pan, cat);
    var lines = [];
    lines.push('【课体课格细读】（正文须写「### 课体课格细读」，课体与每个 G 格逐项作答，不得只抄名）');
    (function () {
      var ke = null;
      try { ke = (XSP && XSP.lookup && pan.keti) ? XSP.lookup(pan.keti) : null; } catch (e) {}
      if (pan.keti) {
        lines.push('课体：' + pan.keti + (pan.ketiSub ? '（' + pan.ketiSub + '）' : '') + '｜档位:' + readTierOf(pan.keti) +
          '｜触发:' + (ke ? ke.c : '—') + '｜字面:' + (ke ? ke.r : ((pan.ketiInfo && pan.ketiInfo.nature) || '—')));
      }
    })();
    lines.push('已识课格：' + (b.ge.length ? b.ge.map(function (it) {
      return it.id + ' ' + it.name + '〔' + (it.readTier || readTierOf(it.name)) + '〕';
    }).join('；') : '无'));
    lines.push('细读行格式：名称（G编号）｜档位｜字面（原始判据）｜本课落点（盘面事实）｜本课读作＝被什么改写（空／墓／破／冲／乘将／临位／生克）｜本门处置＝用／不用／未用＋理由；强课体压结构不压吉凶，义随门（铸印／昴星／别责／斩关）先定门义再压，弱课体一句带过，接不上本门第一读写「未用」。');
    lines.push('');
    lines.push('【本课触发判据】（盘面自动触发；必须逐条细看细查并落到盘面依据，不得漏号；正文不必另列核对表）');
    if (!b.triggers.length) lines.push('（无自动触发条目；仍须将本门必答逐条细看细查，不得漏号）');
    b.triggers.forEach(function (it) {
      lines.push(it.id + '｜' + it.name + '｜级别:' + (it.readTier ? it.readTier : (it.tierLabel || '机' + (it.prio === 1 ? '·必查' : '·参考'))) +
        '｜触发:' + it.cond + '｜主句+限句:' + it.read + '｜源:' + it.src);
    });
    lines.push('');
    lines.push('【本门必答】（盘面事实已算好；必须逐条细看细查并落到盘面事实，不得漏号；正文不必另列核对表）');
    b.must.forEach(function (it) {
      lines.push(it.id + '｜' + it.label + '｜' + it.text);
    });
    return lines.join('\n');
  }

  function kvOf(line) {
    var out = {};
    var re = /([^｜|：:＝=\n]+?)\s*[＝=]\s*([^｜|\n]*)/g;
    var m;
    while ((m = re.exec(String(line || '')))) {
      var k = m[1].replace(/^\s+|\s+$/g, '');
      if (k) out[k] = m[2].replace(/^\s+|\s+$/g, '');
    }
    return out;
  }

  function lineOf(s, label) {
    var arr = String(s == null ? '' : s).split(/\r?\n/);
    var re = new RegExp('^(?:[-*#]+\\s*)?' + label + '\\s*[:：]');
    for (var i = 0; i < arr.length; i++) {
      var t = arr[i].replace(/^\s+|\s+$/g, '').replace(/^[\s>*#-]+/, '').replace(/\*\*/g, '');
      if (re.test(t)) return arr[i];
    }
    return '';
  }

  function realVal(v) {
    if (v == null) return false;
    v = String(v).replace(/^\s+|\s+$/g, '');
    if (!v) return false;
    if (/^[＿_…\.。\-—]+$/.test(v)) return false;
    return !/^(待补|空|略|未知)$/.test(v.replace(/^[（(]|[）)]$/g, ''));
  }

  function fillLineOf(s, mark) {
    var arr = String(s == null ? '' : s).split(/\r?\n/);
    var re = new RegExp('^' + mark + '[^：:\\n]*[：:]');
    for (var i = 0; i < arr.length; i++) {
      var t = arr[i].replace(/^\s+|\s+$/g, '').replace(/^[\s>*#-]+/, '').replace(/\*\*/g, '');
      if (re.test(t)) return arr[i];
    }
    return '';
  }

  function checkOutput(pan, cat, text) {
    var s = String(text == null ? '' : text);
    var lines = s.split(/\r?\n/);
    var missing = [];
    function add(id, name, hint) { missing.push({ id: id, name: name, hint: hint }); }

    var q = pan && pan.question ? String(pan.question) : '';
    var lProp = lineOf(s, '命题卡');
    var prop = lProp ? kvOf(lProp) : {};
    var fenxiang = String(prop['分项'] == null ? '' : prop['分项']).replace(/^\s+|\s+$/g, '');
    var hasPropCard = !!lProp && realVal(prop['主问']) && realVal(prop['对象']) && realVal(prop['阶段']) && realVal(prop['子问']) && realVal(prop['分项']);
    if (hasPropCard && /分别|两人|二人|两个|多人|几位|哪[个位家所]|还是|初选|终局|上午|下午|面试|公示/.test(q) && /^(不适用|无)(?:$|[（(：:，,。；;])/.test(fenxiang)) hasPropCard = false;
    if (!hasPropCard) add('【命题卡】', '缺少或格式不符：命题卡', '正文开头须写一行：命题卡：主问＝…｜对象＝…｜阶段＝…｜子问＝…｜分项＝…（主问写成可证伪的 y=1 精确句；对象逐人逐方并列，独问一人写本人；阶段写清当前／最终／初选／终局等；子问逐项列明问要件，无则写「无」；分项写对象／阶段／选项类神各自 p，如「对象：甲（p=…）／乙（p=…）；阶段：…；选项类神：…」，不适用写「不适用」；题面含多对象／多阶段／多选项词时分项不得写不适用或「无」）');

    var lSan = lineOf(s, '三态');
    var san = lSan ? kvOf(lSan) : {};
    var firstDeny = String(san['第一否决'] || '').replace(/^\s+|\s+$/g, '');
    var coreWei = String(san['核心位'] || '').replace(/^\s+|\s+$/g, '');
    var coreJue = String(san['核心判'] || '').replace(/^\s+|\s+$/g, '');
    var hasSantai = !!lSan && /^(成立|不成立|不适用)/.test(firstDeny) &&
      realVal(coreWei) && /^(成|不成|未定)/.test(coreJue);
    if (hasSantai && /^成立/.test(firstDeny) && !/明文|门内|B0|条件/.test(firstDeny)) hasSantai = false;
    if (hasSantai && /^不成/.test(coreJue) && !/失位|空|破|墓|绝|克|不现|受制|无气|休囚|死|不能|不成|未过/.test(coreWei)) hasSantai = false;
    if (!hasSantai) add('【三态】', '缺少或格式不符：三态', '正文开头须写一行：三态：第一否决＝成立／不成立／不适用｜核心位＝…｜核心判＝成／不成／未定（先判门内第一否决三态；第一否决＝成立须带门内明文或条件；第一否决＝不成立或不适用的须写「仍未定」并继续过本门核心成败位，核心位须点名本门核心成败位与盘面实空旺衰；核心判＝不成须在核心位写出失位证据，禁止把空、墓、绝、不现、闭口、全阴直接反推成终局）');

    var lCand = lineOf(s, '候选表');
    var cand = lCand ? kvOf(lCand) : {};
    var shishi = cand['时／事分读'] != null ? cand['时／事分读'] : (cand['时/事分读'] != null ? cand['时/事分读'] : cand['时；事分读']);
    var hasCand = !!lCand && realVal(cand['应期']) && realVal(cand['位置']) && realVal(cand['数量']) && realVal(cand['类型']) && realVal(shishi);
    if (hasCand && /何时|何日|几时|什么时候|应期|产期|哪天|哪日|多久|几月|何月|几年|几号/.test(q)) {
      var yq = String(cand['应期'] || '').replace(/^\s+|\s+$/g, '');
      if (/^(不适用|无)(?:$|[（(：:，,。])/.test(yq)) hasCand = false;
      else {
        var parts = yq.split(/[／\/、，,]/).filter(function (x) { return realVal(x); });
        if (parts.length < 2) hasCand = false;
      }
    }
    if (!hasCand) add('【候选表】', '缺少或格式不符：候选表', '正文开头须写一行：候选表：应期＝…｜位置＝…｜数量＝…｜类型＝…｜时／事分读＝…（四细项逐项列候选，不适用写「不适用」或「无」；时／事分读写「改时＝…；改成＝…」，空冲填合只改时不改成败；题面含何时／何日／几时／什么时候／应期／产期／哪天／哪日／多久／几月／何月／几年／几号等时间词时，应期不得写不适用或「无」，须用「／」或「、」列 ≥2 个候选，禁止单点硬押）');

    var lCal = lineOf(s, '校准');
    var cal = lCal ? kvOf(lCal) : {};
    var pRaw = cal['p'] == null ? '' : String(cal['p']).replace(/^\s+|\s+$/g, '');
    var pm = pRaw.match(/^(0(?:\.\d+)?|1(?:\.0+)?|\.\d+)/);
    var pNum = pm ? Number(pm[1]) : NaN;
    var lowBase = String(cal['低p依据'] == null ? '' : cal['低p依据']).replace(/^\s+|\s+$/g, '');
    var hasCalib = !!lCal && realVal(cal['起点']) && realVal(cal['调整']) && !!pm && pNum >= 0 && pNum <= 1 && realVal(lowBase);
    if (hasCalib && pNum < 0.4 && !/明文|第一否决|门内|B0|核心位|核心成败位|硬线|基率|先验/.test(lowBase)) hasCalib = false;
    if (hasCalib) {
      var other = lines.filter(function (ln) { return ln !== lCal; }).join('\n');
      var matches = other.match(/(?:^|[^A-Za-z0-9_])p\s*[=＝]\s*(0(?:\.\d+)?|1(?:\.0+)?|\.\d+)/gi) || [];
      var same = matches.some(function (x) {
        var mm = x.match(/(0(?:\.\d+)?|1(?:\.0+)?|\.\d+)\s*$/);
        return !!mm && String(Number(mm[1])) === String(pNum);
      });
      if (!same) hasCalib = false;
    }
    if (!hasCalib) add('【校准】', '缺少或格式不符：校准', '正文开头须写一行：校准：起点＝…｜调整＝…｜p＝…｜低p依据＝…（起点先写池／门基率，无基率写「无，按 0.5」；调整写证据方向与幅度，单条不超 ±15 点，越带写理由；p 为 0–1 数值且须与总体判断中的 p=… 完全一致；p＜0.4 时低p依据必填门内明文第一否决、核心位失位证据，或起点基率本身＜0.4 的池／门基率依据（写清基率数值与来源），不许只举空、墓、不现、闭口）');

    var lPang = lineOf(s, '类神旁线');
    var pang = lPang ? kvOf(lPang) : {};
    var hasPang = !!lPang && realVal(pang['本问类神']) && realVal(pang['旁线']) && realVal(pang['未取类神']);
    if (!hasPang) add('【类神旁线】', '缺少或格式不符：类神旁线', '正文开头须写一行：类神旁线：本问类神＝…｜旁线＝…｜未取类神＝…（先定本问类神，再查旁线：讼门他人血光／六亲病灾；试门分关／选项类神；财门自身现金流／支宅产业／末传子孙长生／月建；行门找到≠平安；病门可治≠伤残；失门三硬＋位置候选；职业／病名／罪名不得用泛象直定；无旁线写「无」）');

    var lAlt = lineOf(s, '另一读');
    var alt = lAlt ? kvOf(lAlt) : {};
    var hasAlt = !!lAlt && realVal(alt['反向读']) && realVal(alt['取舍因']);
    if (!hasAlt) add('【另一读】', '缺少或格式不符：另一读', '正文开头须写一行：另一读：反向读＝…｜取舍因＝…（单吉／单层象不得越级，须写反向读的结论与依据，以及取 A 舍 B 的理由；取舍不了写两可／存疑）');

    var lF1 = fillLineOf(s, '七填①');
    var f1 = lF1 ? kvOf(lF1) : {};
    var hasF1 = !!lF1 && ['本门', '主问', '明问要件', '命题原话', '命题类型', '基率'].every(function (k) { return realVal(f1[k]); });
    if (!hasF1) add('【七填①】', '缺少或格式不符：七填①门与命题', '正文在六项硬检后逐行写一行：七填①门与命题：本门＝…｜主问＝…｜明问要件＝…｜命题原话＝…｜命题类型＝…｜基率＝…（主问写成可证伪的 y=1 精确句；明问要件逐项列明，无则写「无」；相邻命题不答；非二值题不硬造 p）');

    var lF2 = fillLineOf(s, '七填②');
    var f2 = lF2 ? kvOf(lF2) : {};
    var hasF2 = !!lF2 && ['甲', '乙', '关窍', '取舍'].every(function (k) { return realVal(f2[k]); });
    if (!hasF2) add('【七填②】', '缺少或格式不符：七填②定位三行', '正文逐行写一行：七填②定位三行：甲＝…｜乙＝…｜关窍＝…｜取舍＝…（甲、乙须各带法：干支／课传／类象／宗门／位次／理气／年命；独问一人乙写「无」）');

    var lF3 = fillLineOf(s, '七填③');
    var f3 = lF3 ? kvOf(lF3) : {};
    var f3p = f3['p 起点'] != null ? f3['p 起点'] : (f3['p起点'] != null ? f3['p起点'] : '');
    var hasF3 = !!lF3 && (realVal(f3p) || realVal(f3['分型结论与不确定点']));
    if (!hasF3) add('【七填③】', '缺少或格式不符：七填③先验锚定', '正文逐行写一行：七填③先验锚定：p 起点＝…（需报概率的二值题才填，从基率起算，不从 0.5 起；非二值题写「分型结论与不确定点＝…」）');

    var lF4 = fillLineOf(s, '七填④');
    var f4 = lF4 ? kvOf(lF4) : {};
    var hasF4 = !!lF4 && realVal(f4['课体']) && realVal(f4['本课读作']) && realVal(f4['只压结构还是压吉凶']);
    if (!hasF4) add('【七填④】', '缺少或格式不符：七填④课体本课读作', '正文逐行写一行：七填④课体本课读作：课体＝…｜本课读作＝…｜只压结构还是压吉凶＝…（课体名不作成败判据，强课体只压结构不压吉凶；接不上本门第一读就写「未用」）');

    var lF5 = fillLineOf(s, '七填⑤');
    var f5 = lF5 ? kvOf(lF5) : {};
    var hasF5 = !!lF5 && realVal(f5['主判据']) && realVal(f5['独立合参']) && /^(成立|不成立|不适用)/.test(f5['硬否三态'] || '');
    if (!hasF5) add('【七填⑤】', '缺少或格式不符：七填⑤两路合参', '正文逐行写一行：七填⑤两路合参：主判据＝…｜独立合参＝…｜硬否三态＝成立／不成立／不适用（不成立＝未定，继续过核心成败位，禁反推；同向才加强为主，异向必须写取舍）');

    var lF6 = fillLineOf(s, '七填⑥');
    var f6 = lF6 ? kvOf(lF6) : {};
    var hasF6 = !!lF6 && realVal(f6['反面证据']) && realVal(f6['与正面两相比较']);
    if (!hasF6) add('【七填⑥】', '缺少或格式不符：七填⑥反证', '正文逐行写一行：七填⑥反证：反面证据＝…｜与正面两相比较＝…（不许空写「已反证」）');

    var lF7 = fillLineOf(s, '七填⑦');
    var f7 = lF7 ? kvOf(lF7) : {};
    var f7km = f7['空／冲／实／墓'] != null ? f7['空／冲／实／墓'] : f7['空/冲/实/墓'];
    if (f7km == null) {
      var f7keys = Object.keys(f7);
      for (var fi = 0; fi < f7keys.length; fi++) {
        if (/空/.test(f7keys[fi]) && /冲/.test(f7keys[fi]) && /墓/.test(f7keys[fi])) { f7km = f7[f7keys[fi]]; break; }
      }
    }
    var hasF7 = !!lF7 && realVal(f7['末传']) && realVal(f7km) && realVal(f7['本门收束与应期']) && realVal(f7['应期候选']);
    if (!hasF7) add('【七填⑦】', '缺少或格式不符：七填⑦末传结局', '正文逐行写一行：七填⑦末传结局：末传＝…｜空／冲／实／墓＝…｜本门收束与应期＝…｜应期候选＝…（末传只写本门收束；末空不单独定结局；应期候选按细项候选表列全）');

    var hasKetiGe = /课体课格细读/.test(s);
    if (!hasKetiGe) {
      add('【课体课格细读】', '缺少课体课格细读段', '正文须写「### 课体课格细读」：课体一行＋盘面每个已识课格（G 编号）一行，格式：名称（G编号）｜档位｜字面（原始判据）｜本课落点（盘面事实）｜本课读作（被＿改写）｜本门处置（用/不用/未用＋理由）');
    }
    return {
      ok: missing.length === 0,
      total: 14,
      missing: missing,
      hasPropCard: hasPropCard,
      hasSantai: hasSantai,
      hasCand: hasCand,
      hasCalib: hasCalib,
      hasPang: hasPang,
      hasAlt: hasAlt,
      hasSevenFill: hasF1 && hasF2 && hasF3 && hasF4 && hasF5 && hasF6 && hasF7,
      hasKetiGe: hasKetiGe
    };
  }

  function repairPrompt(missing, total) {
    var lines = [];
    lines.push('上一条断课漏了以下必查项（共 ' + missing.length + '/' + (total || missing.length) + ' 条）：');
    missing.forEach(function (x) {
      lines.push('- ' + x.id + '｜' + x.name + '｜' + String(x.hint || '').slice(0, 260));
    });
    lines.push('');
    lines.push('请只补写漏项，不要重复正文，逐项单独一行：');
    var ids = missing.map(function (x) { return String(x.id || ''); }).join('');
    if (ids.indexOf('【命题卡】') >= 0) lines.push('命题卡：主问＝…｜对象＝…｜阶段＝…｜子问＝…｜分项＝…');
    if (ids.indexOf('【三态】') >= 0) lines.push('三态：第一否决＝成立／不成立／不适用｜核心位＝…｜核心判＝成／不成／未定');
    if (ids.indexOf('【候选表】') >= 0) lines.push('候选表：应期＝…｜位置＝…｜数量＝…｜类型＝…｜时／事分读＝…');
    if (ids.indexOf('【校准】') >= 0) lines.push('校准：起点＝…｜调整＝…｜p＝…｜低p依据＝…（p 须与总体判断中的 p=… 一致）');
    if (ids.indexOf('【类神旁线】') >= 0) lines.push('类神旁线：本问类神＝…｜旁线＝…｜未取类神＝…');
    if (ids.indexOf('【另一读】') >= 0) lines.push('另一读：反向读＝…｜取舍因＝…');
    if (ids.indexOf('【七填①】') >= 0) lines.push('七填①门与命题：本门＝…｜主问＝…｜明问要件＝…｜命题原话＝…｜命题类型＝…｜基率＝…');
    if (ids.indexOf('【七填②】') >= 0) lines.push('七填②定位三行：甲＝…（法）｜乙＝…（法）｜关窍＝…｜取舍＝…');
    if (ids.indexOf('【七填③】') >= 0) lines.push('七填③先验锚定：p 起点＝…（非二值题改写：分型结论与不确定点＝…）');
    if (ids.indexOf('【七填④】') >= 0) lines.push('七填④课体本课读作：课体＝…｜本课读作＝…｜只压结构还是压吉凶＝…');
    if (ids.indexOf('【七填⑤】') >= 0) lines.push('七填⑤两路合参：主判据＝…｜独立合参＝…｜硬否三态＝成立／不成立／不适用');
    if (ids.indexOf('【七填⑥】') >= 0) lines.push('七填⑥反证：反面证据＝…｜与正面两相比较＝…');
    if (ids.indexOf('【七填⑦】') >= 0) lines.push('七填⑦末传结局：末传＝…｜空／冲／实／墓＝…｜本门收束与应期＝…｜应期候选＝…');
    if (ids.indexOf('【课体课格细读】') >= 0) {
      lines.push('### 课体课格细读（补）');
      lines.push('课体一行：课体＝＿｜档位＝＿｜字面＝＿｜本课落点＝＿｜本课读作＝＿（被＿改写）｜本门处置＝用/不用/未用');
      lines.push('每格一行：名称（G编号）｜档位｜字面｜本课落点｜本课读作（被＿改写）｜本门处置');
    }
    return lines.join('\n');
  }

  root.XST = { build: build, format: format, checkOutput: checkOutput, repairPrompt: repairPrompt, normCat: normCat };
})(typeof window !== 'undefined' ? window : globalThis);
