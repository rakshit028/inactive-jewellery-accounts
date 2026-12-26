(function () {
  'use strict';

  var LABELS = ['Mainly silver', 'Some silver', 'Not silver', 'Not clear'];
  var HINTS = {
    all: 'Every account has a label and a short reason next to it.',
    0: 'Silver is the main thing in the name, the description, or most of the videos and posts.',
    1: 'Silver is mentioned alongside gold, diamonds or other jewellery, sometimes only once.',
    2: 'Other materials only, or silver just as a colour, a plating or an oxidised finish.',
    3: 'Nothing says what the jewellery is made of.'
  };
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var FIRST = 2008, LAST = 2022;

  var all = (window.ACCOUNTS || []).map(function (r, i) {
    var yt = r[0] === 0;
    return {
      i: i, yt: yt, name: r[1], handle: r[2],
      url: (yt ? 'https://www.youtube.com/' : 'https://www.instagram.com/') + r[3] + (yt ? '' : '/'),
      india: r[4] === 1, place: r[5], last: r[6], year: +r[6].slice(0, 4), quiet: r[7],
      posts: r[8], fans: r[9], silver: r[10], why: r[11], kind: r[12], site: r[13],
      find: fold([r[1], r[2], r[5], r[4] === 1 ? 'India' : '', r[13]].join(' '))
    };
  });

  var state = { silver: 'all', on: 'all', where: 'all', place: '', years: [], q: '', sort: 'silver' };

  function fold(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function num(n) { return n.toLocaleString('en-US'); }
  function day(iso) { return +iso.slice(8) + ' ' + MONTHS[+iso.slice(5, 7) - 1] + ' ' + iso.slice(0, 4); }
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  /* ---- filtering: skip one filter to get the counts shown beside its choices ---- */
  function pass(a, skip) {
    if (skip !== 'silver' && state.silver !== 'all' && a.silver !== +state.silver) return false;
    if (skip !== 'on' && state.on !== 'all' && a.yt !== (state.on === 'youtube')) return false;
    if (skip !== 'where' && skip !== 'place' && state.where !== 'all' && a.india !== (state.where === 'india')) return false;
    if (skip !== 'where' && skip !== 'place' && state.place && placeKey(a) !== state.place) return false;
    if (skip === 'place' && state.where !== 'all' && a.india !== (state.where === 'india')) return false;
    if (skip !== 'years' && state.years.length && state.years.indexOf(a.year) < 0) return false;
    if (state.q) {
      var words = fold(state.q).split(/\s+/);
      for (var k = 0; k < words.length; k++) if (a.find.indexOf(words[k]) < 0) return false;
    }
    return true;
  }
  function placeKey(a) { return (a.india ? 'in:' : 'out:') + (a.place || '-'); }

  /* ---- sorting ---- */
  var byName = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
  var SORTS = {
    followers: function (a, b) { return b.fans - a.fans; },
    oldest: function (a, b) { return a.last < b.last ? -1 : a.last > b.last ? 1 : 0; },
    newest: function (a, b) { return a.last > b.last ? -1 : a.last < b.last ? 1 : 0; },
    posts: function (a, b) { return b.posts - a.posts; },
    name: function (a, b) { return byName.compare(a.name, b.name); },
    silver: function (a, b) { return a.silver - b.silver; },
    place: function (a, b) {
      var x = where(a), y = where(b);
      if (!a.place !== !b.place && a.india === b.india) return a.place ? -1 : 1;
      return (b.india - a.india) || byName.compare(x, y);
    }
  };
  function where(a) { return a.india ? (a.place ? a.place + ', India' : 'India') : (a.place || 'Not stated'); }

  var HEADS = [
    { t: 'Account', up: 'name' }, { t: 'Silver or not', up: 'silver' }, { t: 'Based in', up: 'place' },
    { t: 'Last post', up: 'oldest', down: 'newest' }, { t: 'Videos or posts', down: 'posts', num: 1 }, { t: 'Followers', down: 'followers', num: 1 }
  ];

  /* ---- one row ---- */
  function row(a) {
    if (a.row) return a.row;
    var tr = el('tr'), td, box, link;

    td = el('td'); box = el('div', 'acc');
    var mark = el('span', 'mark m' + a.silver + ' y' + a.year); mark.setAttribute('aria-hidden', 'true');
    var words = el('div');
    link = el('a', '', a.name); link.href = a.url; link.target = '_blank'; link.rel = 'noopener noreferrer nofollow';
    words.appendChild(link);
    words.appendChild(el('span', 'sub', (a.yt ? 'YouTube' : 'Instagram') + (a.handle ? ' @' + a.handle : '') + (a.kind ? ', ' + a.kind.charAt(0).toLowerCase() + a.kind.slice(1) : '')));
    if (a.site) words.appendChild(el('span', 'sub', a.site));
    box.appendChild(mark); box.appendChild(words); td.appendChild(box); tr.appendChild(td);

    td = el('td'); td.appendChild(el('span', 'lab', LABELS[a.silver])); td.appendChild(el('span', 'sub', a.why)); tr.appendChild(td);
    td = el('td');
    if (a.india || a.place) td.textContent = where(a);
    else { td.appendChild(el('span', 'desk', 'Not stated')); td.appendChild(el('span', 'unit', 'Country not stated')); }
    tr.appendChild(td);
    td = el('td', '', day(a.last)); td.appendChild(el('span', 'sub', 'quiet for ' + a.quiet + ' years')); tr.appendChild(td);
    td = el('td', 'num', num(a.posts)); td.appendChild(el('span', 'unit', a.yt ? ' videos' : ' posts')); tr.appendChild(td);
    td = el('td', 'num', a.fans < 0 ? 'Hidden' : num(a.fans)); td.appendChild(el('span', 'unit', a.yt ? ' subscribers' : ' followers')); tr.appendChild(td);
    return (a.row = tr);
  }
  function groupRow(k, n) {
    var tr = el('tr', 'group'), th = el('th'); th.colSpan = HEADS.length; th.scope = 'colgroup';
    th.appendChild(document.createTextNode(LABELS[k] + ' ')); th.appendChild(el('span', 'n', num(n))); tr.appendChild(th);
    return tr;
  }

  /* ---- controls built once ---- */
  function radio(name, value, text, holder, cls) {
    var label = el('label'), input = el('input');
    input.type = 'radio'; input.name = name; input.value = value; input.checked = state[name] === value;
    label.appendChild(input);
    if (cls !== undefined) { var m = el('span', 'mark ' + cls); m.setAttribute('aria-hidden', 'true'); label.appendChild(m); }
    label.appendChild(el('span', '', text));
    var n = el('span', 'n'); label.appendChild(n);
    input.addEventListener('change', function () {
      state[name] = value;
      if (name === 'where' && state.place && value !== 'all' && state.place.indexOf(value === 'india' ? 'in:' : 'out:') !== 0) state.place = '';
      draw();
    });
    holder.appendChild(label);
    return { input: input, n: n, value: value };
  }
  var hint = $('hint'), silverBox = $('silver'), silverRadios = [];
  var frag = document.createDocumentFragment();
  silverRadios.push(radio('silver', 'all', 'All accounts', frag, 'all'));
  LABELS.forEach(function (t, k) { silverRadios.push(radio('silver', String(k), t, frag, 'm' + k)); });
  silverBox.insertBefore(frag, hint);

  function segment(id, list) {
    var opts = el('div', 'opts'), made = list.map(function (o) { return radio(id, o[0], o[1], opts); });
    $(id).appendChild(opts); return made;
  }
  var onRadios = segment('on', [['all', 'Both'], ['youtube', 'YouTube'], ['instagram', 'Instagram']]);
  var whereRadios = segment('where', [['all', 'Anywhere'], ['india', 'India'], ['outside', 'Outside India']]);

  var bars = $('bars'), barList = [];
  for (var y = FIRST; y <= LAST; y++) (function (year) {
    var b = el('button', 'bar y' + year); b.type = 'button';
    var n = el('span', 'n'), i = el('i'), t = el('span', 'y');
    t.appendChild(el('span', 'cent', '20')); t.appendChild(document.createTextNode(String(year).slice(2)));
    b.appendChild(n); b.appendChild(i); b.appendChild(t); bars.appendChild(b);
    b.addEventListener('click', function () {
      var at = state.years.indexOf(year);
      if (at < 0) state.years.push(year); else state.years.splice(at, 1);
      draw();
    });
    barList.push({ year: year, b: b, n: n, i: i, t: t });
  })(y);

  var heads = $('heads');
  HEADS.forEach(function (h) {
    var th = el('th', h.num ? 'num' : ''), b = el('button', '', h.t); th.scope = 'col'; b.type = 'button';
    b.addEventListener('click', function () {
      state.sort = h.up && h.down ? (state.sort === h.up ? h.down : h.up) : (h.up || h.down);
      draw();
    });
    th.appendChild(b); heads.appendChild(th); h.th = th;
  });

  var sheet = document.styleSheets[0], heightRules = {};
  function setHeight(year, h) {            /* a style rule, so the page can block inline styles */
    var r = heightRules[year];
    if (!r) { var at = sheet.insertRule('.bar.y' + year + '{--h:0}', sheet.cssRules.length); r = heightRules[year] = sheet.cssRules[at]; }
    r.style.setProperty('--h', h);
  }

  /* ---- draw everything ---- */
  var body = $('rows'), place = $('place'), q = $('q'), sort = $('sort'), shown = [];
  function draw() {
    var counts = { silver: { all: 0 }, on: { all: 0, youtube: 0, instagram: 0 }, where: { all: 0, india: 0, outside: 0 }, year: {}, place: {} };
    shown = [];
    all.forEach(function (a) {
      if (pass(a, 'silver')) { counts.silver.all++; counts.silver[a.silver] = (counts.silver[a.silver] || 0) + 1; }
      if (pass(a, 'on')) { counts.on.all++; counts.on[a.yt ? 'youtube' : 'instagram']++; }
      if (pass(a, 'where')) { counts.where.all++; counts.where[a.india ? 'india' : 'outside']++; }
      if (pass(a, 'years')) counts.year[a.year] = (counts.year[a.year] || 0) + 1;
      if (pass(a, 'place')) { var k = placeKey(a); counts.place[k] = (counts.place[k] || 0) + 1; }
      if (pass(a)) shown.push(a);
    });

    silverRadios.forEach(function (r) { r.n.textContent = num(counts.silver[r.value] || 0); r.input.checked = state.silver === r.value; });
    onRadios.forEach(function (r) { r.n.textContent = r.value === 'all' ? '' : num(counts.on[r.value]); r.input.checked = state.on === r.value; });
    whereRadios.forEach(function (r) { r.n.textContent = r.value === 'all' ? '' : num(counts.where[r.value]); r.input.checked = state.where === r.value; });
    hint.textContent = HINTS[state.silver];

    var top = 1;
    barList.forEach(function (o) { top = Math.max(top, counts.year[o.year] || 0); });
    barList.forEach(function (o) {
      var c = counts.year[o.year] || 0, on = state.years.indexOf(o.year) >= 0;
      setHeight(o.year, (c / top).toFixed(4));
      o.n.textContent = c ? num(c) : '';
      o.b.setAttribute('aria-pressed', on);
      o.b.setAttribute('aria-label', o.year + ', ' + num(c) + (c === 1 ? ' account' : ' accounts'));
    });
    bars.classList.toggle('picked', state.years.length > 0);
    $('clearYears').hidden = !state.years.length;

    fillPlaces(counts.place);

    var order = SORTS[state.sort];
    shown.sort(function (a, b) { return order(a, b) || a.i - b.i; });
    var f = document.createDocumentFragment();
    var grouped = state.sort === 'silver' && state.silver === 'all', last = -1;
    shown.forEach(function (a) {
      if (grouped && a.silver !== last) {
        last = a.silver;
        f.appendChild(groupRow(last, shown.reduce(function (n, b) { return n + (b.silver === last ? 1 : 0); }, 0)));
      }
      f.appendChild(row(a));
    });
    body.textContent = ''; body.appendChild(f);
    HEADS.forEach(function (h) {
      if (state.sort === h.up) h.th.setAttribute('aria-sort', 'ascending');
      else if (state.sort === h.down) h.th.setAttribute('aria-sort', 'descending');
      else h.th.removeAttribute('aria-sort');
    });
    if (!sort.querySelector('[value="' + state.sort + '"]')) sort.selectedIndex = -1; else sort.value = state.sort;

    $('count').textContent = num(shown.length) + (shown.length === 1 ? ' account' : ' accounts');
    $('none').hidden = shown.length > 0;
    $('save').hidden = !shown.length;
    $('clear').hidden = !filtered();
    if (q.value !== state.q) q.value = state.q;
    remember();
  }

  function filtered() { return state.silver !== 'all' || state.on !== 'all' || state.where !== 'all' || !!state.place || state.years.length > 0 || !!state.q; }

  function fillPlaces(c) {
    var keys = Object.keys(c);
    if (state.place && keys.indexOf(state.place) < 0) keys.push(state.place);
    function group(prefix, title) {
      var list = keys.filter(function (k) { return k.indexOf(prefix) === 0; });
      if (!list.length) return null;
      var g = document.createElement('optgroup'); g.label = title;
      list.sort(function (a, b) {
        var x = a === prefix + '-', y = b === prefix + '-';
        return x - y || (c[b] || 0) - (c[a] || 0) || byName.compare(a, b);
      }).forEach(function (k) {
        var o = el('option', '', (k === 'in:-' ? 'City not stated' : k === 'out:-' ? 'Country not stated' : k.slice(prefix.length)) + ' (' + num(c[k] || 0) + ')');
        o.value = k; g.appendChild(o);
      });
      return g;
    }
    place.textContent = '';
    var any = el('option', '', 'Any'); any.value = ''; place.appendChild(any);
    if (state.where !== 'outside') { var g1 = group('in:', 'India'); if (g1) place.appendChild(g1); }
    if (state.where !== 'india') { var g2 = group('out:', 'Outside India'); if (g2) place.appendChild(g2); }
    place.value = state.place;
  }

  /* ---- the address keeps the filters, so a filtered list can be shared ---- */
  var NAMES = { all: '', 0: 'mainly', 1: 'some', 2: 'not', 3: 'unclear' };
  function remember() {
    var p = new URLSearchParams();
    if (state.silver !== 'all') p.set('silver', NAMES[state.silver]);
    if (state.on !== 'all') p.set('on', state.on);
    if (state.where !== 'all') p.set('where', state.where);
    if (state.place) p.set('place', state.place);
    if (state.years.length) p.set('years', state.years.slice().sort().join('-'));
    if (state.q) p.set('q', state.q);
    if (state.sort !== 'silver') p.set('sort', state.sort);
    var h = p.toString();
    history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
  }
  function recall() {
    var p = new URLSearchParams(location.hash.slice(1));
    state.silver = 'all';
    Object.keys(NAMES).forEach(function (k) { if (NAMES[k] && NAMES[k] === p.get('silver')) state.silver = k; });
    state.on = ['youtube', 'instagram'].indexOf(p.get('on')) >= 0 ? p.get('on') : 'all';
    state.where = ['india', 'outside'].indexOf(p.get('where')) >= 0 ? p.get('where') : 'all';
    state.place = all.some(function (a) { return placeKey(a) === p.get('place'); }) ? p.get('place') : '';
    state.years = (p.get('years') || '').split('-').map(Number).filter(function (n) { return n >= FIRST && n <= LAST; });
    state.q = (p.get('q') || '').slice(0, 80);
    state.sort = Object.prototype.hasOwnProperty.call(SORTS, p.get('sort') || '') ? p.get('sort') : 'silver';
  }

  function clearAll() { state.silver = state.on = state.where = 'all'; state.place = ''; state.years = []; state.q = ''; draw(); }

  /* ---- download ---- */
  function csv() {
    function cell(v) {
      v = v === null || v === undefined ? '' : String(v);
      if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;
      return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    }
    var lines = [['Account', 'Where they posted', 'Username', 'Link', 'Silver or not', 'Reason', 'India or outside', 'City or country', 'Last post', 'Years quiet on 26 Dec 2026', 'Videos or posts', 'Followers', 'Kind', 'Website listed']];
    shown.forEach(function (a) {
      lines.push([a.name, a.yt ? 'YouTube' : 'Instagram', a.handle, a.url, LABELS[a.silver], a.why, a.india ? 'India' : 'Outside India', a.place || 'Not stated', a.last, a.quiet, a.posts, a.fans < 0 ? '' : a.fans, a.kind || (a.yt ? 'Brand or shop' : ''), a.site]);
    });
    return '\ufeff' + lines.map(function (l) { return l.map(cell).join(','); }).join('\r\n');
  }
  $('save').addEventListener('click', function () {
    var link = el('a'), parts = ['inactive-jewellery'];
    if (state.silver !== 'all') parts.push(LABELS[state.silver].toLowerCase().replace(' ', '-'));
    if (state.where !== 'all') parts.push(state.where === 'india' ? 'india' : 'outside-india');
    if (state.on !== 'all') parts.push(state.on);
    link.href = URL.createObjectURL(new Blob([csv()], { type: 'text/csv;charset=utf-8' }));
    link.download = parts.join('-') + '.csv';
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 4000);
  });

  /* ---- listeners ---- */
  var wait;
  q.addEventListener('input', function () { clearTimeout(wait); wait = setTimeout(function () { state.q = q.value.trim(); draw(); }, 130); });
  place.addEventListener('change', function () { state.place = place.value; draw(); });
  sort.addEventListener('change', function () { state.sort = sort.value; draw(); });
  $('clear').addEventListener('click', clearAll);
  $('clear2').addEventListener('click', clearAll);
  $('clearYears').addEventListener('click', function () { state.years = []; draw(); });
  window.addEventListener('hashchange', function () {
    if (!location.hash || /^#(silver|on|where|place|years|q|sort)=/.test(location.hash)) { recall(); draw(); }
  });

  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) {
    document.body.classList.toggle('past', !e[0].isIntersecting && e[0].boundingClientRect.top < 0);
  }).observe($('tools'));

  $('total').textContent = num(all.length);
  if (/^#(silver|on|where|place|years|q|sort)=/.test(location.hash)) recall();
  draw();
})();
