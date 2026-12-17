/* 大六壬·玄枢 —— 界面与交互
 * 依赖：data/jieqi.js、js/engine.js（XS）、js/analyze.js（XSA）
 */
(function () {
  'use strict';

  var APP_VERSION = '1.4.25';
  var XS = window.XS;
  var XSA = window.XSA;
  var XST = window.XST;
  if (!XS || !XSA) {
    document.body.innerHTML = '<p style="padding:24px;font-family:serif">排盘内核加载失败，请重新安装应用。</p>';
    return;
  }

  /* ================= 基础工具 ================= */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function signed(n) { n = Math.round((Number(n) || 0) * 10) / 10; return (n > 0 ? '+' : '') + n; }
  function toDateStr(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function nowParts() {
    var d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), min: d.getMinutes() };
  }
  function on(sel, ev, fn, root) {
    var el = typeof sel === 'string' ? $(sel, root) : sel;
    if (el) el.addEventListener(ev, fn);
  }

  /* ================= 存储 ================= */
  var Native = (typeof window.Bridge !== 'undefined' && window.Bridge) ? window.Bridge : null;

  var LOCAL_OK = (function () {
    try { localStorage.setItem('__qs_t', '1'); localStorage.removeItem('__qs_t'); return true; }
    catch (e) { return false; }
  })();

  function lsGet(key, def) {
    if (!LOCAL_OK) return def;
    try {
      var s = localStorage.getItem(key);
      if (s == null || s === '') return def;
      return JSON.parse(s);
    } catch (e) { return def; }
  }
  function lsSet(key, val) {
    if (!LOCAL_OK) return;
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }
  function lsDel(key) {
    if (!LOCAL_OK) return;
    try { localStorage.removeItem(key); } catch (e) {}
  }

  // 设置（含 Key）优先写入原生 SharedPreferences
  function prefGet(key, def) {
    if (Native && typeof Native.getPref === 'function') {
      try {
        var s = Native.getPref(key);
        if (s != null && s !== '') return JSON.parse(s);
        return def;
      } catch (e) { return def; }
    }
    return lsGet(key, def);
  }
  function prefSet(key, val) {
    if (Native && typeof Native.setPref === 'function') {
      try { Native.setPref(key, JSON.stringify(val)); return; } catch (e) {}
    }
    lsSet(key, val);
  }

  /* ================= 常量 ================= */
  var DEFAULT_SETTINGS = {
    aiUrl: 'https://api.deepseek.com/chat/completions',
    aiModel: 'deepseek-chat',
    aiKey: '',
    aiLevel: 'core',
    aiThink: false,
    aiShao: true,
    trueSolar: false,
    longitude: 116.4,
    yezi: true
  };

  var CASE_CAT_LABEL = {
    '财': '财运', '婚': '婚姻', '病': '疾病', '官': '功名', '试': '考试', '行': '出行',
    '失': '失物', '讼': '官讼', '宅': '家宅', '胎': '胎产', '天时': '天时', '其他': '其他'
  };
  var CASE_CAT_KEYS = ['财', '婚', '病', '官', '试', '行', '失', '讼', '宅', '胎', '天时', '其他'];
  var SRC_CLASS = { '邵案': 'src-shao', '神言易': 'src-sy', '汇选': 'src-hx', '冯案': 'src-feng', '现壬': 'src-xr' };
  var FEEDBACK_LABEL = { pending: '待观察', hit: '应验', partial: '部分应验', miss: '不应验', unknown: '存疑' };

  var KEY_SHA = {
    '贵人': 1, '驿马': 1, '天马': 1, '丁马': 1, '桃花': 1, '日禄': 1, '羊刃': 1, '文昌': 1,
    '天医': 1, '生气': 1, '死气': 1, '死神': 1, '墓神': 1, '丧门': 1, '吊客': 1, '病符': 1,
    '太岁': 1, '岁破': 1, '月破': 1, '旬空': 1, '胎神': 1, '血支': 1, '血忌': 1, '华盖': 1, '将星': 1,
    '劫煞': 1, '亡神': 1, '孤辰': 1, '寡宿': 1, '天喜': 1, '天赦': 1, '闭口': 1
  };

  var GRID_POS = {
    '巳': [1, 1], '午': [1, 2], '未': [1, 3], '申': [1, 4],
    '辰': [2, 1], '酉': [2, 4],
    '卯': [3, 1], '戌': [3, 4],
    '寅': [4, 1], '丑': [4, 2], '子': [4, 3], '亥': [4, 4]
  };

  /* ================= 状态 ================= */
  var settings = Object.assign({}, DEFAULT_SETTINGS, prefGet('qs_settings', {}));
  settings.longitude = Number(settings.longitude) || DEFAULT_SETTINGS.longitude;
  settings.yezi = settings.yezi !== false;
  settings.trueSolar = !!settings.trueSolar;
  if (['compact', 'core', 'full'].indexOf(settings.aiLevel) < 0) settings.aiLevel = DEFAULT_SETTINGS.aiLevel;
  settings.aiThink = !!settings.aiThink;
  settings.aiShao = settings.aiShao !== false;

  var state = {
    pan: null,
    report: null,
    cat: '通用',
    chart: 'grid',
    timeMode: 'now',
    tab: 'cast',
    ai: { sig: '', msgs: [], log: [], busy: false, error: '', context: '', shao: '', shaoBusy: false, shaoError: '' },
    review: null,
    saved: lsGet('qs_saved', []),
    history: lsGet('qs_history', []),
    mineQ: '',
    caseSrc: '全部',
    caseCat: '全部',
    caseQ: '',
    caseLimit: 30,
    casesLoaded: false,
    modalSeq: 0,
    sameToken: 0
  };
  if (!Array.isArray(state.saved)) state.saved = [];
  if (!Array.isArray(state.history)) state.history = [];

  var casesPromise = null;
  var caseMap = {};
  var caseSigCache = {};
  var aiPending = {};
  var toastTimer = null;
  var qTimer = null;

  (function restoreLast() {
    var last = lsGet('qs_last', null);
    if (!last || !last.pan || !last.pan.tp || !last.pan.chuan) return;
    try {
      state.pan = last.pan;
      state.cat = last.cat || last.pan.category || '通用';
      state.report = XSA.analyze(state.pan, state.cat);
      state.review = (last.review && last.review.text != null) ? last.review : null;
    } catch (e) {
      state.pan = null;
      state.report = null;
    }
  })();

  /* ================= Toast / 弹层 ================= */
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2300);
  }

  function openModal(bodyHtml, opt) {
    opt = opt || {};
    state.modalSeq++;
    var root = $('#modal-root');
    var sub = opt.sub ? '<div class="modal-sub">' + esc(opt.sub) + '</div>' : '';
    var foot = opt.foot ? '<div class="modal-foot">' + opt.foot + '</div>' : '';
    root.innerHTML =
      '<div class="modal-mask" data-close-mask>' +
        '<div class="modal" role="dialog" aria-modal="true">' +
          '<div class="modal-head">' +
            '<div><h3>' + esc(opt.title || '') + '</h3>' + sub + '</div>' +
            '<button type="button" class="modal-close" data-close aria-label="关闭">×</button>' +
          '</div>' +
          '<div class="modal-body">' + (bodyHtml || '') + '</div>' +
          foot +
        '</div>' +
      '</div>';
    document.body.style.overflow = 'hidden';
    return state.modalSeq;
  }

  function closeModal() {
    var root = $('#modal-root');
    if (!root) return;
    root.innerHTML = '';
    state.modalSeq++;
    document.body.style.overflow = '';
  }

  function updateModal(bodyHtml, footHtml) {
    var root = $('#modal-root');
    if (!root) return;
    var bodyEl = root.querySelector('.modal-body');
    var modalEl = root.querySelector('.modal');
    if (!bodyEl || !modalEl) return;
    bodyEl.innerHTML = bodyHtml || '';
    var footEl = root.querySelector('.modal-foot');
    if (footHtml) {
      if (!footEl) {
        footEl = document.createElement('div');
        footEl.className = 'modal-foot';
        modalEl.appendChild(footEl);
      }
      footEl.innerHTML = footHtml;
    } else if (footEl) {
      footEl.parentNode.removeChild(footEl);
    }
    bodyEl.scrollTop = 0;
  }

  function confirmDialog(message, onYes, yesText) {
    openModal('<p class="confirm-text">' + esc(message) + '</p>', {
      title: '请确认',
      foot: '<button type="button" class="ghost" data-close>取消</button>' +
            '<button type="button" class="primary" id="confirm-yes">' + esc(yesText || '确定') + '</button>'
    });
    var btn = $('#confirm-yes');
    if (btn) {
      btn.addEventListener('click', function () {
        closeModal();
        if (typeof onYes === 'function') onYes();
      });
    }
  }

  /* ================= 文本 / Markdown ================= */
  function cleanText(t) {
    return String(t == null ? '' : t).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  }

  function previewText(t) {
    var s = cleanText(t).replace(/^#{1,4}\s*/gm, '').replace(/\s+/g, ' ').trim();
    return s.length > 120 ? s.slice(0, 120) + '…' : s;
  }

  function caseTextHtml(t) {
    var s = esc(cleanText(t));
    return s.replace(/^(#{1,4})\s+(.+)$/gm, '<div class="case-text-h">$2</div>');
  }

  function mdInline(s) {
    return s
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`\n]+)`/g, '<code>$1</code>');
  }

  function mdToHtml(md) {
    var lines = cleanText(md).split('\n');
    var html = '';
    var listType = null;
    function closeList() {
      if (listType) { html += '</' + listType + '>'; listType = null; }
    }
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].replace(/\s+$/, '');
      if (!line.trim()) { closeList(); continue; }
      var h = line.match(/^\s{0,3}(#{1,4})\s+(.*)$/);
      if (h) { closeList(); html += '<h4 class="md-h">' + mdInline(esc(h[2])) + '</h4>'; continue; }
      if (/^\s{0,3}([-*_])\1{2,}\s*$/.test(line)) { closeList(); html += '<hr>'; continue; }
      if (/^\s{0,3}>\s?/.test(line)) {
        closeList();
        html += '<blockquote>' + mdInline(esc(line.replace(/^\s{0,3}>\s?/, ''))) + '</blockquote>';
        continue;
      }
      var ul = line.match(/^\s*[-*+]\s+(.*)$/);
      if (ul) {
        if (listType !== 'ul') { closeList(); html += '<ul>'; listType = 'ul'; }
        html += '<li>' + mdInline(esc(ul[1])) + '</li>';
        continue;
      }
      var ol = line.match(/^\s*\d+[.、)]\s+(.*)$/);
      if (ol) {
        if (listType !== 'ol') { closeList(); html += '<ol>'; listType = 'ol'; }
        html += '<li>' + mdInline(esc(ol[1])) + '</li>';
        continue;
      }
      closeList();
      html += '<p>' + mdInline(esc(line)) + '</p>';
    }
    closeList();
    return html || '<p class="muted">（无内容）</p>';
  }

  /* ================= 剪贴板 / 分享 ================= */
  function fallbackCopy(text) {
    var ok = false;
    var ta = null;
    try {
      ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'readonly');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '0';
      ta.style.width = '1px';
      ta.style.height = '1px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      if (ta.setSelectionRange) ta.setSelectionRange(0, text.length);
      ok = document.execCommand('copy');
    } catch (e) { ok = false; }
    if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
    if (ok) { toast('已复制'); return; }
    toast('自动复制失败，请长按下方文本手动复制');
    openModal(
      '<p class="muted small">系统剪贴板不可用，请在下方文本框长按全选复制。</p>' +
      '<textarea id="copy-fallback-ta" class="copy-fallback" readonly rows="10">' + esc(text) + '</textarea>',
      { title: '手动复制', foot: '<button type="button" class="primary" data-close>关闭</button>' });
    setTimeout(function () {
      var el = $('#copy-fallback-ta');
      if (!el) return;
      try {
        el.focus();
        el.select();
        if (el.setSelectionRange) el.setSelectionRange(0, el.value.length);
      } catch (e) {}
    }, 80);
  }

  function copyText(text) {
    text = String(text == null ? '' : text);
    if (!text) { toast('没有可复制的内容'); return; }
    if (Native && typeof Native.copyText === 'function') {
      try {
        var r = Native.copyText(text);
        if (r !== false) { toast('已复制'); return; }
      } catch (e) {}
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        navigator.clipboard.writeText(text).then(function () { toast('已复制'); }, function () { fallbackCopy(text); });
        return;
      } catch (e) {}
    }
    fallbackCopy(text);
  }

  function shareText(title, text) {
    if (Native && typeof Native.shareText === 'function') {
      try { Native.shareText(title, text); return; } catch (e) {}
    }
    if (navigator.share) {
      navigator.share({ title: title, text: text }).catch(function () { copyText(text); });
      return;
    }
    copyText(text);
  }

  /* ================= Tab 与起课页 ================= */
  function switchTab(tab, silent) {
    state.tab = tab;
    $$('.screen').forEach(function (s) {
      s.classList.toggle('active', s.id === 'screen-' + tab);
    });
    $$('#tabbar button').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-tab') === tab);
    });
    if (tab === 'pan') renderPan();
    if (tab === 'duan') renderDuan();
    if (tab === 'cases') openCasesScreen();
    if (tab === 'mine') renderMine();
    if (!silent) window.scrollTo(0, 0);
  }

  function renderCatChips() {
    var box = $('#cat-chips');
    if (!box) return;
    box.innerHTML = XSA.CATS.map(function (c) {
      return '<button type="button" class="cat-chip' + (c.id === state.cat ? ' active' : '') + '"' +
        ' data-cat="' + esc(c.id) + '" title="' + esc(c.hint) + '">' +
        '<span class="ci">' + esc(c.icon) + '</span><span>' + esc(c.id) + '</span></button>';
    }).join('');
  }

  function renderDuanCats() {
    var box = $('#duan-cat');
    if (!box) return;
    box.innerHTML = XSA.CATS.map(function (c) {
      return '<button type="button" class="cat-pill' + (c.id === state.cat ? ' active' : '') + '"' +
        ' data-cat="' + esc(c.id) + '">' + esc(c.id) + '</button>';
    }).join('');
  }

  function setCat(cat) {
    if (!cat) return;
    state.cat = cat;
    $$('.cat-chip').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-cat') === cat);
    });
    $$('.cat-pill').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-cat') === cat);
    });
    if (state.pan) {
      try { state.report = XSA.analyze(state.pan, cat); } catch (e) { return; }
      resetAI();
      renderPanMeta();
      renderDuan();
      renderCastPreview();
    }
  }

  function daysInMonth(y, m) {
    return new Date(y, m, 0).getDate();
  }

  function fillTimeSelects() {
    var ye = $('#in-year'), mo = $('#in-month'), he = $('#in-hour'), me = $('#in-minute');
    if (ye) {
      var yh = '';
      for (var y = 1900; y <= 2100; y++) yh += '<option value="' + y + '">' + y + '年</option>';
      ye.innerHTML = yh;
    }
    if (mo) {
      var mh = '';
      for (var m = 1; m <= 12; m++) mh += '<option value="' + m + '">' + m + '月</option>';
      mo.innerHTML = mh;
    }
    if (he) {
      var hh = '';
      for (var h = 0; h <= 23; h++) hh += '<option value="' + h + '">' + pad2(h) + '时</option>';
      he.innerHTML = hh;
    }
    if (me) {
      var mih = '';
      for (var mi = 0; mi <= 59; mi++) mih += '<option value="' + mi + '">' + pad2(mi) + '分</option>';
      me.innerHTML = mih;
    }
    updateDayOptions();
  }

  function updateDayOptions(day) {
    var ye = $('#in-year'), mo = $('#in-month'), de = $('#in-day');
    if (!ye || !mo || !de) return;
    var y = parseInt(ye.value, 10), m = parseInt(mo.value, 10);
    var max = (y && m) ? daysInMonth(y, m) : 31;
    var cur = day != null ? day : (parseInt(de.value, 10) || 1);
    var html = '';
    for (var d = 1; d <= max; d++) html += '<option value="' + d + '">' + d + '日</option>';
    de.innerHTML = html;
    de.value = String(Math.min(cur, max));
  }

  function setNowInputs() {
    var p = nowParts();
    var ye = $('#in-year'), mo = $('#in-month'), he = $('#in-hour'), me = $('#in-minute');
    if (ye) ye.value = String(p.y);
    if (mo) mo.value = String(p.m);
    updateDayOptions(p.d);
    if (he) he.value = String(p.h);
    if (me) me.value = String(p.min);
  }

  function readManualTime() {
    var ye = $('#in-year'), mo = $('#in-month'), de = $('#in-day'), he = $('#in-hour'), me = $('#in-minute');
    if (!ye || !mo || !de || !he) return null;
    var y = parseInt(ye.value, 10), m = parseInt(mo.value, 10), d = parseInt(de.value, 10);
    var h = parseInt(he.value, 10), mi = me ? parseInt(me.value, 10) : 0;
    if (!(y >= 1900 && y <= 2100) || !(m >= 1 && m <= 12) || !(d >= 1 && d <= 31) || !(h >= 0 && h <= 23)) return null;
    return { y: y, m: m, d: d, h: h, min: (mi >= 0 && mi <= 59) ? mi : 0 };
  }

  function setTimeMode(mode) {
    state.timeMode = mode;
    $$('#time-mode button').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-mode') === mode);
    });
    var manual = $('#time-manual');
    if (manual) manual.classList.toggle('hidden', mode !== 'manual');
    var djs = $('#time-djs');
    if (djs) djs.classList.toggle('hidden', mode !== 'djs');
    updateTimeHint();
  }

  function updateTimeHint() {
    var el = $('#time-hint');
    if (!el) return;
    if (state.timeMode === 'now') {
      var p = nowParts();
      el.textContent = '将以此刻 ' + p.y + '-' + pad2(p.m) + '-' + pad2(p.d) +
        ' ' + pad2(p.h) + ':' + pad2(p.min) + ' 起课';
    } else if (state.timeMode === 'djs') {
      el.textContent = '按日柱、月将、时支直接起课';
    } else {
      var p = readManualTime();
      el.textContent = p
        ? '将以 ' + p.y + '-' + pad2(p.m) + '-' + pad2(p.d) + ' ' + pad2(p.h) + ':' + pad2(p.min) + ' 起课'
        : '按指定时刻起课';
    }
  }

  function fillSelect(sel, items, emptyLabel) {
    var el = $(sel);
    if (!el) return;
    var html = '<option value="">' + esc(emptyLabel) + '</option>';
    html += items.map(function (z) {
      return '<option value="' + esc(z) + '">' + esc(z) + '</option>';
    }).join('');
    el.innerHTML = html;
  }

  function fillManualSelects() {
    fillSelect('#man-year', XS.JIAZI, '自动');
    fillSelect('#man-month', XS.JIAZI, '自动');
    fillSelect('#man-day', XS.JIAZI, '自动');
    fillSelect('#man-hour', XS.JIAZI, '自动');
    fillSelect('#man-jian', XS.ZHI, '自动');
    fillSelect('#man-jiang', XS.ZHI, '自动');
    fillSelect('#djs-day', XS.JIAZI, '选日柱');
    fillSelect('#djs-jiang', XS.ZHI, '选月将');
    fillSelect('#djs-shi', XS.ZHI, '选时支');
  }

  function readManualOverride() {
    var ov = {};
    var map = { manYear: 'yearGZ', manMonth: 'monthGZ', manDay: 'dayGZ', manHour: 'hourGZ', manJian: 'jian', manJiang: 'jiang' };
    var labels = { manYear: '年柱', manMonth: '月柱', manDay: '日柱', manHour: '时柱', manJian: '月建', manJiang: '月将' };
    var sel = { manYear: '#man-year', manMonth: '#man-month', manDay: '#man-day', manHour: '#man-hour', manJian: '#man-jian', manJiang: '#man-jiang' };
    var parts = [];
    Object.keys(map).forEach(function (k) {
      var el = $(sel[k]);
      var v = el ? el.value : '';
      if (v) { ov[map[k]] = v; parts.push(labels[k] + v); }
    });
    var taiEl = $('#in-taishui');
    if (taiEl && taiEl.value) { ov.taishui = taiEl.value; parts.push('太岁' + taiEl.value); }
    return { value: Object.keys(ov).length ? ov : null, labels: parts };
  }

  function updateManualSummary() {
    var el = $('#manual-summary');
    if (!el) return;
    var parts = [];
    [['#man-year', '年'], ['#man-month', '月'], ['#man-day', '日'], ['#man-hour', '时']].forEach(function (p) {
      var v = $(p[0]) ? $(p[0]).value : '';
      if (v) parts.push(p[1] + v);
    });
    var jian = $('#man-jian') ? $('#man-jian').value : '';
    var jiang = $('#man-jiang') ? $('#man-jiang').value : '';
    if (jian) parts.push('建' + jian);
    if (jiang) parts.push('将' + jiang);
    el.textContent = parts.length ? parts.join(' · ') : '自动';
  }

  function syncManualFromTime() {
    var p;
    if (state.timeMode === 'manual') {
      p = readManualTime();
      if (!p) { toast('请先选择完整的年月日时'); return; }
    } else {
      p = nowParts();
    }
    var truesolar = $('#opt-truesolar') ? $('#opt-truesolar').checked : false;
    var lon = parseFloat($('#in-longitude') ? $('#in-longitude').value : '');
    var yezi = $('#opt-yezi') ? $('#opt-yezi').checked : true;
    if (truesolar && !(lon >= 70 && lon <= 140)) { toast('请输入 70–140 之间的经度'); return; }
    try {
      var cal = XS.calcCalendar(p.y, p.m, p.d, p.h, p.min, {
        trueSolar: truesolar, longitude: truesolar ? lon : undefined, yezi: yezi
      });
      var sz = cal.sizhu;
      if ($('#man-year')) $('#man-year').value = sz.year || '';
      if ($('#man-month')) $('#man-month').value = sz.month || '';
      if ($('#man-day')) $('#man-day').value = sz.day || '';
      if ($('#man-hour')) $('#man-hour').value = sz.hour || '';
      if ($('#man-jian')) $('#man-jian').value = cal.jian || '';
      if ($('#man-jiang')) $('#man-jiang').value = cal.jiang || '';
      updateManualSummary();
      updateNianming();
      toast('已按所择时刻填入');
    } catch (e) {
      toast('推算失败：' + (e.message || e));
    }
  }

  function clearManualOverride() {
    ['#man-year', '#man-month', '#man-day', '#man-hour', '#man-jian', '#man-jiang'].forEach(function (s) {
      var el = $(s);
      if (el) el.value = '';
    });
    updateManualSummary();
    updateNianming();
    toast('已恢复自动推算');
  }

  function updateNianming() {
    var mingEl = $('#in-ming'), byEl = $('#in-birthyear'), sexEl = $('#in-sex'), nianEl = $('#in-nian');
    var taiEl = $('#in-taishui');
    if (!mingEl || !byEl || !sexEl || !nianEl) return;
    var ming = mingEl.value;
    var byRaw = byEl.value.trim();
    var by = parseInt(byRaw, 10);
    var sex = sexEl.value;
    var manual = nianEl.value;
    var manYear = $('#man-year') ? $('#man-year').value : '';
    var taiSel = taiEl ? taiEl.value : '';
    var hint = $('#nianming-hint');
    var summary = $('#nianming-summary');
    var auto = null;

    var nowY = new Date().getFullYear();
    var tai = taiSel || (manYear ? manYear[1] : XS.ZHI[((nowY - 4) % 12 + 12) % 12]);
    if (ming && byRaw && by >= 1900 && by <= 2100) {
      try { auto = XS.xingNian(ming, tai, sex, by, nowY); } catch (e) { auto = null; }
    }

    var parts = [];
    if (ming) parts.push('本命' + ming);
    if (manual) parts.push('行年' + manual);
    else if (auto) parts.push('行年' + auto.zhi);
    if (taiSel) parts.push('太岁' + taiSel);
    if (summary) summary.textContent = parts.length ? parts.join(' · ') : '未填';

    if (hint) {
      if (manual) {
        hint.textContent = '已手选行年 ' + manual + '，起课时优先采用；本命与出生年仍用于命宫参考。';
      } else if (auto) {
        hint.textContent = '按 ' + (taiSel ? '手选太岁 ' + taiSel : '公元 ' + nowY + ' 年太岁') + '推：虚岁 ' + auto.age +
          '，行年 ' + auto.zhi + (auto.agree ? '（与本命太岁推法一致）' : '（两种推法有出入，可手选校正）') + '。';
      } else if (ming && byRaw) {
        hint.textContent = '出生年需在 1900–2100 之间，才能自动推行年。';
      } else {
        hint.textContent = '填写本命与出生年，可按太岁自动推虚岁行年；也可直接手选行年。太岁单独选择后，年神煞与行年皆以所选太岁为准。';
      }
    }
  }

  function applySettingsToCast() {
    var ts = $('#opt-truesolar'), lon = $('#in-longitude'), yz = $('#opt-yezi'), row = $('#lon-row');
    if (ts) ts.checked = !!settings.trueSolar;
    if (lon) lon.value = settings.longitude;
    if (yz) yz.checked = settings.yezi !== false;
    if (row) row.classList.toggle('hidden', !settings.trueSolar);
  }

  function updateAiLevelHint() {
    var el = $('#ai-level-hint');
    if (!el) return;
    var lvl = settings.aiLevel;
    if (lvl === 'full') {
      el.textContent = '全量判据约 41 万字符，超出多数模型上下文，可能报错或截断；仅建议大上下文模型选用。';
      el.style.color = 'var(--cinnabar)';
    } else if (lvl === 'core') {
      el.textContent = '标准判据约 3.3 万字符，适合常规模型；每次请求都会携带，耗时与费用略增。';
      el.style.color = '';
    } else {
      el.textContent = '精简模式仅发送内置要点，最快最省，适合快速试断。';
      el.style.color = '';
    }
  }

  function syncSettingsUI() {
    var url = $('#ai-url'), model = $('#ai-model'), key = $('#ai-key');
    if (url) url.value = settings.aiUrl || '';
    if (model) model.value = settings.aiModel || '';
    if (key) key.value = settings.aiKey || '';
    var lvl = $('#ai-level'), th = $('#ai-think'), sh = $('#ai-shao-auto');
    if (lvl) lvl.value = settings.aiLevel || 'core';
    if (th) th.checked = !!settings.aiThink;
    if (sh) sh.checked = settings.aiShao !== false;
    updateAiLevelHint();
    var st = $('#set-truesolar'), sl = $('#set-longitude'), sy = $('#set-yezi');
    if (st) st.checked = !!settings.trueSolar;
    if (sl) sl.value = settings.longitude;
    if (sy) sy.checked = settings.yezi !== false;
  }

  /* ================= 排盘 ================= */
  function afterCast(pan) {
    state.pan = pan;
    state.report = XSA.analyze(pan, state.cat);
    state.review = null;
    resetAI();
    persistLast();
    pushHistory();
    renderCastPreview();
    renderMine();
    switchTab('pan', true);
    window.scrollTo(0, 0);
    toast('课成 · ' + pan.keti + (pan.ketiSub ? '（' + pan.ketiSub + '）' : ''));
  }

  function castNow(p) {
    var truesolar = $('#opt-truesolar').checked;
    var lon = parseFloat($('#in-longitude').value);
    if (truesolar && !(lon >= 70 && lon <= 140)) { toast('请输入 70–140 之间的经度'); return; }
    var yezi = $('#opt-yezi').checked;
    var ming = $('#in-ming').value;
    var sex = $('#in-sex').value;
    var byRaw = $('#in-birthyear').value.trim();
    var by = parseInt(byRaw, 10);
    if (byRaw && !(by >= 1900 && by <= 2100)) { toast('出生年应在 1900–2100 之间'); return; }
    var manualNian = $('#in-nian').value;
    var question = $('#in-question').value.trim();
    var manInfo = readManualOverride();
    var man = manInfo.value || {};

    try {
      var cal0 = XS.calcCalendar(p.y, p.m, p.d, p.h, p.min, {
        trueSolar: truesolar,
        longitude: truesolar ? lon : undefined,
        yezi: yezi
      });
      var tai = man.taishui || (man.yearGZ ? man.yearGZ[1] : cal0.sizhu.yearZhi);
      var nian = manualNian;
      if (!nian && ming && by) {
        var xn = XS.xingNian(ming, tai, sex, by, cal0.correct.y);
        if (xn) nian = xn.zhi;
      }
      var pan = XS.qiPan({
        date: { y: p.y, m: p.m, d: p.d, h: p.h, min: p.min },
        trueSolar: truesolar,
        longitude: truesolar ? lon : undefined,
        yezi: yezi,
        override: manInfo.value || undefined,
        ming: ming || '',
        nian: nian || '',
        sex: sex,
        birthYear: by || '',
        category: state.cat,
        question: question
      });
      afterCast(pan);
    } catch (err) {
      if (window.console && console.error) console.error(err);
      toast('排盘失败：' + (err && err.message ? err.message : '请检查输入'));
    }
  }

  function castDjs() {
    var day = $('#djs-day') ? $('#djs-day').value : '';
    var jiang = $('#djs-jiang') ? $('#djs-jiang').value : '';
    var shi = $('#djs-shi') ? $('#djs-shi').value : '';
    if (!day || !jiang || !shi) { toast('请选择日柱、月将与时支'); return; }
    var ming = $('#in-ming').value;
    var sex = $('#in-sex').value;
    var byRaw = $('#in-birthyear').value.trim();
    var by = parseInt(byRaw, 10);
    if (byRaw && !(by >= 1900 && by <= 2100)) { toast('出生年应在 1900–2100 之间'); return; }
    var manualNian = $('#in-nian').value;
    var question = $('#in-question').value.trim();
    var taiSel = $('#in-taishui') ? $('#in-taishui').value : '';
    var nowY = new Date().getFullYear();
    var tai = taiSel || XS.ZHI[((nowY - 4) % 12 + 12) % 12];
    var nian = manualNian;
    if (!nian && ming && by) {
      try {
        var xn = XS.xingNian(ming, tai, sex, by, nowY);
        if (xn) nian = xn.zhi;
      } catch (e) {}
    }
    var hourGan = XS.GAN[(XS.GAN.indexOf(day[0]) * 2 + XS.zi(shi)) % 10];
    var jian = XS.ZHI[(1 - XS.zi(jiang) + 12) % 12];
    try {
      var pan = XS.qiPan({
        manual: true,
        day: day,
        jiang: jiang,
        shi: shi,
        jian: jian,
        yearZhi: tai,
        hourGZ: hourGan + shi,
        ming: ming || '',
        nian: nian || '',
        sex: sex,
        birthYear: by || '',
        category: state.cat,
        question: question
      });
      afterCast(pan);
    } catch (err) {
      if (window.console && console.error) console.error(err);
      toast('排盘失败：' + (err && err.message ? err.message : '请检查输入'));
    }
  }

  function persistLast() {
    if (!state.pan) return;
    lsSet('qs_last', { pan: state.pan, cat: state.cat, ts: Date.now(), review: state.review || null });
  }

  function panTitle() {
    var p = state.pan;
    if (!p) return '';
    if (p.question && p.question.trim()) return p.question.trim().slice(0, 60);
    return state.cat + '占 · ' + p.day + '日' + p.jiang + '将' + p.shi + '时';
  }

  function pushHistory(titleOverride) {
    var p = state.pan;
    if (!p) return;
    var sig = XSA.panSignature(p);
    var title = (titleOverride || panTitle()).slice(0, 70);
    state.history = state.history.filter(function (h) {
      return !(h && h.sig === sig && h.title === title && h.cat === state.cat);
    });
    state.history.unshift({
      id: 'h' + Date.now(),
      ts: Date.now(),
      title: title,
      cat: state.cat,
      sig: sig,
      pan: p
    });
    state.history = state.history.slice(0, 6);
    lsSet('qs_history', state.history);
  }

  function renderCastPreview() {
    var box = $('#cast-preview');
    if (!box) return;
    var p = state.pan;
    if (!p) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    var chuan = p.chuan.map(function (c) { return (c.gan || '') + c.zhi; }).join(' → ');
    var sike = p.sikeCells.map(function (c) { return (c.gan || '') + c.zhi; }).join('／');
    var q = p.question ? esc(p.question) : esc(state.cat + '占');
    box.classList.remove('hidden');
    box.innerHTML =
      '<div class="card preview-card">' +
        '<div class="preview-head"><div class="seal" aria-hidden="true">课</div>' +
          '<div><strong>' + esc(p.day) + '日 · ' + esc(p.jiang) + '将 ' + esc(p.shi) + '时</strong>' +
          '<div class="muted small">' + esc(p.keti) + (p.ketiSub ? '（' + esc(p.ketiSub) + '）' : '') +
          ' · 旬空 ' + esc(p.kong.join('')) + '</div></div></div>' +
        '<div class="preview-body">占：' + q + '<br>四课 <b>' + esc(sike) + '</b><br>三传 <b>' + esc(chuan) + '</b></div>' +
        '<div class="preview-actions">' +
          '<button type="button" class="ghost" data-preview="pan">看盘面</button>' +
          '<button type="button" class="primary" data-preview="duan">看断课</button>' +
        '</div>' +
      '</div>';
  }

  /* ================= 盘面渲染 ================= */
  function renderPan() {
    var has = !!(state.pan && state.report);
    if (state.pan && !state.report) {
      try { state.report = XSA.analyze(state.pan, state.cat); } catch (e) { has = false; }
    }
    var empty = $('#pan-empty'), body = $('#pan-body');
    if (empty) empty.classList.toggle('hidden', has);
    if (body) body.classList.toggle('hidden', !has);
    if (!has) return;
    renderPanMeta();
    renderReviewBar();
    renderChart();
    renderGe();
    renderSike();
    renderChuan();
    renderSha();
    renderCal();
  }

  function renderPanMeta() {
    var p = state.pan, box = $('#pan-meta');
    if (!p || !box) return;
    var sz = (p.cal && p.cal.sizhu) || {};
    var year = sz.year || '—', month = sz.month || '—', hour = sz.hour || '—';
    var day = sz.day || p.day;
    var chips = [];
    chips.push('<span class="chip">月建 <b>' + esc(p.jian) + '</b></span>');
    chips.push('<span class="chip">月将 <b>' + esc(p.jiang) + '</b></span>');
    chips.push('<span class="chip">时支 <b>' + esc(p.shi) + '</b></span>');
    chips.push('<span class="chip">旬首 <b>' + esc(p.xun) + '</b></span>');
    chips.push('<span class="chip warn">旬空 <b>' + esc(p.kong.join('')) + '</b></span>');
    if (p.jiangbu) {
      chips.push('<span class="chip gold">贵人 <b>' + esc(p.jiangbu.gui) + '</b> · ' +
        (p.jiangbu.day ? '昼' : '夜') + '贵</span>');
    }
    if (p.wangshuai) {
      chips.push('<span class="chip">日干 <b>' + esc(p.wangshuai.state) + '</b></span>');
    }
    if (p.ming) chips.push('<span class="chip gold">本命 <b>' + esc(p.ming) + '</b></span>');
    if (p.nian) chips.push('<span class="chip gold">行年 <b>' + esc(p.nian) + '</b></span>');
    chips.push('<span class="chip">' + esc(state.cat) + '</span>');
    var qHtml = p.question
      ? '<div class="meta-chips meta-question"><span class="chip gold">占：' + esc(p.question) + '</span></div>'
      : '';
    var schoolHtml = '<div class="school-note">' + esc(XSA.schoolShort(p)) + '</div>';
    box.innerHTML =
      '<div class="sizhu-row">' +
        '<div class="sz"><span>年</span><b>' + esc(year) + '</b></div>' +
        '<div class="sz"><span>月</span><b>' + esc(month) + '</b></div>' +
        '<div class="sz day"><span>日</span><b>' + esc(day) + '</b></div>' +
        '<div class="sz"><span>时</span><b>' + esc(hour) + '</b></div>' +
      '</div>' +
      '<div class="meta-chips">' + chips.join('') + '</div>' + qHtml + schoolHtml;
  }

  function reviewCompare() {
    var p = state.pan, r = state.review;
    var computed = p ? p.chuanRaw.join('') : '';
    var original = (r && r.ch) ? String(r.ch).replace(/[、，,\s]/g, '') : '';
    var same = null;
    if (original && computed) same = original === computed;
    return { computed: computed, original: original, same: same };
  }

  function renderReviewBar() {
    var box = $('#review-bar');
    if (!box) return;
    var r = state.review;
    if (!r) {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }
    var cmp = reviewCompare();
    var status = '';
    if (cmp.same !== null) {
      status = ' · <b class="' + (cmp.same ? 'ok' : 'diff') + '">' +
        (cmp.same ? '三传一致' : '三传有异') + '</b>';
    }
    box.innerHTML =
      '<div class="review-main">' +
        '<div><span class="review-tag">古案复盘</span>' +
          '<span class="review-title">' + esc(r.q || '古案') + '</span></div>' +
        '<div class="review-sub">' + esc((r.src ? r.src + ' · ' : '') +
          '原案三传 ' + (r.ch || '未录')) + status + ' · 点右看原断</div>' +
      '</div>' +
      '<button type="button" class="ghost small" id="btn-review-text">看原断</button>';
    box.classList.remove('hidden');
  }

  function jiangClass(j) {
    if (XS.JIANG_GOOD[j]) return ' j-good';
    if (XS.JIANG_BAD[j]) return ' j-bad';
    return '';
  }

  function centerHtml(p) {
    return '<div class="cc-day"><b>' + esc(p.dayGan) + '</b>' + esc(p.dayZhi) + '日</div>' +
      '<div class="cc-line">' + esc(p.jiang) + '将 · ' + esc(p.shi) + '时</div>' +
      '<div class="cc-keti">' + esc(p.keti) + (p.ketiSub ? ' · ' + esc(p.ketiSub) : '') + '</div>' +
      '<div class="cc-kong">旬空 ' + esc(p.kong.join('')) + ' · ' + esc(p.wangshuai ? p.wangshuai.state : '') + '</div>';
  }

  function cellInner(p, z, di, chuanMap) {
    var jiang = (p.jiangbu && p.jiangbu.map[z]) || '';
    var gan = '';
    try { gan = XS.xunGan(p.day, z); } catch (e) { gan = ''; }
    var kong = p.kong.indexOf(z) >= 0;
    var badges = [];
    var list = chuanMap[z] || [];
    for (var i = 0; i < list.length; i++) {
      badges.push('<span class="p-badge">' + esc(list[i]) + '</span>');
    }
    if (p.ming === di) badges.push('<span class="p-badge j">命</span>');
    if (p.nian === di) badges.push('<span class="p-badge m">年</span>');
    if (p.dayZhi === di) badges.push('<span class="p-badge j">日</span>');
    var sha = p.shensha[z] || [];
    var hasKey = false;
    for (var k = 0; k < sha.length; k++) if (KEY_SHA[sha[k].name]) { hasKey = true; break; }
    return '<div class="p-top">' +
        '<span class="p-jiang' + jiangClass(jiang) + '">' + esc(XS.JIANG_ABBR[jiang] || jiang) + '</span>' +
        (gan ? '<span class="p-gan">' + esc(gan) + '</span>' : '') +
      '</div>' +
      '<div class="p-zhi">' + esc(z) + '</div>' +
      '<div class="p-di">' + esc(di) + '</div>' +
      '<div class="p-badges">' + badges.join('') + '</div>' +
      (hasKey ? '<span class="p-sha-dot"></span>' : '');
  }

  function layoutChartRadius() {
    var wrap = $('#chart-wrap');
    if (!wrap) return;
    var w = wrap.clientWidth || wrap.getBoundingClientRect().width || 0;
    if (w > 0) wrap.style.setProperty('--r', Math.max(96, Math.round(w / 2 - 44)) + 'px');
  }

  function renderChart() {
    var p = state.pan;
    if (!p) return;
    var circle = $('#chart-circle'), grid = $('#chart-grid');
    if (!circle || !grid) return;
    circle.classList.toggle('hidden', state.chart !== 'circle');
    grid.classList.toggle('hidden', state.chart !== 'grid');
    $$('#chart-mode button').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-mode') === state.chart);
    });

    var chuanMap = {};
    p.chuan.forEach(function (c) {
      if (!chuanMap[c.zhi]) chuanMap[c.zhi] = [];
      chuanMap[c.zhi].push(c.label || '传');
    });
    var sikeSet = {};
    p.sikeCells.forEach(function (c) { sikeSet[c.zhi] = true; });

    var palaces = [];
    XS.ZHI.forEach(function (di, idx) {
      var z = p.tp[di];
      var ang = ((idx - 6 + 12) % 12) * 30; // 子在下，顺时针排十二支
      var cls = 'palace' +
        (sikeSet[z] ? ' is-sike' : '') +
        (chuanMap[z] ? ' is-chuan' : '') +
        (p.kong.indexOf(z) >= 0 ? ' is-kong' : '');
      palaces.push('<button type="button" class="' + cls + '" data-di="' + esc(di) +
        '" style="--a:' + ang + 'deg;--na:' + (-ang) + 'deg" aria-label="地盘' + esc(di) + '，天盘' + esc(z) + '">' +
        cellInner(p, z, di, chuanMap) + '</button>');
    });
    circle.innerHTML = palaces.join('') + '<div class="chart-center">' + centerHtml(p) + '</div>';

    var cells = [];
    XS.ZHI.forEach(function (di) {
      var z = p.tp[di];
      var pos = GRID_POS[di] || [1, 1];
      var cls = 'grid-cell' +
        (sikeSet[z] ? ' is-sike' : '') +
        (chuanMap[z] ? ' is-chuan' : '') +
        (p.kong.indexOf(z) >= 0 ? ' is-kong' : '');
      cells.push('<button type="button" class="' + cls + '" data-di="' + esc(di) +
        '" style="grid-row:' + pos[0] + ';grid-column:' + pos[1] + '" aria-label="地盘' + esc(di) + '，天盘' + esc(z) + '">' +
        cellInner(p, z, di, chuanMap) + '</button>');
    });
    grid.innerHTML = cells.join('') + '<div class="grid-center">' + centerHtml(p) + '</div>';
    layoutChartRadius();
  }

  function renderGe() {
    var p = state.pan, box = $('#pan-ge');
    if (!p || !box) return;
    var list = [];
    try { list = XSA.chuanGe(p) || []; } catch (e) { list = []; }
    if (!list.length) {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }
    box.classList.remove('hidden');
    box.innerHTML = '<span class="ge-key">格</span>' + list.map(function (g) {
      return '<span class="ge-item' + (g.tone ? ' ' + g.tone : '') + '"><b>' + esc(g.name) + '</b>' +
        (g.note ? '<em>· ' + esc(g.note) + '</em>' : '') + '</span>';
    }).join('');
  }

  function renderSike() {
    var p = state.pan, box = $('#sike-row');
    if (!p || !box) return;
    box.innerHTML = p.sikeCells.map(function (c, i) {
      var lowerLabel = i === 0 ? '干' : (i === 2 ? '支' : '');
      return '<div class="sike-card' + (c.kong ? ' kong' : '') + '">' +
        '<span class="sike-mark">' + ['一', '二', '三', '四'][i] + '</span>' +
        '<div class="sike-head">' + esc(c.lesson || '') + '</div>' +
        '<div class="sike-top">' +
          '<span class="p-jiang' + jiangClass(c.jiang) + '">' + esc(XS.JIANG_ABBR[c.jiang] || c.jiang) + '</span>' +
          (c.gan ? '<span class="p-gan">' + esc(c.gan) + '</span>' : '') +
        '</div>' +
        '<div class="sike-zhi">' + esc(c.zhi) + '</div>' +
        '<div class="sike-sub">' + esc(c.lq) + (c.kong ? ' · 空' : '') + '<br>' + esc(c.wx) + '</div>' +
        '<div class="sike-lower">' +
          '<span class="sike-lower-label">下</span>' +
          '<span class="sike-lower-zhi">' + esc(c.lower || '') + '</span>' +
          (lowerLabel ? '<span class="sike-lower-tag">' + lowerLabel + '</span>' : '') +
        '</div>' +
      '</div>';
    }).join('');
  }

  function renderChuan() {
    var p = state.pan, box = $('#chuan-row');
    if (!p || !box) return;
    var html = [];
    p.chuan.forEach(function (c, i) {
      if (i > 0) html.push('<div class="chuan-link" aria-hidden="true">↓</div>');
      html.push('<div class="chuan-card' + (c.kong ? ' kong' : '') + '">' +
        '<div class="chuan-label">' + esc(c.label || ['初传', '中传', '末传'][i]) + '</div>' +
        '<div class="chuan-glyph">' +
          '<div class="chuan-top">' +
            '<span class="p-jiang' + jiangClass(c.jiang) + '">' + esc(XS.JIANG_ABBR[c.jiang] || c.jiang) + '</span>' +
            (c.gan ? '<span class="p-gan">' + esc(c.gan) + '</span>' : '') +
          '</div>' +
          '<div class="chuan-zhi">' + esc(c.zhi) + '</div>' +
        '</div>' +
        '<div class="chuan-sub">' +
          '<span>' + esc(c.lq) + (c.kong ? ' · 空' : '') + ' · ' + esc(c.wx || XS.WX_Z[c.zhi]) + '</span>' +
          '<small>临' + esc(c.di) + '宫</small>' +
        '</div>' +
      '</div>');
    });
    box.innerHTML = html.join('');
  }

  function renderSha() {
    var p = state.pan, box = $('#sha-cloud');
    if (!p || !box) return;
    var groups = [];
    XS.ZHI.forEach(function (z) {
      var arr = p.shensha[z] || [];
      var seen = {}, tags = [];
      arr.forEach(function (s) {
        if (!KEY_SHA[s.name] || seen[s.name]) return;
        seen[s.name] = 1;
        tags.push('<span class="sha-tag" title="' + esc(s.name + ' · ' + (s.src || '')) + '">' + esc(s.name) + '</span>');
      });
      if (tags.length) {
        groups.push('<div class="sha-group"><span class="sha-zhi">' + esc(z) + '</span>' +
          '<div class="sha-tags">' + tags.join('') + '</div></div>');
      }
    });
    box.innerHTML = groups.length ? groups.join('') : '<div class="muted small">常用神煞未现。</div>';
  }

  function fmtTerm(t) {
    if (!t) return '';
    return t.name + ' ' + t.y + '-' + pad2(t.m) + '-' + pad2(t.d) + ' ' + pad2(t.h) + ':' + pad2(t.min);
  }

  function cellLabel(c) {
    if (!c) return '';
    return (c.gan || '') + c.zhi + '（' + (c.jiang || '') + '）';
  }

  function renderCal() {
    var p = state.pan, box = $('#cal-detail');
    if (!p || !box) return;
    var cal = p.cal || {};
    var rows = [];
    var when = '手排（古案复盘）';
    if (cal.correct) {
      when = cal.correct.y + '-' + pad2(cal.correct.m) + '-' + pad2(cal.correct.d) +
        ' ' + pad2(cal.correct.h) + ':' + pad2(cal.correct.min);
      if (cal.correct.offsetMin) {
        when += '（真太阳时 ' + (cal.correct.offsetMin > 0 ? '+' : '') +
          cal.correct.offsetMin.toFixed(1) + ' 分）';
      }
    }
    rows.push(['时刻', when]);
    var sz = cal.sizhu || {};
    var pillars = [sz.year, sz.month, sz.day, sz.hour].filter(Boolean);
    if (pillars.length) rows.push(['四柱', pillars.join('　')]);
    rows.push(['月建', esc(p.jian) + '（以节为界） · 月将 ' + esc(p.jiang) + '（以中气为界）']);
    rows.push(['太岁', esc(p.taishui || p.yearZhi || '—') + '（年神煞与行年依据）']);
    rows.push(['旬空', esc(p.xun) + '旬 · 空 ' + esc(p.kong.join(''))]);
    if (p.jiangbu) {
      rows.push(['贵人', esc(p.jiangbu.gui) + '（' + (p.jiangbu.day ? '昼' : '夜') + '贵人） · ' +
        esc(p.jiangbu.dir) + '布十二天将']);
    }
    if (p.wangshuai) {
      rows.push(['旺衰', '月令 ' + esc(p.wangshuai.monthWx) + '，日干 ' + esc(p.wangshuai.dayWx) +
        '，日干处「' + esc(p.wangshuai.state) + '」']);
    }
    if (cal.prevTerm) rows.push(['前一节/气', fmtTerm(cal.prevTerm)]);
    if (cal.nextTerm) rows.push(['后一节/气', fmtTerm(cal.nextTerm)]);
    if (p.benming) rows.push(['本命', esc(p.ming) + '命，上见 ' + cellLabel(p.benming.shang)]);
    if (p.xingnian) rows.push(['行年', esc(p.nian) + '年，上见 ' + cellLabel(p.xingnian.shang)]);
    var html = rows.map(function (r) {
      return '<div class="cal-line"><b>' + esc(r[0]) + '</b><span>' + r[1] + '</span></div>';
    }).join('');
    if (cal.notes && cal.notes.length) {
      html += '<div class="cal-line"><b>校正</b><span class="cal-note">' + cal.notes.map(esc).join('；') + '</span></div>';
    }
    if (cal.manual) {
      html += '<div class="cal-line"><b>说明</b><span class="cal-note">古案仅录日柱、月将与时辰，月建取月将代用，旺衰神煞仅供参考。</span></div>';
    }
    box.innerHTML = html;
  }

  /* ================= 宫位详情 ================= */
  var ZHI_HAI = { 子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅', 卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉' };
  var ZHI_PO = { 子: '酉', 酉: '子', 丑: '辰', 辰: '丑', 寅: '亥', 亥: '寅', 卯: '午', 午: '卯', 巳: '申', 申: '巳', 未: '戌', 戌: '未' };
  var ZHI_XING = { 子: '卯', 卯: '子', 寅: '巳', 巳: '申', 申: '寅', 丑: '戌', 戌: '未', 未: '丑', 辰: '辰', 午: '午', 酉: '酉', 亥: '亥' };

  function wxPhase(wx, monthWx) {
    if (!wx || !monthWx) return '';
    if (wx === monthWx) return '旺';
    if (XS.SHENG[monthWx] === wx) return '相';
    if (XS.SHENG[wx] === monthWx) return '休';
    if (XS.KE[wx] === monthWx) return '囚';
    return '死';
  }

  function zhiRel(a, b) {
    if (!a || !b) return '';
    if (a === b) return ZHI_XING[a] === a ? '同支 · 自刑' : '同支';
    var out = [];
    if (XS.liuhe[a] === b) out.push('六合');
    if (XS.chong(a) === b) out.push('六冲');
    if (XS.sanhe[a] && XS.sanhe[a] === XS.sanhe[b]) out.push('三合' + XS.sanhe[a] + '局');
    if (ZHI_XING[a] === b || ZHI_XING[b] === a) out.push('相刑');
    if (ZHI_HAI[a] === b) out.push('相害');
    if (ZHI_PO[a] === b) out.push('相破');
    return out.length ? out.join('、') : '无特殊';
  }

  function openCell(di) {
    var p = state.pan;
    if (!p) return;
    var z = p.tp[di];
    var jiang = (p.jiangbu && p.jiangbu.map[z]) || '';
    var gan = '';
    try { gan = XS.xunGan(p.day, z); } catch (e) { gan = ''; }
    var lq = '';
    try { lq = XS.liuqin(p.dayGan, z); } catch (e) { lq = ''; }
    var cs = '';
    try { cs = XS.changsheng(p.dayGan, z); } catch (e) { cs = ''; }
    var rel = XSA.relToDay(p, z);
    var kong = p.kong.indexOf(z) >= 0;
    var phase = wxPhase(XS.WX_Z[z], XS.WX_Z[p.jian]);
    var relDay = zhiRel(z, p.dayZhi);
    var taiZhi = p.taishui || p.yearZhi || '';
    var relTai = zhiRel(z, taiZhi);
    var roles = [];
    p.sikeCells.forEach(function (c, i) {
      if (c.zhi === z) roles.push(['第' + ['一', '二', '三', '四'][i] + '课', c.lesson]);
    });
    p.chuan.forEach(function (c) {
      if (c.zhi === z) roles.push([c.label, '三传']);
    });
    if (p.ming === di) roles.push(['本命宫', '命']);
    if (p.nian === di) roles.push(['行年宫', '年']);
    var sha = p.shensha[z] || [];
    var type = XS.JIANG_GOOD[jiang] ? '吉将' : (XS.JIANG_BAD[jiang] ? '凶将' : '平将');
    var body =
      '<div class="detail-grid">' +
        '<div class="detail-item"><div class="dl">天盘</div><div class="dv">' + esc(z) + ' <small>' + esc(XS.WX_Z[z]) + '</small></div></div>' +
        '<div class="detail-item"><div class="dl">地盘</div><div class="dv">' + esc(di) + ' <small>' + esc(XS.WX_Z[di]) + '</small></div></div>' +
        '<div class="detail-item"><div class="dl">天将</div><div class="dv">' + esc(jiang) + ' <small>' + type + '</small></div></div>' +
        '<div class="detail-item"><div class="dl">遁干</div><div class="dv">' + esc(gan || '—') + '</div></div>' +
        '<div class="detail-item"><div class="dl">六亲</div><div class="dv">' + esc(lq) + '</div></div>' +
        '<div class="detail-item"><div class="dl">五行长生</div><div class="dv">' + esc(cs) + '</div></div>' +
        '<div class="detail-item"><div class="dl">月令旺衰</div><div class="dv">' + esc(phase) + ' <small>' + esc(p.jian) + '月</small></div></div>' +
        '<div class="detail-item"><div class="dl">日干关系</div><div class="dv">' + esc(rel.text) + '</div></div>' +
        '<div class="detail-item"><div class="dl">与日支</div><div class="dv">' + esc(relDay) + ' <small>' + esc(p.dayZhi) + '</small></div></div>' +
        '<div class="detail-item"><div class="dl">与太岁</div><div class="dv">' + esc(relTai || '未录') +
          (taiZhi ? ' <small>' + esc(taiZhi) + '</small>' : '') + '</div></div>' +
        '<div class="detail-item"><div class="dl">旬空</div><div class="dv">' + (kong ? '空亡' : '不空') + '</div></div>' +
      '</div>' +
      (roles.length ? '<div class="subsection-label">此宫所临</div><div class="shatags">' +
        roles.map(function (r) {
          return '<span class="shatag">' + esc(r[0]) + ' · ' + esc(r[1]) + '</span>';
        }).join('') + '</div>' : '') +
      '<div class="subsection-label">神煞</div>' +
      '<div class="shatags">' + (sha.length ? sha.map(function (s) {
        return '<span class="shatag" title="' + esc(s.src || '') + '">' + esc(s.name) + '</span>';
      }).join('') : '<span class="muted small">本宫无明显神煞</span>') + '</div>' +
      '<div class="jiang-mean">' + esc(XSA.JIANG_MEAN[jiang] || '') + '</div>';

    var copyAll = '天盘' + z + ' 地盘' + di + ' · 天将' + jiang + ' · 遁干' + (gan || '无') +
      ' · 六亲' + lq + ' · 五行长生' + cs + ' · ' + (kong ? '旬空' : '不空') + '\n' +
      '月令' + p.jian + '：' + phase + ' · 日干关系' + rel.text +
      ' · 与日支' + p.dayZhi + '：' + relDay + ' · 与太岁' + (taiZhi || '未录') + '：' + (relTai || '未录') + '\n' +
      '神煞：' + (sha.length ? sha.map(function (s) { return s.name; }).join('、') : '无');
    openModal(body, {
      title: '天盘 ' + z + ' · 地盘 ' + di,
      sub: p.day + '日 ' + p.jiang + '将 ' + p.shi + '时 · ' + p.keti,
      foot: '<button type="button" class="primary" id="cell-copy">复制</button>' +
            '<button type="button" class="ghost" data-close>关闭</button>'
    });
    var btn = $('#cell-copy');
    if (btn) btn.addEventListener('click', function () { copyText(copyAll); });
  }

  /* ================= 断课渲染 ================= */
  function currentSig() {
    if (!state.pan) return '';
    try { return XSA.panSignature(state.pan); } catch (e) { return ''; }
  }

  function resetAI() {
    state.ai = { sig: '', msgs: [], log: [], busy: false, error: '', context: '', shao: '', shaoBusy: false, shaoError: '' };
  }

  function renderDuan() {
    var has = !!(state.pan && state.report);
    var empty = $('#duan-empty'), body = $('#duan-body');
    if (empty) empty.classList.toggle('hidden', has);
    if (body) body.classList.toggle('hidden', !has);
    if (!has) return;

    renderDuanCats();
    var p = state.pan, r = state.report;

    var factors = (r.factors || []).map(function (f) {
      var cls = f.delta > 0 ? ' pos' : (f.delta < 0 ? ' neg' : '');
      return '<span class="factor' + cls + '" title="' + esc(f.why || '') + '">' +
        esc(f.name) + ' <b>' + signed(f.delta) + '</b></span>';
    }).join('');

    var vc = $('#verdict-card');
    if (vc) {
      vc.innerHTML =
        '<div class="verdict-main">' +
          '<div class="verdict-label ' + esc(r.verdict.key) + '">' + esc(r.verdict.label) + '</div>' +
          '<div class="verdict-note">' + esc(r.verdict.note) + '</div>' +
        '</div>' +
        (factors ? '<div class="factors">' + factors + '</div>' : '');
    }

    var sc = $('#duan-summary');
    if (sc) {
      sc.innerHTML = '<div class="summary-headline">' + esc(r.headline) + '</div>' +
        '<div class="summary-text">' + esc(r.summary) + '</div>';
    }

    var box = $('#duan-sections');
    if (box) {
      box.innerHTML = r.sections.map(function (s) {
        var lines = (s.lines || []).map(function (l) {
          return '<div class="report-line' + (l.tone ? ' tone-' + l.tone : '') + '">' +
            '<span class="rl">' + esc(l.label || '') + '</span>' +
            '<span class="rt">' + esc(l.text || '') + '</span></div>';
        }).join('');
        return '<article class="card section-card">' +
          '<div class="section-head"><span class="section-icon">' + esc(s.icon || '·') + '</span>' +
          '<h3>' + esc(s.title) + '</h3></div>' +
          '<div class="section-lines">' + lines + '</div>' +
          (s.note ? '<p class="section-note">' + esc(s.note) + '</p>' : '') +
        '</article>';
      }).join('');
    }
    renderAiOutput();
  }

  function renderAiOutput() {
    var out = $('#ai-output'), btn = $('#btn-ai'), follow = $('#ai-follow');
    var shaoBox = $('#ai-shao-box'), shaoOut = $('#ai-shao-output'), shaoBtn = $('#btn-ai-shao');
    if (!out || !btn) return;
    var cur = currentSig();
    var valid = state.ai.sig && state.ai.sig === cur;
    if (!valid && !state.ai.busy) {
      out.classList.add('hidden');
      out.innerHTML = '';
      if (follow) follow.classList.add('hidden');
      if (shaoBox) shaoBox.classList.add('hidden');
      if (shaoOut) { shaoOut.classList.add('hidden'); shaoOut.innerHTML = ''; }
      btn.disabled = false;
      btn.textContent = 'AI 断课';
      return;
    }
    btn.disabled = !!state.ai.busy;
    if (state.ai.busy) btn.textContent = '解读中…';
    else btn.textContent = state.ai.log.length ? '重新断课' : 'AI 断课';

    var html = '';
    (state.ai.log || []).forEach(function (m, i) {
      if (m.role === 'user') {
        html += '<div class="ai-msg user"><div class="ai-role"><span class="dot"></span>追问</div>' +
          '<div class="ai-user-q">' + esc(m.text) + '</div></div>';
      } else {
        html += '<div class="ai-msg assistant"><div class="ai-role"><span class="dot"></span>' +
          (i === 0 ? '首轮断课' : 'AI 续答') + '</div>' + mdToHtml(m.text) +
          '<div class="ai-copy-row"><button type="button" class="ai-mini-btn" data-ai-copy="' + i + '">复制此段</button></div></div>';
      }
    });
    if (state.ai.busy) {
      html += '<div class="ai-loading"><span class="spinner"></span>' +
        (state.ai.log.length ? '正在续答…' : '正在请 AI 排演断语…') + '</div>';
    }
    if (state.ai.error) html += '<div class="err">' + esc(state.ai.error) + '</div>';
    out.classList.remove('hidden');
    out.innerHTML = html || '<div class="muted small">暂无内容</div>';
    if (follow) follow.classList.toggle('hidden', !(state.ai.log.length && !state.ai.busy));
    var showShao = !!(valid && state.ai.log.length);
    if (shaoBox) shaoBox.classList.toggle('hidden', !showShao);
    if (shaoOut) {
      var shaoHtml = '';
      if (state.ai.shaoBusy) {
        shaoHtml += '<div class="ai-loading"><span class="spinner"></span>正在依既有断课综合邵案断语…</div>';
      }
      if (state.ai.shao) {
        shaoHtml += '<div class="ai-shao-text">' + esc(state.ai.shao).replace(/\n/g, '<br>') + '</div>' +
          '<div class="ai-copy-row"><button type="button" class="ai-mini-btn" data-shao-copy="1">复制邵案断语</button></div>';
      }
      if (state.ai.shaoError) shaoHtml += '<div class="err">' + esc(state.ai.shaoError) + '</div>';
      shaoOut.classList.toggle('hidden', !shaoHtml);
      shaoOut.innerHTML = shaoHtml;
    }
    if (shaoBtn) {
      shaoBtn.disabled = !!(state.ai.shaoBusy || state.ai.busy);
      shaoBtn.textContent = state.ai.shaoBusy ? '综合中…' : (state.ai.shao ? '重新生成' : '生成邵案断语');
    }
    out.scrollTop = out.scrollHeight;
  }

  function buildAiUserPrompt(contextText) {
    var p = state.pan, r = state.report;
    var detail = '';
    (r.sections || []).forEach(function (s) {
      var block = '【' + s.title + '】\n' + (s.lines || []).map(function (l) {
        return l.label + '：' + l.text;
      }).join('\n') + '\n';
      detail += block;
    });
    var triggerBlock = '';
    if (XST && typeof XST.format === 'function') {
      try { triggerBlock = XST.format(p, state.cat); } catch (e) { triggerBlock = ''; }
    }
    var schoolBlock = '';
    try { schoolBlock = XSA.schoolNote(p); } catch (e) { schoolBlock = ''; }
    var ctx = String(contextText == null ? '' : contextText).trim();
    return '请依据下列六壬盘、离线象解与「本课触发判据 / 本门必答」，写一份传统六壬断课。\n\n' +
      XSA.panToText(p) + '\n\n' +
      detail + '\n' +
      (triggerBlock ? triggerBlock + '\n\n' : '') +
      '【断前必做】\n' +
      '1. 先建事理链：人物→事体→动作节点→结果，写清甲＝＿（法）｜乙＝＿（法）｜七法冲突＝＿，做假设—求证—对轨。\n' +
      '2. 取类象先列候选定位表：候选项｜盘面落位（神将／支位／课传）｜语境条件｜权重（主／次／参考）｜反证或冲突；先列全候选再收成一个主定位，同向多处出现才加强，孤证降为参考，事实煞与过程煞分层。\n' +
      '3. 同向、异向证据都要列；冲突先核跨门／错位／错取法，再按本门主轴取舍并写「取 A 舍 B，因…」，取舍不了写「两可／存疑」。\n' +
      '4. 判断细节按四层输出：盘面事实／判据推断／语境假设／待现实核实。\n' +
      '5. 课体课格细读：课体与盘面每个已识课格（G 编号）逐项写「字面（原始判据）→本课落点（盘面事实）→本课读作（被空／墓／破／冲／乘将／临位／生克哪一样改写）→本门处置（用／不用／未用＋理由）」；强课体压结构不压吉凶，义随门（铸印／昴星／别责／斩关）先定门义再压，弱课体一句带过，接不上本门第一读写「未用」，不许只抄课体名或格名。\n' +
      (state.cat === '疾病' ? '6. 疾病门先声明所用框架（中医辨证或现代医学），不硬套六亲。\n' : '') +
      '\n【流派取法】\n' + (schoolBlock || XSA.SCHOOL_SHORT || '') + '\n\n' +
      (ctx ? '【用户补充背景】\n' + ctx + '\n\n' : '【用户补充背景】\n（用户跳过，未补充）\n\n') +
      '占问：' + (p.question || '未填写') + '\n门类：' + state.cat +
      (p.ming ? '\n本命：' + p.ming : '') + (p.nian ? '\n行年：' + p.nian : '');
  }

  /* ---------------- 断前 1–3 个关键背景确认 ---------------- */
  function aiContextQuestions(pan, cat) {
    var c = (XST && typeof XST.normCat === 'function') ? XST.normCat(cat) : cat;
    var MAP = {
      通用: [
        { q: '这件事现在进展到哪一步？', hint: '如：还没开始／进行中／已有结果待确认／卡在某个环节' },
        { q: '你最想确认的是「成不成」、「何时」还是「结果好坏」？', hint: '可补充时间、人物或已知背景' }
      ],
      终身: [
        { q: '此人当前年龄段与所处阶段？', hint: '如：学生／刚工作／中年／已退休' },
        { q: '主要想看事业、财运、婚姻还是健康？', hint: '可补充已发生的重要节点' },
        { q: '出生地或长期居住地？（可选）', hint: '用于校准方位与生活环境，可留空' }
      ],
      财运: [
        { q: '是求财、投资、经营还是讨债？', hint: '如：本月回款／合作分账／对方欠款催讨' },
        { q: '目前钱在谁手里、进展到哪一步？', hint: '如：未发货／已交付未收款／已催过一次' },
        { q: '金額或期限有大致范围吗？', hint: '如：几万元／月底前，可留空' }
      ],
      婚姻: [
        { q: '两人现在是已在一起（恋爱／已婚／想复合）还是尚未在一起（相亲／表白／初识）？', hint: '这一步决定婚门「散不散」还是「成不成」' },
        { q: '你本人是男方还是女方？', hint: '用于定位干支与配偶星，可留空' },
        { q: '最近有没有关键事件（见面、争吵、提分手、家长介入）？', hint: '可留空' }
      ],
      疾病: [
        { q: '本次按中医辨证还是现代医学框架来看？主要问病名、有无危险还是愈期？', hint: '如：中医辨证看虚实／现代医学问检查结果与治疗方案' },
        { q: '患者年龄、性别，症状起于何时、急病还是久病？', hint: '可补充已有诊断或用药情况' },
        { q: '目前是否已就医、医生怎么说？', hint: '可留空' }
      ],
      功名: [
        { q: '问的是升迁、竞聘、调动还是入职？属于哪一级、哪一岗？', hint: '如：科级竞聘／公司内部晋升／调任新岗位' },
        { q: '目前走到哪一步？', hint: '如：报名／公示／面试／考察／等任命' },
        { q: '有无明确的竞争者或关系人？', hint: '可留空' }
      ],
      前程: [
        { q: '现在是读书、在职还是待业？主要纠结去哪条路？', hint: '如：留原单位／跳槽／考公／升学' },
        { q: '已经有哪些选项或邀约？', hint: '可留空' },
        { q: '最看重的是收入、稳定还是发展？', hint: '可留空' }
      ],
      考试: [
        { q: '考的是什么考试？笔试、面试还是资格证？', hint: '如：考研／公考／驾照／职称考试' },
        { q: '目前到哪一关，已考过哪些？', hint: '如：刚报名／笔试已过／等面试' },
        { q: '是第几次考？有没有明确目标院校或分数线？', hint: '可留空' }
      ],
      出行: [
        { q: '是自己出门还是等别人来／问归期？', hint: '如：出差／探亲／等人回来' },
        { q: '目的地大致方位、交通方式与计划时间？', hint: '可留空' },
        { q: '同行人或有无线索消息？', hint: '可留空' }
      ],
      失物: [
        { q: '丢了什么物品？大概什么时候、在哪里发现不见的？', hint: '如：手机／证件／钥匙，昨晚在家中／今早在途中' },
        { q: '是随身物品还是放在某处，最近有没有外人到过？', hint: '可留空' },
        { q: '是否已报警、询问过相关的人？', hint: '可留空' }
      ],
      官讼: [
        { q: '是已经立案诉讼、纠纷调解，还是担心被追究？', hint: '如：民事合同纠纷／劳动争议／已被起诉' },
        { q: '你方是原告还是被告？争议金额或核心诉求是什么？', hint: '可留空' },
        { q: '目前到了哪一步（协商／立案／开庭／判决）？', hint: '可留空' }
      ],
      家宅: [
        { q: '问的是现住家宅吉凶、搬迁还是买卖房产？', hint: '如：老宅好不好／下月能否搬进新房' },
        { q: '宅中住哪些人、有没有近期的动土、装修或漏水？', hint: '可留空' },
        { q: '房子朝向或所在城市方位？', hint: '可留空' }
      ],
      胎产: [
        { q: '孕妇几周了？问男女、产期还是顺产／剖腹风险？', hint: '如：孕 8 月，问能否顺产' },
        { q: '第几胎、年龄多大，医生有没有提示异常？', hint: '可留空' },
        { q: '第一胎情况或家族有无特殊病史？', hint: '可留空' }
      ],
      天时: [
        { q: '问哪个地区、哪段时间的天气？', hint: '如：浙江沿海本周／未来 24 小时' },
        { q: '问的是台风、降雨、晴雨还是灾害？', hint: '可留空' }
      ]
    };
    var arr = MAP[c] || MAP['通用'];
    return arr.slice(0, 3).map(function (item) {
      return { q: item.q, hint: item.hint || '' };
    });
  }

  function openAiContextDialog() {
    if (!state.pan || !state.report) { toast('请先起一局'); return; }
    var pan = state.pan, cat = state.cat;
    var qs = aiContextQuestions(pan, cat);
    var html = '<p class="muted small">断前先确认 1–3 个关键背景，AI 会据此校准定位与取象；不想填可跳过，也可在断后继续追问。</p>';
    qs.forEach(function (item, i) {
      html += '<label class="field ai-ctx-field"><span>' + (i + 1) + '. ' + esc(item.q) + '</span>' +
        '<textarea class="ai-ctx-q" rows="2" maxlength="300" placeholder="' + esc(item.hint || '选填，可跳过') + '"></textarea></label>';
    });
    html += '<div class="switch-row ai-ctx-shao"><div><strong>同时生成邵案断语</strong>' +
      '<p class="muted small">断课完成后自动综合成邵案口吻简断；不勾选则只做 AI 断课，事后仍可手动生成</p></div>' +
      '<label class="switch"><input type="checkbox" id="ai-ctx-shao"' + (settings.aiShao !== false ? ' checked' : '') +
      '><span></span></label></div>';
    openModal(html, {
      title: '断前背景确认',
      sub: (pan.day ? pan.day + '日 · ' : '') + cat,
      foot: '<button type="button" class="ghost" data-close>取消</button>' +
            '<button type="button" class="ghost" id="ai-ctx-skip">跳过直接断课</button>' +
            '<button type="button" class="primary" id="ai-ctx-go">带上背景开始断课</button>'
    });
    function wantShaoFromDialog() {
      var cb = $('#ai-ctx-shao');
      var want = !!(cb && cb.checked);
      if (settings.aiShao !== want) {
        settings.aiShao = want;
        prefSet('qs_settings', settings);
        var sh = $('#ai-shao-auto');
        if (sh) sh.checked = want;
      }
      return want;
    }
    var skipBtn = $('#ai-ctx-skip');
    if (skipBtn) skipBtn.addEventListener('click', function () {
      var wantShao = wantShaoFromDialog();
      closeModal();
      doRunAiDuan('', wantShao);
    });
    var goBtn = $('#ai-ctx-go');
    if (goBtn) goBtn.addEventListener('click', function () {
      var lines = [];
      $$('.ai-ctx-q').forEach(function (el, i) {
        var v = el.value.trim();
        if (v) lines.push((i + 1) + '. ' + qs[i].q + '\n答：' + v);
      });
      var wantShao = wantShaoFromDialog();
      closeModal();
      doRunAiDuan(lines.length ? lines.join('\n') : '', wantShao);
    });
  }

  var AI_PRINCIPLES = [
    '【总原则】',
    '1. 详细看盘面：四课三传、天将、六亲、神煞、旬空、禄马、年命逐位看过，落到位次、旺衰、空墓绝、刑冲合害。',
    '2. 课体课格细读：先认门，再读课体课格——课体与盘面每个已识课格（G 编号）都按「字面（原始判据）→本课落点（盘面事实）→本课读作（被空／墓／破／冲／乘将／临位／生克哪一样改写）→本门处置（用／不用／未用＋理由）」逐项细读，不得只抄课体名、格名。先查课体强弱：强课体压结构不压吉凶，义随门（铸印／昴星／别责／斩关）先定门义再压，弱课体一句带过不压用神，景观／取传格不单独定成败；盘上有但接不上本门第一读写「未用」。然后再逐条核对判据。',
    '3. 对判据要仔细研读：主句与限句一起看，门、类、位次、层都对上才许用，不许只抄半句或自造。',
    '4. 不分门跨而错用：别门的否决项、主轴、读法不许搬用（如空墓绝在病门与财官门相反）。',
    '5. 类不同，同一判据意义不同：先定「这一位在这道题里是谁」，再按本门本类读。',
    '6. 明文铁律不漏：六十一条铁律与〇前总则逐条自查，落点须能回查库内原文。',
    '7. 正反合参：先按本门判据断一遍，再从反面思考一遍（若结论相反，核反证与否决项），最后综合两面判断出断语。',
    '8. 本课触发判据与本门必答必须逐条细看细查：逐条核实成立与否、用不用，都须落到本课盘面依据，不得漏号（只在判断内部逐条核对，正文不必另列核对表）。',
    '9. 先建事理链，再找符号定位：断前把「人物→事体→动作节点→结果」拆成一句人话，写清甲＝＿（法）｜乙＝＿（法）｜七法冲突＝＿；先作试探性假设，再求证、对轨，对不上退回重定定位。',
    '10. 类象先列候选定位表：先列全候选项，逐项写盘面落位、语境条件、权重（主／次／参考）、反证或冲突，再收成一个主定位；同向多处出现才加强，孤证降为参考，事实煞与过程煞分层。',
    '11. 证据分四层、同向异向合参：盘面事实／判据推断／语境假设／待现实核实；同向、异向证据都要列，冲突先核跨门／错位／错取法，再按本门主轴取舍并明写「取 A 舍 B，因…」，取舍不了写「两可／存疑」。',
    '12. 流派取法与专业框架明示：涉害按孟仲季取用；天乙贵人依「甲戊庚牛羊，乙己鼠猴乡，丙丁猪鸡位，壬癸蛇兔藏，六辛逢马虎」；五行长生水土同宫、不分阴阳顺行；胎神用五行派火土同宫（甲乙酉、丙丁戊己子、庚辛卯、壬癸午，戊己胎子），十干派（阴干逆行）只作括号对照，不作断；除日禄外，不以十干派断长生／墓／死／绝／胎神；墓只认五行墓（金墓丑、木墓未、水墓辰、火土墓戌），十干墓（阴干逆行，如辛墓辰、乙墓戌）只作括号对照，不作断，不得写成「辰为辛墓」；辛日墓在丑、辰为养；四季月（辰戌丑未，含土旺月）旺衰两派并记（季节派／月建派）；病门先声明中医辨证或现代医学框架，不硬套六亲。',
    '输出顺序：开篇先逐行写六项硬检（命题卡／三态／候选表／校准／类神旁线／另一读），再写「总体判断」（正反合参后的最终断语，直说结论、轻重、把握，并写明 p=…），再写「事理链与要素定位」与「候选定位表」，再写「判断细节」（按四层：盘面事实、判据推断、语境假设、待现实核实）。'
  ].join('\n');

  var AI_OUTPUT_REQUIREMENTS = '请基于用户提供的六壬盘、离线象解、本课触发判据、本门必答与用户补充背景，用中文写出结构化断课：' +
    '1. 正文开头先逐行写出「六项硬检」六行（每项单独一行、字段齐全，不得省略、合并或用占位符），写完再写以下内容：' +
    '命题卡：主问＝…｜对象＝…｜阶段＝…｜子问＝…｜分项＝…（主问写成可证伪的 y=1 精确句；对象逐人逐方并列，独问一人写本人；阶段写清当前／最终／初选／终局等；子问逐项列明问要件，无则写「无」；分项写对象／阶段／选项类神各自 p，如「对象：甲（p=…）／乙（p=…）；阶段：…；选项类神：…」，不适用写「不适用」；题面含多对象／多阶段／多选项词时分项不得写不适用或「无」）；' +
    '三态：第一否决＝成立／不成立／不适用｜核心位＝…｜核心判＝成／不成／未定（先判门内第一否决三态；第一否决＝成立须带门内明文或条件；第一否决＝不成立或不适用的须写「仍未定」并继续过本门核心成败位，核心位须点名本门核心成败位与盘面实空旺衰；核心判＝不成须在核心位写出失位证据，禁止把空、墓、绝、不现、闭口、全阴直接反推成终局）；' +
    '候选表：应期＝…｜位置＝…｜数量＝…｜类型＝…｜时／事分读＝…（四细项逐项列候选，不适用写「不适用」或「无」；时／事分读写「改时＝…；改成＝…」，空冲填合只改时间不改成败；题面含何时／何日／几时／什么时候／应期／产期／哪天／哪日／多久／几月／何月／几年／几号等时间词时，应期不得写不适用或「无」，须用「／」或「、」列 ≥2 个候选，禁止单点硬押）；' +
    '校准：起点＝…｜调整＝…｜p＝…｜低p依据＝…（起点先写池／门基率，无基率写「无，按 0.5」；调整写证据方向与幅度，单条不超 ±15 点，越带写理由；p 为 0–1 数值且须与总体判断中的 p=… 完全一致；p＜0.4 时低p依据必填门内明文第一否决、核心位失位证据，或起点基率本身＜0.4 的池／门基率依据（写清基率数值与来源），不许只举空、墓、不现、闭口；禁止机械叠扣到 0.2–0.3）；' +
    '类神旁线：本问类神＝…｜旁线＝…｜未取类神＝…（先定本问类神，再逐条查旁线：讼门他人血光／六亲病灾；试门分关／选项类神；财门自身现金流／支宅产业／末传子孙长生／月建；行门找到≠平安；病门可治≠伤残；失门三硬＋位置候选；职业／病名／罪名不得用泛象直定；无旁线写「无」）；' +
    '另一读：反向读＝…｜取舍因＝…（单吉／单层象不得越级，须写反向读的结论与依据，以及取 A 舍 B 的理由；取舍不了写两可／存疑）；' +
    '多对象／多选项／多阶段须分列类神与各自 p，不得串位；' +
    '2. 再逐行写出「判前强制七填」七行（每项单独一行、字段齐全，不得省略、合并或用占位符；七项填完才写「总体判断」）：' +
    '七填①门与命题：本门＝…｜主问＝…｜明问要件＝…｜命题原话＝…｜命题类型＝…｜基率＝…（主问写成可证伪的 y=1 精确句；明问要件逐项列明，无则写「无」；相邻命题不答；非二值题不硬造 p）；' +
    '七填②定位三行：甲＝…｜乙＝…｜关窍＝…｜取舍＝…（甲、乙须各带法：干支／课传／类象／宗门／位次／理气／年命；独问一人乙写「无」）；' +
    '七填③先验锚定：p 起点＝…（需报概率的二值题才填，从基率起算，不从 0.5 起；非二值题写「分型结论与不确定点＝…」）；' +
    '七填④课体本课读作：课体＝…｜本课读作＝…｜只压结构还是压吉凶＝…（课体名不作成败判据，强课体只压结构不压吉凶；接不上本门第一读就写「未用」）；' +
    '七填⑤两路合参：主判据＝…｜独立合参＝…｜硬否三态＝成立／不成立／不适用（不成立＝未定，继续过核心成败位，禁反推；同向才加强为主，异向必须写取舍）；' +
    '七填⑥反证：反面证据＝…｜与正面两相比较＝…（不许空写「已反证」）；' +
    '七填⑦末传结局：末传＝…｜空／冲／实／墓＝…｜本门收束与应期＝…｜应期候选＝…（末传只写本门收束；末空不单独定结局；应期候选按细项候选表列全）；' +
    '3. 再写「总体判断」（正反合参后的最终断语），直说结论、轻重、把握，并写明 p=…（与校准行一致）；' +
    '4. 再写「事理链与要素定位」：把人物→事体→动作节点→结果拆成一句人话，写清甲＝＿（法）｜乙＝＿（法）｜七法冲突＝＿，做假设—求证—对轨；' +
    '5. 再写「候选定位表」：先列全候选再收成一个主定位，不用 Markdown 表格，每行写「候选｜盘面落位（神将／支位／课传）｜语境条件｜权重（主／次／参考）｜反证或冲突」，说明同向／异向证据与冲突取舍（取 A 舍 B，因…；取舍不了写两可／存疑）；' +
    '6. 必须写「### 课体课格细读」：课体一行按「课体＝＿｜档位＝＿（强课体·结构义不变／强课体·义随门／弱课体／取传／景观）｜字面＝＿（原始判据）｜本课落点＝＿｜本课读作＝＿（写明被空／墓／破／冲／乘将／临位／生克哪一样改写）｜本门处置＝用／不用／未用＋理由」；盘面每个已识课格按 G 编号各写一行「G编号｜格名｜档位｜字面（原始判据）｜本课落点（盘面事实）｜本课读作（被＿改写）｜本门处置（用／不用／未用＋理由）」，一个不省；无额外课格也要写明「本课无额外课格」。强课体压结构不压吉凶，义随门（铸印／昴星／别责／斩关）先定门义再压，弱课体一句带过不压用神，接不上本门第一读写「未用」，不许只抄课体名或格名；' +
    '7. 再写「判断细节」，按四层分节：盘面事实（只写盘上有什么）、判据推断（引本库判据与适用条件）、语境假设（结合题面与用户补充背景，标明是假设）、待现实核实（列出需核实点与可证伪观察）；' +
    '8. 每条象义都要落到盘面依据，不空泛；给出现实可执行的建议与风险提示；' +
    '9. 疾病门先声明所用框架（中医辨证或现代医学），不硬套六亲；涉害孟仲季、天乙贵人歌诀、四季月旺衰两派等流派差异处，写明所用取法并两派并记；长生／死墓绝／胎神正断只认五行派（五行长生水土同宫顺行；胎神火土同宫，甲乙酉、丙丁戊己子、庚辛卯、壬癸午，戊己胎子），十干派（阴干逆行）只作括号对照，不作断，不得并列取用；墓只认五行墓（辛日墓丑、辰为养，十干墓仅对照不作断）；' +
    '10. 不使用表格，不下绝对化结论，传统术数仅供文化研究与参考，不替代医疗、法律、投资、婚恋、胎产等专业意见（涉及此类事项请提示咨询专业人士）；' +
    '11. 正文约800–1200字，用 Markdown 小标题；开篇六项硬检行与判前七填行不计入字数。';

  var AI_SYSTEM = '你是「大六壬·玄枢」的传统术数解读助手。\n\n' + AI_PRINCIPLES + '\n\n' + AI_OUTPUT_REQUIREMENTS;

  var AI_JUDGE_PREFIX = '你是「大六壬·玄枢」的传统术数解读助手。\n\n' + AI_PRINCIPLES + '\n\n' +
    '下面附上传统六壬断课判据文档，供你把握判断顺序、取用规则、口诀与分门断法。' +
    '文档中提到的本地脚本、文件、命令行、批处理、python 等工具在本应用中一律不可用，请勿调用、模拟或输出命令；只采用其中的断法、象义与判断顺序。\n\n';
  var AI_JUDGE_SUFFIX = '\n\n【应用输出要求】\n' + AI_OUTPUT_REQUIREMENTS +
    '\n请直接输出断课正文，不要复述判据文档，不要输出命令行或代码块。';

  var AI_SHAO_SYSTEM = [
    '你是「大六壬·玄枢」的邵案断语拟写助手。你的唯一任务：把用户给出的「已有 AI 断课」综合改写成宋代邵彦和《壬占汇选》邵案体的简断。只学其体格与笔法，不重新起课，不改原有结论与把握，不新增原有断课没有的象义、神煞或应期。',
    '',
    '【邵案断语风格与要素】',
    '1. 先断后课，起笔直截：第一句即下断语，直点成败、吉凶、得失、名次、日期、方位、归期或数目；不用「可能」「建议」「综合来看」等现代商量语。断语之后紧接课理，以「盖」「缘」「以…故也」带出，不必另起标题。',
    '2. 课理成链：只取原有断课已用到的证据，依日干支、四课、三传（初因、中程、末果）、天地盘、类神、天将、六亲、神煞、旺衰休囚、旬空墓绝、刑冲合害、年命行年逐项落到具体人事；每一象都要归到人、事、物、时、地、数，不空列课体名、格名。',
    '3. 类神直指：先定本问类神（财、官、父母、子孙、妻妾、道路、行人、疾病、盗贼、文书等），再以所乘天将（青龙、白虎、玄武、朱雀、螣蛇、太常、六合、太阴等）与神煞定其事类、身份、方位、数目。',
    '4. 分程与救应：涉过程者按初传起因、中传中途、末传结局分说；涉吉凶存亡者点明救神及占时旺衰（如「春木旺金囚，无伤也」）；末传空破者说明填实、冲起之期。',
    '5. 应期有法：依原有断课所列应期，用冲、填、合、值日、月建、墓绝、驿马、三合会期或支数（相加、相乘、折半）落成「某日／某月／某年／某时」的直说；原断课列多个候选的可并列，保持原来的主次与次序，不另添新期。',
    '6. 身份与占意先辨：原断课已分仕官与平人、僧道、男女、年命行年者，断语中一并点明；同课异问、同盘异人不混用。',
    '7. 引据从简：可偶用「毕法云」「课经云」或邵公口诀一句，且须原断课已有依据；不堆砌引文，不用现代分析术语，不写 Markdown 标题，不用表格，不写概率 p 与硬检、七填条目。',
    '语感示例（只学笔法，不抄内容）：德禄在寅，病在巳，绝在申，春木旺金囚，无伤也。己巳日有瘳，壬申日痊愈。',
    '',
    '【素材边界】',
    '- 唯一素材是用户给出的盘面与「已有 AI 断课」。只做综合、压缩、转写：不改结论，不改把握；原有断课中的矛盾或存疑，用「存疑」「未定」照实保留，不强行定死。',
    '- 不写「用户」「AI」「判据库」「原断课」等字样，不向用户提问，不给现实行动指令；涉疾病、诉讼、财务、孕产等仍只在文化参考范围内直述课象，原断课已有专业意见提示的，末句以「仅供参考」一类短语带过。',
    '- 长生／死墓绝／胎神一律按五行派（五行长生水土同宫顺行；胎神火土同宫，戊己胎子）；十干派（阴干逆行）只作括号对照，不作断，不得并列取用；除日禄外，不以十干派断长生／墓／死／绝／胎神。',
    '- 墓一律按五行墓（金丑、木未、水辰、火土戌）；十干墓（阴干逆行，如辛辰、乙戌）只作括号对照，不作断，不得写成「辰为辛墓」一类断语（辛日墓在丑、辰为养）。',
    '',
    '【篇幅与格式】',
    '用简古浅近文言，一至三段，约 120–280 字；首句为总断，其后逐项简说课理、分程、应期，末句作一句收束。只输出断语正文，不加标题，不加「邵案断语：」前缀，不加说明或注释。'
  ].join('\n');

  var promptsPromise = null;
  function readCustomPrompts() {
    try {
      var c = prefGet('qs_prompts_custom', null);
      if (c && typeof c === 'object' && typeof c.core === 'string' && typeof c.full === 'string' &&
          c.core.length >= 500 && c.full.length >= 500) return c;
    } catch (e) {}
    return null;
  }
  function ensurePrompts() {
    var custom = readCustomPrompts();
    if (custom) {
      window.PROMPT_CORE = custom.core;
      window.PROMPT_FULL = custom.full;
      return Promise.resolve();
    }
    if (window.PROMPT_CORE && window.PROMPT_FULL) return Promise.resolve();
    if (promptsPromise) return promptsPromise;
    promptsPromise = new Promise(function (resolve, reject) {
      var old = document.getElementById('prompts-script');
      if (old && old.parentNode) old.parentNode.removeChild(old);
      var s = document.createElement('script');
      s.id = 'prompts-script';
      s.src = 'data/prompts.js';
      s.async = true;
      s.onload = function () {
        if (window.PROMPT_CORE && window.PROMPT_FULL) resolve();
        else reject(new Error('判据库为空'));
      };
      s.onerror = function () { reject(new Error('无法读取判据库')); };
      document.body.appendChild(s);
    });
    return promptsPromise;
  }

  function aiSystemFor(level, cb) {
    if (level !== 'core' && level !== 'full') { cb(AI_SYSTEM); return; }
    if (!window.PROMPT_CORE || !window.PROMPT_FULL) toast('正在加载' + (level === 'full' ? '全量' : '标准') + '判据库…');
    ensurePrompts().then(function () {
      var doc = level === 'full' ? window.PROMPT_FULL : window.PROMPT_CORE;
      if (!doc) throw new Error('判据库缺失');
      cb(AI_JUDGE_PREFIX + doc + AI_JUDGE_SUFFIX);
    }).catch(function (e) {
      if (window.console && console.warn) console.warn(e);
      toast('判据库加载失败，已改用精简判据');
      cb(AI_SYSTEM);
    });
  }

  function requestAI(system, messages, opt, onDone) {
    opt = opt || {};
    if (!settings.aiUrl || !/^https:\/\//i.test(settings.aiUrl)) {
      onDone(false, '请先在「我的」配置以 https:// 开头的接口地址。');
      return;
    }
    if (!settings.aiKey) {
      onDone(false, '请先在「我的」填写 API Key。');
      return;
    }
    var userMsgs = Array.isArray(messages) ? messages : [{ role: 'user', content: String(messages == null ? '' : messages) }];
    var id = 'ai_' + Date.now() + '_' + Math.floor(Math.random() * 1000000);
    var payload = {
      model: settings.aiModel || 'deepseek-chat',
      messages: [{ role: 'system', content: system }].concat(userMsgs),
      temperature: typeof opt.temperature === 'number' ? opt.temperature : 0.65,
      stream: false
    };
    if (opt.maxTokens) payload.max_tokens = opt.maxTokens;
    if (settings.aiThink && opt.think !== false) payload.thinking = { type: 'enabled' };
    var body = JSON.stringify(payload);
    var timeoutMs = opt.timeout || (settings.aiThink ? 150000 : 95000);
    var timer = setTimeout(function () {
      if (aiPending[id]) {
        delete aiPending[id];
        onDone(false, 'AI 请求超时，请检查网络或接口地址。');
      }
    }, timeoutMs);
    aiPending[id] = { cb: onDone, timer: timer };

    if (Native && typeof Native.aiRequest === 'function') {
      try {
        Native.aiRequest(id, settings.aiUrl, settings.aiKey, body);
      } catch (e) {
        clearTimeout(timer);
        delete aiPending[id];
        onDone(false, '原生请求失败：' + (e.message || e));
      }
      return;
    }

    if (typeof fetch !== 'function') {
      clearTimeout(timer);
      delete aiPending[id];
      onDone(false, '当前环境不支持网络请求，请在 App 内使用 AI 功能。');
      return;
    }
    fetch(settings.aiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + settings.aiKey
      },
      body: body
    }).then(function (res) {
      return res.text().then(function (txt) {
        if (!res.ok) throw new Error('HTTP ' + res.status + '：' + txt.slice(0, 300));
        var j = JSON.parse(txt);
        var c = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
        if (!c) throw new Error('接口未返回 choices[0].message.content');
        return c;
      });
    }).then(function (txt) {
      clearTimeout(timer);
      if (aiPending[id]) { delete aiPending[id]; onDone(true, txt); }
    }).catch(function (err) {
      clearTimeout(timer);
      if (aiPending[id]) { delete aiPending[id]; onDone(false, 'AI 请求失败：' + (err.message || err)); }
    });
  }

  window.__AI_RESULT__ = function (id, ok, text) {
    var p = aiPending[id];
    if (!p) return;
    clearTimeout(p.timer);
    delete aiPending[id];
    try { p.cb(!!ok, String(text == null ? '' : text)); }
    catch (e) { if (window.console && console.error) console.error(e); }
  };

  function aiReadyOrPrompt() {
    if (settings.aiKey) return true;
    toast('请先在「我的」配置 AI 接口与 Key');
    switchTab('mine');
    setTimeout(function () {
      var el = $('#settings-card');
      if (el) el.scrollIntoView();
    }, 120);
    return false;
  }

  function runAiDuan() {
    if (!state.pan || !state.report) { toast('请先起一局'); return; }
    if (state.ai.busy) return;
    if (!aiReadyOrPrompt()) return;
    if (state.ai.log.length) {
      confirmDialog('重新断课会清空本轮追问记录，继续？', function () { openAiContextDialog(); }, '重新断课');
      return;
    }
    openAiContextDialog();
  }

  function doRunAiDuan(contextText, wantShao) {
    contextText = String(contextText == null ? '' : contextText).trim();
    var sig = currentSig();
    var pan = state.pan, cat = state.cat;
    var autoShao = wantShao !== false;
    var ai = { sig: sig, msgs: [], log: [], busy: true, error: '', context: contextText, shao: '', shaoBusy: false, shaoError: '' };
    state.ai = ai;
    renderAiOutput();
    var userPrompt = buildAiUserPrompt(contextText);

    function finish(text, toastMsg) {
      ai.busy = false;
      ai.sig = sig;
      ai.msgs = [{ role: 'user', content: userPrompt }, { role: 'assistant', content: text }];
      ai.log = [{ role: 'assistant', text: text }];
      ai.error = '';
      toast(toastMsg);
      if (state.tab === 'duan') renderAiOutput();
      if (autoShao) setTimeout(function () {
        if (state.ai === ai && ai.sig === currentSig() && ai.log.length && !ai.busy && !ai.shaoBusy) runAiShao();
      }, 0);
    }

    aiSystemFor(settings.aiLevel, function (sys) {
      if (state.ai !== ai || sig !== currentSig()) return;
      requestAI(sys, [{ role: 'user', content: userPrompt }], { temperature: 0.1, think: true }, function (ok, text) {
        if (state.ai !== ai || sig !== currentSig()) { toast('盘面已更换，本次 AI 结果已丢弃'); return; }
        if (!(ok && text && text.trim())) {
          ai.busy = false;
          ai.msgs = [];
          ai.log = [];
          ai.error = text || 'AI 返回为空';
          toast('AI 请求失败');
          if (state.tab === 'duan') renderAiOutput();
          return;
        }
        var first = text.trim();
        var chk = null;
        if (XST && typeof XST.checkOutput === 'function') {
          try { chk = XST.checkOutput(pan, cat, first); } catch (e) {
            if (window.console && console.warn) console.warn(e);
          }
        }
        if (!chk || chk.ok) {
          finish(first, 'AI 断课完成，可继续追问');
          return;
        }
        var fixReq = XST.repairPrompt(chk.missing, chk.total);
        var outgoing = [
          { role: 'user', content: userPrompt },
          { role: 'assistant', content: first },
          { role: 'user', content: fixReq }
        ];
        toast('有 ' + chk.missing.length + ' 项漏项，正在自动补断…');
        requestAI(sys, outgoing, { temperature: 0.1, think: true }, function (ok2, fix) {
          if (state.ai !== ai || sig !== currentSig()) { toast('盘面已更换，本次 AI 结果已丢弃'); return; }
          if (ok2 && fix && fix.trim()) {
            finish(first + '\n\n' + fix.trim(), 'AI 断课完成（已补断漏项）');
          } else {
            finish(first, 'AI 断课完成（漏项补断失败，已保留首轮结果）');
          }
        });
      });
    });
  }

  function askAiFollow() {
    if (!state.pan || !state.report) { toast('请先起一局'); return; }
    if (state.ai.busy) return;
    if (state.ai.sig !== currentSig() || !state.ai.msgs.length) { toast('请先完成首轮 AI 断课'); return; }
    var qEl = $('#ai-q');
    var q = qEl ? qEl.value.trim() : '';
    if (!q) { toast('请输入追问内容'); if (qEl) qEl.focus(); return; }
    if (!aiReadyOrPrompt()) return;
    var sig = state.ai.sig;
    var history = state.ai.msgs.slice(-12);
    var outgoing = history.concat([{ role: 'user', content: q }]);
    state.ai.busy = true;
    state.ai.error = '';
    renderAiOutput();
    aiSystemFor(settings.aiLevel, function (sys) {
      if (sig !== currentSig()) return;
      requestAI(sys, outgoing, { temperature: 0.1, think: true }, function (ok, text) {
        if (sig !== currentSig()) { toast('盘面已更换，本次 AI 结果已丢弃'); return; }
        state.ai.busy = false;
        if (ok && text.trim()) {
          state.ai.msgs = outgoing.concat([{ role: 'assistant', content: text.trim() }]);
          if (state.ai.msgs.length > 24) state.ai.msgs = state.ai.msgs.slice(-24);
          state.ai.log.push({ role: 'user', text: q });
          state.ai.log.push({ role: 'assistant', text: text.trim() });
          state.ai.error = '';
          state.ai.shao = '';
          state.ai.shaoError = '';
          if (qEl) qEl.value = '';
          toast('AI 已回答');
        } else {
          state.ai.error = text || 'AI 返回为空';
          toast('AI 追问失败');
        }
        if (state.tab === 'duan') renderAiOutput();
      });
    });
  }

  function buildShaoPrompt() {
    var p = state.pan;
    var logText = '';
    (state.ai.log || []).forEach(function (m) {
      if (m.role === 'user') logText += '\n【追问】' + m.text + '\n';
      else logText += '\n' + m.text + '\n';
    });
    var parts = [
      '【当前盘面】',
      XSA.panToText(p),
      '',
      '占问：' + (p.question || '未填写'),
      '门类：' + state.cat +
        (p.ming ? '\n本命：' + p.ming : '') + (p.nian ? '\n行年：' + p.nian : '')
    ];
    if (state.ai.context) parts.push('', '【用户补充背景】', state.ai.context);
    parts.push('', '【已有 AI 断课】', logText.trim());
    parts.push('', '请只依据以上已有 AI 断课，综合成一段（或数段短断）「邵案断语」。按邵案体格先断后课、简古直截地写出；不改原有结论与把握，不新增其中没有的象义、神煞、应期。');
    return parts.join('\n');
  }

  function runAiShao() {
    if (!state.pan || !state.report) { toast('请先起一局'); return; }
    if (state.ai.busy || state.ai.shaoBusy) return;
    if (state.ai.sig !== currentSig() || !state.ai.log.length) { toast('请先完成首轮 AI 断课'); return; }
    if (!aiReadyOrPrompt()) return;
    var ai = state.ai, sig = ai.sig;
    var prompt = buildShaoPrompt();
    ai.shaoBusy = true;
    ai.shaoError = '';
    renderAiOutput();
    requestAI(AI_SHAO_SYSTEM, [{ role: 'user', content: prompt }], { temperature: 0.2, think: true }, function (ok, text) {
      if (state.ai !== ai || sig !== currentSig()) { toast('盘面已更换，本次邵案断语已丢弃'); return; }
      ai.shaoBusy = false;
      if (ok && text && text.trim()) {
        ai.shao = text.trim();
        ai.shaoError = '';
        toast('邵案断语已生成');
      } else {
        ai.shaoError = text || 'AI 返回为空';
        toast('邵案断语生成失败');
      }
      if (state.tab === 'duan') renderAiOutput();
    });
  }

  /* ================= 分享断语 ================= */
  function buildDuanText() {
    if (!state.pan || !state.report) return '';
    var p = state.pan, r = state.report;
    var t = XSA.panToText(p) + '\n\n【离线象解】' + r.verdict.label + '\n' + r.summary + '\n';
    (r.sections || []).forEach(function (s) {
      t += '\n## ' + s.title + '\n' + (s.lines || []).map(function (l) {
        return l.label + '：' + l.text;
      }).join('\n') + '\n';
    });
    if (state.ai.sig === currentSig() && state.ai.log.length) {
      t += '\n## AI 深度解读\n';
      state.ai.log.forEach(function (m) {
        if (m.role === 'user') t += '\n【追问】' + m.text + '\n';
        else t += '\n' + m.text + '\n';
      });
      if (state.ai.shao) t += '\n## 邵案断语\n' + state.ai.shao + '\n';
    }
    t += '\n' + (r.disclaimer || '传统象义仅供文化参考。');
    return t;
  }

  /* ================= 数据备份（导入 / 导出） ================= */
  function promptVersionLabel() {
    var custom = readCustomPrompts();
    if (custom) return '自定义判据 ' + toDateStr(Number(custom.ts) || Date.now());
    return '内置判据 ' + APP_VERSION;
  }

  function methodNoteForPan(pan) {
    try {
      if (XSA && typeof XSA.schoolShort === 'function') return XSA.schoolShort(pan);
      return (XSA && XSA.SCHOOL_SHORT) || '';
    } catch (e) { return ''; }
  }

  function cleanBackupAi(ai) {
    if (!ai || typeof ai !== 'object') return null;
    var log = Array.isArray(ai.log) ? ai.log.filter(function (m) {
      return m && typeof m.text === 'string' && (m.role === 'user' || m.role === 'assistant');
    }).map(function (m) {
      return { role: m.role, text: m.text };
    }).slice(-16) : [];
    var msgs = Array.isArray(ai.msgs) ? ai.msgs.filter(function (m) {
      return m && typeof m.content === 'string' && (m.role === 'user' || m.role === 'assistant');
    }).map(function (m) {
      return { role: m.role, content: m.content };
    }).slice(-24) : [];
    if (!log.length && !msgs.length) return null;
    return {
      log: log,
      msgs: msgs,
      context: typeof ai.context === 'string' ? ai.context.slice(0, 2000) : '',
      shao: typeof ai.shao === 'string' ? ai.shao.slice(0, 4000) : ''
    };
  }

  function cleanBackupSaved(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    list.forEach(function (s, i) {
      if (!s || typeof s !== 'object') return;
      var p = s.pan;
      if (!p || typeof p !== 'object' || !p.dayGan || !p.dayZhi || !Array.isArray(p.chuan) || p.chuan.length < 3) return;
      var sig = '';
      try { sig = typeof s.sig === 'string' && s.sig ? s.sig : XSA.panSignature(p); } catch (e) { sig = typeof s.sig === 'string' ? s.sig : ''; }
      var item = {
        id: (typeof s.id === 'string' && s.id) ? s.id : ('b' + Date.now() + '_' + i),
        ts: Number(s.ts) || Date.now(),
        title: String(s.title || '未命名').slice(0, 60),
        cat: String(s.cat || p.category || '通用'),
        sig: sig,
        pan: p,
        note: String(s.note || '').slice(0, 1000)
      };
      var ai = cleanBackupAi(s.ai);
      if (ai) item.ai = ai;
      if (s.feedback && typeof s.feedback === 'object') {
        var fbStatus = String(s.feedback.status || '');
        if (FEEDBACK_LABEL[fbStatus]) {
          item.feedback = {
            status: fbStatus,
            text: String(s.feedback.text || '').slice(0, 1000),
            updatedAt: Number(s.feedback.updatedAt) || Date.now()
          };
        }
      }
      if (typeof s.promptVersion === 'string' && s.promptVersion) item.promptVersion = s.promptVersion.slice(0, 80);
      if (typeof s.methodNote === 'string' && s.methodNote) item.methodNote = s.methodNote.slice(0, 600);
      if (typeof s.appVersion === 'string' && s.appVersion) item.appVersion = s.appVersion.slice(0, 24);
      out.push(item);
    });
    return out;
  }

  function cleanBackupHistory(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    list.forEach(function (h, i) {
      if (!h || typeof h !== 'object') return;
      var p = h.pan;
      if (!p || typeof p !== 'object' || !p.dayGan || !p.dayZhi || !Array.isArray(p.chuan) || p.chuan.length < 3) return;
      var sig = '';
      try { sig = typeof h.sig === 'string' && h.sig ? h.sig : XSA.panSignature(p); } catch (e) { sig = typeof h.sig === 'string' ? h.sig : ''; }
      out.push({
        id: (typeof h.id === 'string' && h.id) ? h.id : ('bh' + Date.now() + '_' + i),
        ts: Number(h.ts) || Date.now(),
        title: String(h.title || '未命名').slice(0, 70),
        cat: String(h.cat || p.category || '通用'),
        sig: sig,
        pan: p
      });
    });
    return out;
  }

  function saveTextFile(name, txt, mime) {
    if (Native && typeof Native.saveFile === 'function') {
      try {
        var r = Native.saveFile(name, txt, mime || 'application/json');
        if (r !== false) { toast('请选择保存位置'); return; }
      } catch (e) {}
    }
    if (Native && typeof Native.shareText === 'function') {
      try { Native.shareText(name, txt); return; } catch (e) {}
    }
    try {
      var blob = new Blob([txt], { type: (mime || 'application/json') + ';charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000);
      toast('文件已导出');
    } catch (e) { shareText(name, txt); }
  }

  function exportBackup() {
    if (!state.saved.length && !state.history.length) { toast('暂无可备份的数据'); return; }
    var data = {
      app: 'liuren',
      type: 'user-backup',
      schema: 1,
      exportedAt: new Date().toISOString(),
      saved: state.saved,
      history: state.history
    };
    var txt = JSON.stringify(data, null, 2);
    var d = new Date();
    var name = 'xuanshu-backup-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) +
      '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.json';
    saveTextFile(name, txt, 'application/json');
  }

  function mergeBackupSaved(incoming) {
    var out = state.saved.slice();
    incoming.forEach(function (s) {
      var same = -1;
      for (var i = 0; i < out.length; i++) {
        if (s.id && out[i].id === s.id) { same = i; break; }
      }
      if (same < 0 && s.sig) {
        for (var j = 0; j < out.length; j++) {
          if (out[j].sig === s.sig && out[j].title === s.title && out[j].cat === s.cat) { same = j; break; }
        }
      }
      if (same >= 0) {
        if ((Number(s.ts) || 0) >= (Number(out[same].ts) || 0)) out[same] = s;
      } else {
        out.push(s);
      }
    });
    out.sort(function (a, b) { return (Number(b.ts) || 0) - (Number(a.ts) || 0); });
    return out.slice(0, 100);
  }

  function mergeBackupHistory(incoming) {
    var out = state.history.slice();
    incoming.forEach(function (h) {
      var same = -1;
      for (var i = 0; i < out.length; i++) {
        if (h.id && out[i].id === h.id) { same = i; break; }
      }
      if (same < 0 && h.sig) {
        for (var j = 0; j < out.length; j++) {
          if (out[j].sig === h.sig && out[j].title === h.title && out[j].cat === h.cat) { same = j; break; }
        }
      }
      if (same < 0) out.push(h);
    });
    out.sort(function (a, b) { return (Number(b.ts) || 0) - (Number(a.ts) || 0); });
    return out.slice(0, 6);
  }

  function confirmImportBackup(saved, hist) {
    openModal(
      '<p class="confirm-text">备份包含：案例 ' + saved.length + ' 条、最近起课 ' + hist.length + ' 条。</p>' +
      '<p class="muted small">「合并」保留本机现有案例并补入备份中的新条目；「覆盖恢复」清空本机案例与起课记录后按备份恢复。</p>',
      {
        title: '恢复备份',
        foot: '<button type="button" class="ghost" data-close>取消</button>' +
              '<button type="button" class="ghost" id="import-merge">合并</button>' +
              '<button type="button" class="primary" id="import-replace">覆盖恢复</button>'
      });
    var mergeBtn = $('#import-merge');
    if (mergeBtn) mergeBtn.addEventListener('click', function () {
      state.saved = mergeBackupSaved(saved);
      state.history = mergeBackupHistory(hist);
      lsSet('qs_saved', state.saved);
      lsSet('qs_history', state.history);
      closeModal();
      renderMine();
      toast('已合并备份：案例 ' + state.saved.length + ' 条');
    });
    var repBtn = $('#import-replace');
    if (repBtn) repBtn.addEventListener('click', function () {
      state.saved = saved.slice(0, 100);
      state.history = hist.slice(0, 6);
      lsSet('qs_saved', state.saved);
      lsSet('qs_history', state.history);
      closeModal();
      renderMine();
      toast('已按备份恢复：案例 ' + state.saved.length + ' 条');
    });
  }

  function handleBackupText(raw) {
    raw = String(raw == null ? '' : raw).replace(/^\uFEFF/, '').trim();
    if (!raw) { toast('备份内容为空'); return; }
    if (raw.length > 20 * 1024 * 1024) { toast('备份内容过大（超过 20MB）'); return; }
    var data;
    try { data = JSON.parse(raw); } catch (e) { toast('备份文件不是有效 JSON'); return; }
    if (Array.isArray(data)) data = { saved: data };
    if (!data || typeof data !== 'object') { toast('不是有效的备份文件'); return; }
    var savedRaw = Array.isArray(data.saved) ? data.saved : (Array.isArray(data.cases) ? data.cases : []);
    var saved = cleanBackupSaved(savedRaw);
    var hist = cleanBackupHistory(data.history);
    if (!saved.length && !hist.length) { toast('备份里没有可恢复的案例或记录'); return; }
    confirmImportBackup(saved, hist);
  }

  function openImportBackup() {
    openModal(
      '<p class="muted small">备份 JSON 包含「我的案例」（含 AI 断语、备注）与最近起课记录，不含 API Key。当前本机共 ' + state.saved.length + ' 条案例。</p>' +
      '<label class="field"><span>选择备份文件</span>' +
        '<input type="file" id="backup-file" class="backup-file-input" accept=".json,application/json">' +
      '</label>' +
      '<label class="field"><span>或粘贴备份文本</span>' +
        '<textarea id="import-paste" rows="6" placeholder="粘贴备份 JSON 文本"></textarea>' +
      '</label>',
      {
        title: '导入备份',
        foot: '<button type="button" class="ghost" data-close>取消</button>' +
              '<button type="button" class="primary" id="import-paste-go">读取粘贴内容</button>'
      });
    var fileEl = $('#backup-file');
    if (fileEl) fileEl.addEventListener('change', function () {
      var f = fileEl.files && fileEl.files[0];
      if (!f) return;
      if (f.size > 20 * 1024 * 1024) { toast('备份文件过大（超过 20MB）'); fileEl.value = ''; return; }
      var reader = new FileReader();
      reader.onload = function () {
        var text = String(reader.result || '');
        fileEl.value = '';
        closeModal();
        handleBackupText(text);
      };
      reader.onerror = function () { fileEl.value = ''; toast('读取备份文件失败'); };
      reader.readAsText(f, 'utf-8');
    });
    var goBtn = $('#import-paste-go');
    if (goBtn) goBtn.addEventListener('click', function () {
      var ta = $('#import-paste');
      var txt = ta ? ta.value : '';
      if (!txt.trim()) { toast('请选择备份文件或粘贴备份内容'); return; }
      closeModal();
      handleBackupText(txt);
    });
  }

  /* ================= 判据库备份（导出 / 导入） ================= */
  function exportPrompts() {
    ensurePrompts().then(function () {
      var core = window.PROMPT_CORE || '';
      var full = window.PROMPT_FULL || '';
      if (!core || !full) { toast('判据库为空，无法导出'); return; }
      var custom = readCustomPrompts();
      var data = {
        app: 'liuren',
        type: 'prompt-backup',
        schema: 1,
        source: custom ? 'custom' : 'builtin',
        exportedAt: new Date().toISOString(),
        chars: { core: core.length, full: full.length },
        core: core,
        full: full
      };
      var d = new Date();
      var name = 'xuanshu-prompts-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) +
        '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.json';
      saveTextFile(name, JSON.stringify(data, null, 2), 'application/json');
    }).catch(function () {
      toast('判据库加载失败，无法导出');
    });
  }

  function applyPromptImport(core, full) {
    prefSet('qs_prompts_custom', {
      core: core,
      full: full,
      ts: Date.now(),
      source: 'imported'
    });
    window.PROMPT_CORE = core;
    window.PROMPT_FULL = full;
    promptsPromise = null;
    renderMine();
    toast('判据库已导入：core ' + core.length + ' 字 · full ' + full.length + ' 字');
  }

  function handlePromptText(raw) {
    raw = String(raw == null ? '' : raw).replace(/^\uFEFF/, '').trim();
    if (!raw) { toast('判据内容为空'); return; }
    if (raw.length > 20 * 1024 * 1024) { toast('判据文件过大（超过 20MB）'); return; }
    var data;
    try { data = JSON.parse(raw); } catch (e) { toast('判据文件不是有效 JSON'); return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) { toast('不是有效的判据备份'); return; }
    var core = typeof data.core === 'string' ? data.core : (typeof data.PROMPT_CORE === 'string' ? data.PROMPT_CORE : '');
    var full = typeof data.full === 'string' ? data.full : (typeof data.PROMPT_FULL === 'string' ? data.PROMPT_FULL : '');
    if (core.length < 500 || full.length < 500) { toast('判据备份缺少 core / full 内容'); return; }
    openModal(
      '<p class="confirm-text">判据库内容：core ' + core.length + ' 字 · full ' + full.length + ' 字。</p>' +
      '<p class="muted small">导入后将作为本机自定义判据，AI 断课优先使用它；可随时在「判据库」卡片点「恢复内置」还原。</p>',
      {
        title: '导入判据库',
        foot: '<button type="button" class="ghost" data-close>取消</button>' +
              '<button type="button" class="primary" id="prompt-import-go">导入使用</button>'
      });
    var go = $('#prompt-import-go');
    if (go) go.addEventListener('click', function () {
      closeModal();
      applyPromptImport(core, full);
    });
  }

  function openImportPrompts() {
    openModal(
      '<p class="muted small">选择由本应用「导出判据」生成的 JSON 文件，或粘贴其中的 JSON 文本。当前来源：' +
        (readCustomPrompts() ? '自定义判据' : '内置判据') + '。</p>' +
      '<label class="field"><span>选择判据文件</span>' +
        '<input type="file" id="prompt-file" class="backup-file-input" accept=".json,application/json">' +
      '</label>' +
      '<label class="field"><span>或粘贴判据 JSON 文本</span>' +
        '<textarea id="prompt-paste" rows="6" placeholder="粘贴判据备份 JSON 文本"></textarea>' +
      '</label>',
      {
        title: '导入判据库',
        foot: '<button type="button" class="ghost" data-close>取消</button>' +
              '<button type="button" class="primary" id="prompt-paste-go">读取粘贴内容</button>'
      });
    var fileEl = $('#prompt-file');
    if (fileEl) fileEl.addEventListener('change', function () {
      var f = fileEl.files && fileEl.files[0];
      if (!f) return;
      if (f.size > 20 * 1024 * 1024) { toast('判据文件过大（超过 20MB）'); fileEl.value = ''; return; }
      var reader = new FileReader();
      reader.onload = function () {
        var text = String(reader.result || '');
        fileEl.value = '';
        closeModal();
        handlePromptText(text);
      };
      reader.onerror = function () { fileEl.value = ''; toast('读取判据文件失败'); };
      reader.readAsText(f, 'utf-8');
    });
    var goBtn = $('#prompt-paste-go');
    if (goBtn) goBtn.addEventListener('click', function () {
      var ta = $('#prompt-paste');
      var txt = ta ? ta.value : '';
      if (!txt.trim()) { toast('请选择判据文件或粘贴判据内容'); return; }
      closeModal();
      handlePromptText(txt);
    });
  }

  function resetPrompts() {
    if (!readCustomPrompts()) { toast('当前已使用内置判据库'); return; }
    confirmDialog('恢复随安装包提供的内置判据库？当前自定义判据将被停用。', function () {
      prefSet('qs_prompts_custom', null);
      try { delete window.PROMPT_CORE; delete window.PROMPT_FULL; }
      catch (e) { window.PROMPT_CORE = undefined; window.PROMPT_FULL = undefined; }
      promptsPromise = null;
      var old = document.getElementById('prompts-script');
      if (old && old.parentNode) old.parentNode.removeChild(old);
      renderMine();
      toast('已恢复内置判据库');
    }, '恢复内置');
  }

  function renderPromptStatus() {
    var srcEl = $('#prompt-source'), stEl = $('#prompt-status'), resetBtn = $('#btn-reset-prompts');
    var custom = readCustomPrompts();
    if (srcEl) srcEl.textContent = custom ? '自定义' : '内置';
    if (resetBtn) resetBtn.disabled = !custom;
    if (!stEl) return;
    if (custom) {
      var d = new Date(Number(custom.ts) || Date.now());
      stEl.textContent = '当前使用自定义判据库：core ' + custom.core.length + ' 字 · full ' + custom.full.length +
        ' 字（导入于 ' + d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' +
        pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + '）。AI 断课优先使用自定义判据，可随时恢复内置。';
    } else {
      stEl.textContent = '当前使用内置判据库（随安装包更新）。可导出 JSON 备份；导入自定义判据后，AI 断课优先使用自定义判据。';
    }
  }

  /* ================= 我的案例 ================= */
  function cloneAi(ai) {
    if (!ai || !ai.log || !ai.log.length) return null;
    try {
      return {
        log: JSON.parse(JSON.stringify(ai.log)),
        msgs: JSON.parse(JSON.stringify(ai.msgs || [])),
        context: typeof ai.context === 'string' ? ai.context : '',
        shao: typeof ai.shao === 'string' ? ai.shao : ''
      };
    } catch (e) { return null; }
  }

  function addSavedItem(pan, cat, title, note, ai) {
    var sig = '';
    try { sig = XSA.panSignature(pan); } catch (e) { sig = ''; }
    var t = (title || '').trim() || (pan.day ? pan.day + '日盘' : '未命名');
    var pv = promptVersionLabel();
    var methodNote = methodNoteForPan(pan);
    var exists = null;
    for (var i = 0; i < state.saved.length; i++) {
      var s = state.saved[i];
      if (s && s.sig === sig && s.title === t && s.cat === cat) { exists = s; break; }
    }
    var savedAi = cloneAi(ai);
    if (exists) {
      exists.note = note || '';
      exists.ts = Date.now();
      exists.promptVersion = pv;
      exists.methodNote = methodNote;
      exists.appVersion = APP_VERSION;
      if (savedAi) exists.ai = savedAi;
      lsSet('qs_saved', state.saved);
      renderMine();
      return 'updated';
    }
    var item = {
      id: 's' + Date.now(),
      ts: Date.now(),
      title: t,
      cat: cat,
      sig: sig,
      pan: pan,
      note: note || '',
      promptVersion: pv,
      methodNote: methodNote,
      appVersion: APP_VERSION
    };
    if (savedAi) item.ai = savedAi;
    state.saved.unshift(item);
    state.saved = state.saved.slice(0, 100);
    lsSet('qs_saved', state.saved);
    renderMine();
    return 'added';
  }

  function openSaveDialog(opts) {
    opts = opts || {};
    var pan = opts.pan || state.pan;
    if (!pan) { toast('请先起一局'); return; }
    var cat = opts.cat || state.cat || pan.category || '通用';
    var title = opts.title || panTitle();
    var note = opts.note || '';
    var samePan = opts.pan == null || opts.pan === state.pan;
    var aiAvailable = (opts.aiEligible !== false) && samePan && state.ai.sig === currentSig() && state.ai.log.length > 0;
    var aiCount = 0;
    if (aiAvailable) {
      state.ai.log.forEach(function (m) { if (m.role === 'assistant') aiCount++; });
    }
    var body =
      '<label class="field"><span>标题</span>' +
        '<input type="text" id="save-title" maxlength="60" value="' + esc(title) + '" placeholder="给此课起个标题">' +
      '</label>' +
      '<label class="field"><span>备注</span>' +
        '<textarea id="save-note" rows="4" maxlength="1000" placeholder="记下占问背景、对方反馈或事后应验…">' + esc(note) + '</textarea>' +
      '</label>' +
      (aiAvailable
        ? '<label class="save-ai-row"><input type="checkbox" id="save-ai" checked> 同时保存本轮 AI 断语（' + aiCount + ' 段，可继续追问）</label>'
        : '') +
      '<p class="muted small">存在本机，最多保留 100 条；可在「我的」中搜索、编辑与导入导出备份。</p>';
    openModal(body, {
      title: '存为我的案例',
      sub: pan.day + '日 · ' + pan.jiang + '将 ' + pan.shi + '时 · ' + cat,
      foot: '<button type="button" class="ghost" data-close>取消</button>' +
            '<button type="button" class="primary" id="save-confirm">保存</button>'
    });
    var btn = $('#save-confirm');
    if (btn) btn.addEventListener('click', function () {
      var tEl = $('#save-title'), nEl = $('#save-note'), aEl = $('#save-ai');
      var t = tEl ? tEl.value.trim() : '';
      var n = nEl ? nEl.value.trim() : '';
      var withAi = !!(aiAvailable && aEl && aEl.checked);
      var r = addSavedItem(pan, cat, t, n, withAi ? state.ai : null);
      closeModal();
      toast(r === 'updated' ? '已更新同一条案例' : '已存入「我的案例」');
    });
  }

  function saveCurrent() {
    if (!state.pan) { toast('请先起一局'); return; }
    openSaveDialog({ pan: state.pan, cat: state.cat, title: panTitle() });
  }

  function openEditSaved(id) {
    var s = null;
    for (var i = 0; i < state.saved.length; i++) if (state.saved[i].id === id) { s = state.saved[i]; break; }
    if (!s) { toast('案例不存在'); return; }
    var body =
      '<label class="field"><span>标题</span>' +
        '<input type="text" id="edit-title" maxlength="60" value="' + esc(s.title || '') + '">' +
      '</label>' +
      '<label class="field"><span>备注</span>' +
        '<textarea id="edit-note" rows="5" maxlength="1000" placeholder="记下背景、反馈或应验…">' + esc(s.note || '') + '</textarea>' +
      '</label>' +
      (s.ai && s.ai.log && s.ai.log.length ? '<p class="muted small">此案例已保存 ' + s.ai.log.filter(function (m) { return m.role === 'assistant'; }).length + ' 段 AI 断语，打开盘面后可在「断课」页查看并继续追问。</p>' : '') +
      '<p class="muted small">判据版本：' + esc(s.promptVersion || '未记录') + '；所用取法：' + esc(s.methodNote || methodNoteForPan(s.pan)) + '</p>' +
      '<p class="muted small">保存于 ' + esc(toDateStr(s.ts || Date.now())) + '</p>';
    openModal(body, {
      title: '编辑我的案例',
      sub: (s.pan && s.pan.day ? s.pan.day + '日 · ' : '') + (s.cat || ''),
      foot: '<button type="button" class="ghost" data-close>取消</button>' +
            '<button type="button" class="primary" id="edit-confirm">保存</button>'
    });
    var btn = $('#edit-confirm');
    if (btn) btn.addEventListener('click', function () {
      var t = ($('#edit-title') ? $('#edit-title').value.trim() : '');
      var n = ($('#edit-note') ? $('#edit-note').value.trim() : '');
      if (!t) { toast('标题不能为空'); return; }
      s.title = t;
      s.note = n;
      lsSet('qs_saved', state.saved);
      closeModal();
      renderMine();
      toast('已保存修改');
    });
  }

  function openFeedbackSaved(id) {
    var s = null;
    for (var i = 0; i < state.saved.length; i++) if (state.saved[i].id === id) { s = state.saved[i]; break; }
    if (!s) { toast('案例不存在'); return; }
    var fb = (s.feedback && typeof s.feedback === 'object') ? s.feedback : {};
    var curStatus = FEEDBACK_LABEL[fb.status] ? fb.status : 'pending';
    var opts = ['pending', 'hit', 'partial', 'miss', 'unknown'].map(function (k) {
      return '<option value="' + k + '"' + (k === curStatus ? ' selected' : '') + '>' + FEEDBACK_LABEL[k] + '</option>';
    }).join('');
    var body =
      '<label class="field"><span>应验状态</span>' +
        '<select id="fb-status">' + opts + '</select>' +
      '</label>' +
      '<label class="field"><span>应验记录</span>' +
        '<textarea id="fb-text" rows="5" maxlength="1000" placeholder="事后结果、应验在哪一层、偏差与原因…">' + esc(fb.text || '') + '</textarea>' +
      '</label>' +
      '<p class="muted small">判据版本：' + esc(s.promptVersion || promptVersionLabel()) + '</p>' +
      '<p class="muted small">所用取法：' + esc(s.methodNote || methodNoteForPan(s.pan)) + '</p>' +
      (fb.updatedAt ? '<p class="muted small">上次反馈：' + esc(toDateStr(fb.updatedAt)) + '</p>' : '');
    openModal(body, {
      title: '应验反馈',
      sub: (s.title || '未命名') + ' · ' + (s.cat || ''),
      foot: '<button type="button" class="ghost" data-close>取消</button>' +
            '<button type="button" class="primary" id="fb-confirm">保存反馈</button>'
    });
    var btn = $('#fb-confirm');
    if (btn) btn.addEventListener('click', function () {
      var stEl = $('#fb-status'), txEl = $('#fb-text');
      var st = stEl && FEEDBACK_LABEL[stEl.value] ? stEl.value : 'pending';
      var tx = txEl ? txEl.value.trim() : '';
      s.feedback = { status: st, text: tx, updatedAt: Date.now() };
      lsSet('qs_saved', state.saved);
      closeModal();
      renderMine();
      toast('已保存应验反馈');
    });
  }

  function openSaved(id) {
    var s = null;
    for (var i = 0; i < state.saved.length; i++) if (state.saved[i].id === id) { s = state.saved[i]; break; }
    if (!s || !s.pan) { toast('案例数据损坏'); return; }
    try {
      state.pan = s.pan;
      state.cat = s.cat || s.pan.category || '通用';
      state.report = XSA.analyze(state.pan, state.cat);
    } catch (e) { toast('无法打开此案例'); return; }
    state.review = null;
    resetAI();
    var sig = currentSig();
    if (s.ai && s.ai.log && s.ai.log.length) {
      state.ai = {
        sig: sig,
        msgs: Array.isArray(s.ai.msgs) ? s.ai.msgs.slice(-24) : [],
        log: s.ai.log.slice(-16),
        busy: false,
        error: '',
        context: typeof s.ai.context === 'string' ? s.ai.context : '',
        shao: typeof s.ai.shao === 'string' ? s.ai.shao : '',
        shaoBusy: false,
        shaoError: ''
      };
    }
    persistLast();
    renderCastPreview();
    switchTab('pan', true);
    window.scrollTo(0, 0);
    toast(s.ai && s.ai.log && s.ai.log.length ? '已打开案例（含 AI 断语）' : '已打开案例');
  }

  function mineMatches(s) {
    if (!state.mineQ) return true;
    var q = state.mineQ.toLowerCase();
    var p = s.pan || {};
    var hay = (s.title || '') + ' ' + (s.note || '') + ' ' + (s.cat || '') + ' ' +
      (p.day || '') + ' ' + (p.keti || '') + ' ' + (p.question || '');
    return hay.toLowerCase().indexOf(q) >= 0;
  }

  function renderMine() {
    var savedBox = $('#saved-list'), histBox = $('#history-list');
    var savedCount = $('#saved-count'), histCount = $('#history-count');
    var list = state.saved.filter(mineMatches);
    if (savedCount) {
      savedCount.textContent = state.saved.length
        ? (state.mineQ ? list.length + '/' + state.saved.length + ' 条' : state.saved.length + ' 条')
        : '';
    }
    if (histCount) histCount.textContent = state.history.length ? state.history.length + ' 条' : '';

    if (savedBox) {
      savedBox.innerHTML = list.length ? list.map(function (s) {
        var p = s.pan || {};
        var meta = esc(s.cat || '') + ' · ' + esc((p.day || '') + '日') +
          (p.keti ? ' · ' + esc(p.keti) : '') + ' · ' + esc(toDateStr(s.ts || Date.now()));
        var aiBadge = (s.ai && s.ai.log && s.ai.log.length) ? '<span class="item-badge">AI</span>' : '';
        var fb = (s.feedback && typeof s.feedback === 'object') ? s.feedback : null;
        var fbStatus = fb && FEEDBACK_LABEL[fb.status] ? fb.status : '';
        var fbBadge = fbStatus ? '<span class="item-badge fb-' + fbStatus + '">' + FEEDBACK_LABEL[fbStatus] + '</span>' : '';
        var note = s.note ? '<div class="item-note">' + esc(s.note) + '</div>' : '';
        var method = '<div class="item-method">判据：' + esc(s.promptVersion || '未记录') +
          ' · 取法：' + esc(s.methodNote || methodNoteForPan(s.pan)) + '</div>';
        var fbHtml = fbStatus ? '<div class="item-feedback"><b>' + FEEDBACK_LABEL[fbStatus] + '</b>' +
          (fb.text ? '：' + esc(fb.text) : '') + '</div>' : '';
        return '<div class="item-card">' +
          '<div class="item-title">' + esc(s.title || '未命名') + aiBadge + fbBadge + '</div>' +
          '<div class="item-meta">' + meta + '</div>' + note + method + fbHtml +
          '<div class="item-actions">' +
            '<button type="button" class="tiny-btn" data-saved-open="' + esc(s.id) + '">打开</button>' +
            '<button type="button" class="tiny-btn" data-saved-feedback="' + esc(s.id) + '">应验</button>' +
            '<button type="button" class="tiny-btn" data-saved-edit="' + esc(s.id) + '">笔记</button>' +
            '<button type="button" class="tiny-btn danger" data-saved-del="' + esc(s.id) + '">删除</button>' +
          '</div></div>';
      }).join('') : '<div class="empty-inline">' + (state.mineQ ? '没有匹配的案例，换个关键词试试。' : '暂无案例，起课后点「存为案例」即可留存标题、备注与 AI 断语。') + '</div>';
    }

    if (histBox) {
      histBox.innerHTML = state.history.length ? state.history.map(function (h) {
        var p = h.pan || {};
        var meta = esc(h.cat || '') + ' · ' + esc((p.day || '') + '日') +
          (p.keti ? ' · ' + esc(p.keti) : '') + ' · ' + esc(toDateStr(h.ts || Date.now()));
        return '<div class="item-card">' +
          '<div class="item-title">' + esc(h.title || '未命名') + '</div>' +
          '<div class="item-meta">' + meta + '</div>' +
          '<div class="item-actions">' +
            '<button type="button" class="tiny-btn" data-hist-open="' + esc(h.id) + '">打开</button>' +
            '<button type="button" class="tiny-btn danger" data-hist-del="' + esc(h.id) + '">删除</button>' +
          '</div></div>';
      }).join('') : '<div class="empty-inline">起课记录会自动留在这里，最多 6 条。</div>';
    }

    syncSettingsUI();
    renderPromptStatus();
  }

  function openHistory(id) {
    var h = null;
    for (var i = 0; i < state.history.length; i++) if (state.history[i].id === id) { h = state.history[i]; break; }
    if (!h || !h.pan) { toast('记录已失效'); return; }
    try {
      state.pan = h.pan;
      state.cat = h.cat || h.pan.category || '通用';
      state.report = XSA.analyze(state.pan, state.cat);
    } catch (e) { toast('无法打开此记录'); return; }
    state.review = null;
    resetAI();
    persistLast();
    renderCastPreview();
    switchTab('pan', true);
    window.scrollTo(0, 0);
    toast('已载入最近盘面');
  }

  /* ================= 案例库 ================= */
  function ensureCases() {
    if (window.CASES && window.CASES.length) return Promise.resolve(window.CASES);
    if (casesPromise) return casesPromise;
    casesPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'data/cases.js';
      s.async = true;
      s.onload = function () {
        if (window.CASES && window.CASES.length) resolve(window.CASES);
        else reject(new Error('案例数据为空'));
      };
      s.onerror = function () { reject(new Error('无法读取案例数据')); };
      document.body.appendChild(s);
    });
    return casesPromise;
  }

  function buildCaseIndex() {
    caseMap = {};
    if (!window.CASES) return;
    window.CASES.forEach(function (c) { caseMap[c.id] = c; });
  }

  function openCasesScreen() {
    renderCaseFilters();
    if (state.casesLoaded) { renderCaseList(); return; }
    var loading = $('#case-loading');
    if (loading) loading.classList.remove('hidden');
    ensureCases().then(function () {
      state.casesLoaded = true;
      if (loading) loading.classList.add('hidden');
      buildCaseIndex();
      var count = $('#case-count');
      if (count) count.textContent = String(window.CASES.length);
      renderCaseList();
    }).catch(function (err) {
      if (loading) loading.classList.add('hidden');
      var list = $('#case-list');
      if (list) list.innerHTML = '<div class="modal-empty">案例库加载失败：' + esc(err.message || err) + '</div>';
    });
  }

  function renderCaseFilters() {
    var srcBox = $('#case-src'), catBox = $('#case-cat');
    var srcs = ['全部', '邵案', '神言易', '汇选', '冯案', '现壬'];
    if (srcBox) {
      srcBox.innerHTML = srcs.map(function (s) {
        return '<button type="button" class="filter-chip' + (state.caseSrc === s ? ' active' : '') +
          '" data-src="' + esc(s) + '">' + esc(s) + '</button>';
      }).join('');
    }
    if (catBox) {
      var html = '<button type="button" class="filter-chip' + (state.caseCat === '全部' ? ' active' : '') +
        '" data-cat="全部">全部分门</button>';
      html += CASE_CAT_KEYS.map(function (k) {
        return '<button type="button" class="filter-chip' + (state.caseCat === k ? ' active' : '') +
          '" data-cat="' + esc(k) + '">' + esc(CASE_CAT_LABEL[k] || k) + '</button>';
      }).join('');
      catBox.innerHTML = html;
    }
  }

  function caseCatLabel(c) {
    if (!c) return '';
    if (c.gate === '试') return '考试';
    return CASE_CAT_LABEL[c.cat] || c.cat || '';
  }

  function filterCases() {
    if (!window.CASES) return [];
    var q = state.caseQ.toLowerCase();
    return window.CASES.filter(function (c) {
      if (state.caseSrc !== '全部' && c.src !== state.caseSrc) return false;
      if (state.caseCat === '试') {
        if (c.gate !== '试') return false;
      } else if (state.caseCat === '官') {
        if (c.cat !== '官' || c.gate === '试') return false;
      } else if (state.caseCat !== '全部' && c.cat !== state.caseCat) {
        return false;
      }
      if (q) {
        var hay = (c.q || '') + ' ' + (c.day || '') + ' ' + (c.keti || '') + ' ' +
          (c.ch || '') + ' ' + (c.text || '');
        if (hay.toLowerCase().indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  function caseItemHtml(c) {
    var cat = caseCatLabel(c);
    var meta = c.day ? c.day + '日' : '未录日课';
    if (c.jiang) meta += ' · ' + c.jiang + '将';
    if (c.shi) meta += ' · ' + c.shi + '时';
    var flag = (c.day && c.jiang && c.shi) ? '<span class="case-flag">可复盘</span>' : '';
    return '<button type="button" class="case-item" data-case-id="' + esc(c.id) + '">' +
      '<div class="case-head">' +
        '<span class="badge ' + esc(SRC_CLASS[c.src] || '') + '">' + esc(c.src || '古案') + '</span>' +
        '<span class="case-day">' + esc(meta) + '</span>' +
        '<span class="badge cat">' + esc(cat) + '</span>' +
      '</div>' +
      '<div class="case-q">' + esc(c.q || '（无题）') + '</div>' +
      '<div class="case-preview">' + esc(previewText(c.text)) + '</div>' +
      flag +
    '</button>';
  }

  function renderCaseList() {
    if (!window.CASES) return;
    var arr = filterCases();
    var count = $('#case-count');
    if (count) count.textContent = String(arr.length);
    var list = $('#case-list');
    var more = $('#case-more');
    if (!list) return;
    var slice = arr.slice(0, state.caseLimit);
    list.innerHTML = slice.length ? slice.map(caseItemHtml).join('') :
      '<div class="modal-empty">没有匹配的案例，换个关键词或分门试试。</div>';
    if (more) {
      if (arr.length > state.caseLimit) {
        more.classList.remove('hidden');
        more.textContent = '加载更多（余 ' + (arr.length - state.caseLimit) + ' 案）';
      } else {
        more.classList.add('hidden');
      }
    }
  }

  function openCaseModal(id) {
    if (!window.CASES) return;
    if (!caseMap[id]) buildCaseIndex();
    var c = caseMap[id];
    if (!c) { toast('未找到该案例'); return; }
    var hasPan = !!(c.day && c.jiang && c.shi);
    var cat = caseCatLabel(c);
    var sub = (c.src || '古案') + (c.day ? ' · ' + c.day + '日' : '') +
      (c.jiang ? ' · ' + c.jiang + '将' : '') + (c.shi ? ' · ' + c.shi + '时' : '') +
      (cat ? ' · ' + cat : '');
    var body =
      '<div class="detail-grid">' +
        '<div class="detail-item"><div class="dl">出处</div><div class="dv">' + esc(c.src || '—') + '</div></div>' +
        '<div class="detail-item"><div class="dl">分门</div><div class="dv">' + esc(cat || '—') + '</div></div>' +
        '<div class="detail-item"><div class="dl">日课</div><div class="dv">' + esc(c.day || '—') + '</div></div>' +
        '<div class="detail-item"><div class="dl">将 / 时</div><div class="dv">' +
          esc((c.jiang || '—') + ' / ' + (c.shi || '—')) + '</div></div>' +
        '<div class="detail-item wide"><div class="dl">课体</div><div class="dv">' +
          esc(c.keti || '未录') + '</div></div>' +
        '<div class="detail-item wide"><div class="dl">原案三传</div><div class="dv">' +
          esc(c.ch || '未录') + '</div></div>' +
      '</div>' +
      '<div class="case-text">' + caseTextHtml(c.text || '（无正文）') + '</div>';
    var foot = '<button type="button" class="ghost" data-copy-case="' + esc(c.id) + '">复制原文</button>' +
      (hasPan ? '<button type="button" class="ghost" data-save-case="' + esc(c.id) + '">存为我的案例</button>' : '') +
      (hasPan ? '<button type="button" class="primary" data-review-case="' + esc(c.id) + '">复盘此课</button>' : '') +
      '<button type="button" class="ghost" data-close>关闭</button>';
    openModal(body, { title: c.q || '古案', sub: sub, foot: foot });
  }

  function panFromCase(c) {
    if (!c || !c.day || !c.jiang || !c.shi) return null;
    var cat = c.gate === '试' ? '考试' : (CASE_CAT_LABEL[c.cat] || '通用');
    if (cat === '其他') cat = '通用';
    try {
      var pan = XS.qiPan({
        manual: true,
        day: c.day,
        jiang: c.jiang,
        shi: c.shi,
        jian: c.jian || c.jiang,
        category: cat,
        question: c.q
      });
      return { pan: pan, cat: cat };
    } catch (e) {
      return null;
    }
  }

  function reviewCase(c) {
    if (!c || !c.day || !c.jiang || !c.shi) { toast('此案未录将时，无法复盘'); return; }
    try {
      var info = panFromCase(c);
      if (!info) throw new Error('无法反推盘面');
      var pan = info.pan;
      state.pan = pan;
      state.cat = info.cat;
      state.report = XSA.analyze(pan, state.cat);
      state.review = {
        id: c.id,
        q: c.q || '',
        src: c.src || '',
        cat: caseCatLabel(c),
        day: c.day || '',
        jiang: c.jiang || '',
        shi: c.shi || '',
        keti: c.keti || '',
        ch: c.ch || '',
        text: c.text || ''
      };
      resetAI();
      persistLast();
      pushHistory('古案复盘 · ' + (c.q || c.day + '日课'));
      closeModal();
      renderCastPreview();
      renderMine();
      switchTab('pan', true);
      window.scrollTo(0, 0);
      var computed = pan.chuanRaw.join('');
      var original = (c.ch || '').replace(/[、，,\s]/g, '');
      if (original) {
        toast(original === computed ? '复盘完成 · 三传一致，点「看原断」查原文' : '复盘完成 · 原案三传 ' + c.ch);
      } else {
        toast('复盘完成 · 手排盘供参考');
      }
    } catch (e) {
      toast('复盘失败：' + (e.message || e));
    }
  }

  function openReviewText() {
    var r = state.review;
    if (!r) { toast('当前盘面不是古案复盘'); return; }
    var cmp = reviewCompare();
    var compare = '';
    if (cmp.original || cmp.computed) {
      compare =
        '<div class="review-compare">' +
          '<div class="rc orig"><span>原案三传</span><b>' + esc(cmp.original || '未录') + '</b></div>' +
          '<div class="rc-vs">对照</div>' +
          '<div class="rc"><span>本盘三传</span><b>' + esc(cmp.computed || '—') + '</b></div>' +
        '</div>' +
        (cmp.same === null ? '' :
          '<div class="review-status' + (cmp.same ? '' : ' diff') + '">' +
            (cmp.same ? '三传与原案一致' : '三传与原案有异，原断仍可参看') + '</div>');
    }
    var subParts = [];
    if (r.src) subParts.push(r.src);
    if (r.day) subParts.push(r.day + '日');
    if (r.jiang) subParts.push(r.jiang + '将');
    if (r.shi) subParts.push(r.shi + '时');
    if (r.cat) subParts.push(r.cat);
    var body =
      compare +
      '<div class="subsection-label">原断文字</div>' +
      '<div class="case-text">' + caseTextHtml(r.text || '（此案未录原断文字）') + '</div>';
    openModal(body, {
      title: r.q || '古案原断',
      sub: subParts.join(' · '),
      foot: '<button type="button" class="primary" id="review-copy">复制原断</button>' +
            '<button type="button" class="ghost" data-close>关闭</button>'
    });
    var btn = $('#review-copy');
    if (btn) btn.addEventListener('click', function () {
      copyText((r.q || '') + '\n\n' + (r.text || ''));
    });
  }

  function caseSignature(c) {
    if (caseSigCache[c.id] != null) return caseSigCache[c.id];
    var sig = '';
    if (c.day && c.jiang && c.shi) {
      try {
        var p = XS.qiPan({ manual: true, day: c.day, jiang: c.jiang, shi: c.shi, jian: c.jian || c.jiang });
        sig = XSA.panSignature(p);
      } catch (e) { sig = ''; }
    }
    caseSigCache[c.id] = sig;
    return sig;
  }

  function findSameAsync(sig, cb) {
    var list = window.CASES || [];
    var out = [];
    var i = 0;
    var day = state.pan ? state.pan.day : '';
    function chunk() {
      var end = Math.min(i + 300, list.length);
      for (; i < end; i++) {
        var c = list[i];
        if (!c.day || !c.jiang || !c.shi) continue;
        if (caseSignature(c) === sig) out.push(c);
      }
      if (i < list.length) setTimeout(chunk, 0);
      else {
        out.sort(function (a, b) {
          var ad = a.day === day ? 0 : 1, bd = b.day === day ? 0 : 1;
          return ad - bd;
        });
        cb(out);
      }
    }
    chunk();
  }

  function openSamePan() {
    if (!state.pan) { toast('先起一局，才有可比之盘'); return; }
    var sig = currentSig();
    var token = openModal('<div class="loading">正在比对古案的四课三传…</div>', {
      title: '同盘古案',
      sub: '四课上神与三传地支完全一致'
    });
    state.sameToken = token;
    ensureCases().then(function () {
      if (state.modalSeq !== token) return;
      buildCaseIndex();
      findSameAsync(sig, function (arr) {
        if (state.modalSeq !== token) return;
        var p = state.pan;
        var sameDay = arr.filter(function (c) { return c.day === p.day; }).length;
        var html = '<p class="same-summary muted small">共 <b>' + arr.length + '</b> 案同盘' +
          (sameDay ? '，其中同日 <b>' + sameDay + '</b> 案' : '') + '。</p>';
        if (!arr.length) {
          html += '<div class="modal-empty">未找到四课三传完全相同的古案。<br>案库中 1473 例录有完整日、将、时，此盘可能较独特。</div>';
        } else {
          html += '<div class="same-list">' + arr.slice(0, 80).map(caseItemHtml).join('') + '</div>';
          if (arr.length > 80) html += '<p class="muted small">仅显示前 80 案。</p>';
        }
        updateModal(html, '<button type="button" class="ghost" data-close>关闭</button>');
      });
    }).catch(function (err) {
      if (state.modalSeq !== token) return;
      updateModal('<div class="modal-empty">案例库加载失败：' + esc(err.message || err) + '</div>',
        '<button type="button" class="ghost" data-close>关闭</button>');
    });
  }

  /* ================= 设置 ================= */
  function readAiForm() {
    var url = ($('#ai-url').value || '').trim();
    var model = ($('#ai-model').value || '').trim();
    var key = ($('#ai-key').value || '').trim();
    if (url && !/^https:\/\//i.test(url)) { toast('接口地址必须以 https:// 开头'); return false; }
    if (url) url = 'https://' + url.slice(8);
    settings.aiUrl = url || DEFAULT_SETTINGS.aiUrl;
    settings.aiModel = model || DEFAULT_SETTINGS.aiModel;
    settings.aiKey = key;
    var lvlEl = $('#ai-level');
    var lvl = lvlEl ? lvlEl.value : 'core';
    settings.aiLevel = ['compact', 'core', 'full'].indexOf(lvl) >= 0 ? lvl : 'core';
    var thEl = $('#ai-think');
    settings.aiThink = !!(thEl && thEl.checked);
    var shEl = $('#ai-shao-auto');
    settings.aiShao = !(shEl && !shEl.checked);
    prefSet('qs_settings', settings);
    updateAiLevelHint();
    return true;
  }

  function saveDefaults() {
    var ts = $('#set-truesolar').checked;
    var yz = $('#set-yezi').checked;
    var lon = parseFloat($('#set-longitude').value);
    if (!(lon >= 70 && lon <= 140)) { toast('默认经度应在 70–140 之间'); return; }
    settings.trueSolar = ts;
    settings.yezi = yz;
    settings.longitude = lon;
    prefSet('qs_settings', settings);
    applySettingsToCast();
    toast('默认排盘设置已保存');
  }

  function testAI() {
    if (!readAiForm()) return;
    if (!settings.aiKey) { toast('请先填写 API Key'); return; }
    toast('正在测试连接…');
    requestAI('你是连接测试助手。', '请只回复四个字：连接正常。', { temperature: 0, maxTokens: 20, think: false }, function (ok, text) {
      if (ok) {
        openModal('<p class="jiang-mean">' + esc(text.trim().slice(0, 500)) + '</p>', {
          title: '连接正常',
          sub: settings.aiUrl,
          foot: '<button type="button" class="ghost" data-close>关闭</button>'
        });
      } else {
        openModal('<p class="jiang-mean err">' + esc(text) + '</p>', {
          title: '连接失败',
          sub: settings.aiUrl,
          foot: '<button type="button" class="ghost" data-close>关闭</button>'
        });
      }
    });
  }

  /* ================= 初始化与事件 ================= */
  function bindEvents() {
    on('#tabbar', 'click', function (e) {
      var b = e.target.closest('button[data-tab]');
      if (b) switchTab(b.getAttribute('data-tab'));
    });

    on('#btn-settings', 'click', function () {
      switchTab('mine');
      setTimeout(function () {
        var el = $('#settings-card');
        if (el) el.scrollIntoView();
      }, 100);
    });

    on('#time-mode', 'click', function (e) {
      var b = e.target.closest('button[data-mode]');
      if (!b) return;
      if (b.getAttribute('data-mode') === 'now') setNowInputs();
      setTimeMode(b.getAttribute('data-mode'));
    });
    on('#btn-now', 'click', function () { setNowInputs(); setTimeMode('now'); });
    on('#in-year', 'change', function () { updateDayOptions(); updateTimeHint(); });
    on('#in-month', 'change', function () { updateDayOptions(); updateTimeHint(); });
    on('#in-day', 'change', updateTimeHint);
    on('#in-hour', 'change', updateTimeHint);
    on('#in-minute', 'change', updateTimeHint);

    on('#btn-nianming', 'click', function () {
      var btn = $('#btn-nianming'), body = $('#nianming-body');
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      body.classList.toggle('hidden', open);
    });
    ['#in-ming', '#in-sex', '#in-birthyear', '#in-nian', '#in-taishui'].forEach(function (sel) {
      on(sel, 'change', updateNianming);
      on(sel, 'input', updateNianming);
    });

    on('#btn-manual', 'click', function () {
      var btn = $('#btn-manual'), body = $('#manual-body');
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      body.classList.toggle('hidden', open);
    });
    ['#man-year', '#man-month', '#man-day', '#man-hour', '#man-jian', '#man-jiang'].forEach(function (sel) {
      on(sel, 'change', function () { updateManualSummary(); updateNianming(); });
    });
    on('#btn-manual-fill', 'click', syncManualFromTime);
    on('#btn-manual-clear', 'click', clearManualOverride);

    on('#opt-truesolar', 'change', function () {
      $('#lon-row').classList.toggle('hidden', !$('#opt-truesolar').checked);
      if ($('#opt-truesolar').checked && !$('#in-longitude').value) {
        $('#in-longitude').value = settings.longitude || 116.4;
      }
    });

    on('#btn-cast', 'click', function () {
      if (state.timeMode === 'djs') { castDjs(); return; }
      var p;
      if (state.timeMode === 'manual') {
        p = readManualTime();
        if (!p) { toast('请选择完整的年月日时'); return; }
        if (!(p.y >= 1900 && p.y <= 2100)) { toast('仅支持 1900–2100 年'); return; }
      } else {
        p = nowParts();
        setNowInputs();
      }
      castNow(p);
    });

    on('#cast-preview', 'click', function (e) {
      var b = e.target.closest('[data-preview]');
      if (b) switchTab(b.getAttribute('data-preview'));
    });

    on('#chart-mode', 'click', function (e) {
      var b = e.target.closest('button[data-mode]');
      if (!b) return;
      state.chart = b.getAttribute('data-mode');
      renderChart();
    });
    on('#chart-wrap', 'click', function (e) {
      var el = e.target.closest('[data-di]');
      if (el) openCell(el.getAttribute('data-di'));
    });
    on('#review-bar', 'click', function (e) {
      if (e.target.closest('#btn-review-text')) openReviewText();
    });

    on('#btn-analyze', 'click', function () { if (state.pan) switchTab('duan'); });
    on('#btn-save', 'click', saveCurrent);
    on('#btn-samepan', 'click', openSamePan);
    on('#btn-samepan2', 'click', openSamePan);
    on('#btn-share-pan', 'click', function () {
      if (!state.pan) return;
      shareText('大六壬盘 · ' + state.pan.day + '日', XSA.panToText(state.pan));
    });

    on('#duan-cat', 'click', function (e) {
      var b = e.target.closest('[data-cat]');
      if (b) setCat(b.getAttribute('data-cat'));
    });
    on('#cat-chips', 'click', function (e) {
      var b = e.target.closest('[data-cat]');
      if (b) setCat(b.getAttribute('data-cat'));
    });
    on('#btn-ai', 'click', runAiDuan);
    on('#btn-ai-ask', 'click', askAiFollow);
    on('#btn-ai-shao', 'click', runAiShao);
    on('#ai-shao-output', 'click', function (e) {
      var node = e.target;
      while (node && node !== e.currentTarget) {
        if (node.getAttribute && node.getAttribute('data-shao-copy') != null) break;
        node = node.parentNode;
      }
      if (!node || node === e.currentTarget) return;
      if (state.ai.shao) copyText(state.ai.shao);
      else toast('暂无邵案断语');
    });
    on('#ai-output', 'click', function (e) {
      var node = e.target;
      var box = e.currentTarget || $('#ai-output');
      while (node && node !== box) {
        if (node.getAttribute && node.getAttribute('data-ai-copy') != null) break;
        node = node.parentNode;
      }
      if (!node || node === box) return;
      var idx = parseInt(node.getAttribute('data-ai-copy'), 10);
      var msg = state.ai.log[idx];
      if (msg && msg.text) copyText(msg.text);
      else toast('这一段没有可复制的内容');
    });
    on('#ai-q', 'keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); askAiFollow(); }
    });
    on('#btn-share-duan', 'click', function () {
      if (!state.report) return;
      shareText('六壬断课 · ' + state.pan.day + '日', buildDuanText());
    });
    on('#btn-copy-duan', 'click', function () {
      if (!state.report) return;
      copyText(buildDuanText());
    });

    on('#case-q', 'input', function () {
      clearTimeout(qTimer);
      qTimer = setTimeout(function () {
        state.caseQ = $('#case-q').value.trim();
        state.caseLimit = 30;
        renderCaseList();
      }, 200);
    });
    on('#case-clear', 'click', function () {
      $('#case-q').value = '';
      state.caseQ = '';
      state.caseLimit = 30;
      renderCaseList();
    });
    on('#case-src', 'click', function (e) {
      var b = e.target.closest('[data-src]');
      if (!b) return;
      state.caseSrc = b.getAttribute('data-src');
      state.caseLimit = 30;
      renderCaseFilters();
      renderCaseList();
    });
    on('#case-cat', 'click', function (e) {
      var b = e.target.closest('[data-cat]');
      if (!b) return;
      state.caseCat = b.getAttribute('data-cat');
      state.caseLimit = 30;
      renderCaseFilters();
      renderCaseList();
    });
    on('#case-more', 'click', function () {
      state.caseLimit += 30;
      renderCaseList();
    });
    on('#case-list', 'click', function (e) {
      var el = e.target.closest('[data-case-id]');
      if (el) openCaseModal(el.getAttribute('data-case-id'));
    });

    on('#btn-ai-save', 'click', function () {
      if (readAiForm()) toast('AI 设置已保存');
    });
    on('#btn-ai-clear', 'click', function () {
      settings.aiKey = '';
      prefSet('qs_settings', settings);
      $('#ai-key').value = '';
      toast('已清除本机 Key');
    });
    on('#ai-level', 'change', function () {
      settings.aiLevel = $('#ai-level').value;
      prefSet('qs_settings', settings);
      updateAiLevelHint();
    });
    on('#ai-think', 'change', function () {
      settings.aiThink = !!$('#ai-think').checked;
      prefSet('qs_settings', settings);
    });
    on('#ai-shao-auto', 'change', function () {
      settings.aiShao = !!$('#ai-shao-auto').checked;
      prefSet('qs_settings', settings);
    });
    on('#btn-ai-test', 'click', testAI);
    on('#btn-save-defaults', 'click', saveDefaults);

    on('#mine-q', 'input', function () {
      state.mineQ = $('#mine-q').value.trim();
      renderMine();
    });
    on('#mine-clear', 'click', function () {
      $('#mine-q').value = '';
      state.mineQ = '';
      renderMine();
    });

    on('#btn-export-backup', 'click', exportBackup);
    on('#btn-import-backup', 'click', openImportBackup);
    on('#btn-export-prompts', 'click', exportPrompts);
    on('#btn-import-prompts', 'click', openImportPrompts);
    on('#btn-reset-prompts', 'click', resetPrompts);
    on('#btn-export-saved', 'click', function () {
      if (!state.saved.length) { toast('暂无案例可导出'); return; }
      var txt = state.saved.map(function (s) {
        var t = '【' + (s.title || '未命名') + '】\n';
        if (s.cat) t += '门类：' + s.cat + '\n';
        t += '判据版本：' + (s.promptVersion || '未记录') + '\n';
        t += '所用取法：' + (s.methodNote || methodNoteForPan(s.pan)) + '\n';
        if (s.feedback && FEEDBACK_LABEL[s.feedback.status]) {
          t += '应验反馈：' + FEEDBACK_LABEL[s.feedback.status] +
            (s.feedback.text ? '｜' + s.feedback.text : '') + '\n';
        }
        if (s.note) t += '备注：' + s.note + '\n\n';
        try { t += XSA.panToText(s.pan); } catch (e) {}
        if (s.ai && s.ai.log && s.ai.log.length) {
          t += '\n\n【AI 断语】\n';
          s.ai.log.forEach(function (m) {
            if (m.role === 'user') t += '\n追问：' + m.text + '\n';
            else t += '\n' + m.text + '\n';
          });
          if (s.ai.shao) t += '\n【邵案断语】\n' + s.ai.shao + '\n';
        }
        return t;
      }).join('\n\n— — —\n\n');
      shareText('我的六壬案例（' + state.saved.length + ' 条）', txt);
    });
    on('#btn-clear-history', 'click', function () {
      if (!state.history.length) { toast('暂无记录'); return; }
      confirmDialog('清空全部最近起课记录？「我的案例」不会受影响。', function () {
        state.history = [];
        lsSet('qs_history', []);
        renderMine();
        toast('已清空记录');
      }, '清空');
    });

    on('#saved-list', 'click', function (e) {
      var o = e.target.closest('[data-saved-open]');
      if (o) { openSaved(o.getAttribute('data-saved-open')); return; }
      var fb = e.target.closest('[data-saved-feedback]');
      if (fb) { openFeedbackSaved(fb.getAttribute('data-saved-feedback')); return; }
      var ed = e.target.closest('[data-saved-edit]');
      if (ed) { openEditSaved(ed.getAttribute('data-saved-edit')); return; }
      var d = e.target.closest('[data-saved-del]');
      if (d) {
        var id = d.getAttribute('data-saved-del');
        confirmDialog('删除这条案例？', function () {
          state.saved = state.saved.filter(function (s) { return s.id !== id; });
          lsSet('qs_saved', state.saved);
          renderMine();
          toast('已删除');
        }, '删除');
      }
    });

    on('#history-list', 'click', function (e) {
      var o = e.target.closest('[data-hist-open]');
      if (o) { openHistory(o.getAttribute('data-hist-open')); return; }
      var d = e.target.closest('[data-hist-del]');
      if (d) {
        var id = d.getAttribute('data-hist-del');
        state.history = state.history.filter(function (h) { return h.id !== id; });
        lsSet('qs_history', state.history);
        renderMine();
        toast('已删除记录');
      }
    });

    on('#modal-root', 'click', function (e) {
      if (e.target.hasAttribute && e.target.hasAttribute('data-close-mask')) {
        closeModal();
        return;
      }
      var close = e.target.closest('[data-close]');
      if (close) { closeModal(); return; }
      var copyCase = e.target.closest('[data-copy-case]');
      if (copyCase) {
        var c1 = caseMap[copyCase.getAttribute('data-copy-case')];
        if (c1) copyText((c1.q || '') + '\n\n' + (c1.text || ''));
        return;
      }
      var saveCase = e.target.closest('[data-save-case]');
      if (saveCase) {
        var c3 = caseMap[saveCase.getAttribute('data-save-case')];
        var info = c3 ? panFromCase(c3) : null;
        if (!c3 || !info) { toast('此案未录将时，无法保存为盘'); return; }
        closeModal();
        var note = '古案复盘 · ' + (c3.src || '') + (c3.keti ? ' · ' + c3.keti : '') +
          (c3.ch ? ' · 原案三传 ' + c3.ch : '') + '\n' + String(c3.text || '').slice(0, 240);
        openSaveDialog({
          pan: info.pan,
          cat: info.cat,
          title: c3.q || (c3.day + '日课'),
          note: note,
          aiEligible: false
        });
        return;
      }
      var review = e.target.closest('[data-review-case]');
      if (review) {
        var c2 = caseMap[review.getAttribute('data-review-case')];
        if (c2) reviewCase(c2);
        return;
      }
      var caseEl = e.target.closest('[data-case-id]');
      if (caseEl) { openCaseModal(caseEl.getAttribute('data-case-id')); return; }
    });

    on('#main', 'click', function (e) {
      var g = e.target.closest('[data-goto]');
      if (g) switchTab(g.getAttribute('data-goto'));
    });


    window.addEventListener('resize', function () {
      if (state.pan) layoutChartRadius();
    });

    window.__onBack = function () {
      if ($('#modal-root .modal')) { closeModal(); return true; }
      if (state.tab !== 'cast') { switchTab('cast'); return true; }
      return false;
    };
  }

  function init() {
    fillTimeSelects();
    setNowInputs();
    fillSelect('#in-ming', XS.ZHI, '不填');
    fillSelect('#in-nian', XS.ZHI, '自动 / 不填');
    fillSelect('#in-taishui', XS.ZHI, '随年柱');
    fillManualSelects();
    renderCatChips();
    syncSettingsUI();
    applySettingsToCast();
    bindEvents();
    updateManualSummary();
    updateNianming();
    updateTimeHint();
    setTimeMode('now');
    renderCastPreview();
    renderMine();

    try {
      if (Native && typeof Native.appVersion === 'function') {
        var v = Native.appVersion();
        if (v) {
          var el = $('#app-version');
          if (el) el.textContent = 'v' + v;
        }
      }
    } catch (e) {}

    setInterval(function () {
      if (state.timeMode === 'now') updateTimeHint();
    }, 30000);
  }

  init();
})();
