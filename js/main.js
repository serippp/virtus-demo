/* VITRUS — JavaScript simples, sem dependências nem compilação */
(function () {
  'use strict';

  var WA = 'https://wa.me/351911522887';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  function waLink(text) { return WA + '?text=' + encodeURIComponent(text); }

  /* ---------- navegação ---------- */
  var top = $('#top'), burger = $('.burger');
  function setMenu(open) {
    top.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
  }
  burger.addEventListener('click', function () { setMenu(!top.classList.contains('open')); });
  $$('#nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && top.classList.contains('open')) { setMenu(false); burger.focus(); }
  });
  function onScroll() { top.classList.toggle('solid', window.pageYOffset > 12); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- vídeos: apenas um em reprodução ---------- */
  var videos = $$('video');
  var saveData = navigator.connection && navigator.connection.saveData;
  var state = new Map();
  videos.forEach(function (v) {
    v.muted = true;
    var s = { ratio: 0, userPaused: false, wanted: !reduced && !saveData };
    state.set(v, s);
    var btn = $('[data-video="' + v.id + '"]');
    function sync() {
      var playing = !v.paused && !v.ended;
      btn.classList.toggle('playing', playing);
      btn.setAttribute('aria-label', playing ? 'Pausar vídeo' : 'Reproduzir vídeo');
    }
    ['play', 'pause', 'ended'].forEach(function (n) { v.addEventListener(n, sync); });
    btn.addEventListener('click', function () {
      if (v.paused) { s.userPaused = false; s.wanted = true; play(v); }
      else { s.userPaused = true; v.pause(); }
    });
  });
  function play(v) {
    videos.forEach(function (o) { if (o !== v) o.pause(); });
    var p = v.play();
    if (p && p.catch) p.catch(function () { /* o poster e o botão continuam disponíveis */ });
  }
  function arbitrate() {
    var best = null, r = 0.35;
    videos.forEach(function (v) {
      var s = state.get(v);
      if (s.wanted && !s.userPaused && s.ratio > r) { best = v; r = s.ratio; }
    });
    videos.forEach(function (v) {
      if (v !== best && (state.get(v).ratio <= 0.35 || best)) v.pause();
    });
    if (best && best.paused && !best.ended && !document.hidden) play(best);
  }
  if (hasIO) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { state.get(e.target).ratio = e.isIntersecting ? e.intersectionRatio : 0; });
      arbitrate();
    }, { threshold: [0, 0.2, 0.36, 0.5, 0.65, 0.8, 1] });
    videos.forEach(function (v) { vio.observe(v); });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) videos.forEach(function (v) { v.pause(); });
    else arbitrate();
  });

  /* ---------- processo ---------- */
  var pv = $('#procVideo'), bar = $('#procBar'), steps = $$('.steps button');
  function markStep() {
    var cur = -1;
    steps.forEach(function (b, i) { if (pv.currentTime >= +b.dataset.t - 0.1) cur = i; });
    steps.forEach(function (b, i) { b.setAttribute('aria-current', String(i === cur)); });
    if (pv.duration) bar.style.transform = 'scaleX(' + (pv.currentTime / pv.duration) + ')';
  }
  pv.addEventListener('timeupdate', markStep);
  steps.forEach(function (b) {
    b.addEventListener('click', function () {
      var t = +b.dataset.t, s = state.get(pv);
      s.userPaused = false; s.wanted = true;
      function seek() { pv.currentTime = t; }
      if (pv.readyState >= 1) seek();
      else pv.addEventListener('loadedmetadata', seek, { once: true });
      play(pv);
      var box = pv.getBoundingClientRect();
      if (box.bottom < 120 || box.top > window.innerHeight - 120) {
        pv.parentNode.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      }
    });
  });

  /* ---------- limpa-vidros ---------- */
  var wipe = $('#wipe'), blade = $('#squeegee'), canvas = $('#foamCanvas'), val = $('#wipeVal');
  var START = 8, pos = START, dragging = false, touched = false, raf = 0;

  function paintFoam() {
    var w = wipe.clientWidth, h = wipe.clientHeight;
    if (!w || !h) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    var c = canvas.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    c.fillStyle = 'rgba(196,214,228,.62)'; c.fillRect(0, 0, w, h);
    c.lineCap = 'round';
    var i, x, y, r;
    /* passagens do aplicador: faixas em S, com o rasto das fibras */
    var band = Math.max(130, h / 3.4), amp = Math.max(110, w / 5);
    for (var row = -band * 0.3; row < h + band; row += band) {
      for (var f = 0; f < 22; f++) {
        var off = f * (band / 24) + rnd() * 4;
        c.beginPath(); c.moveTo(-40, row + off);
        for (x = -40, i = 0; x < w + amp; x += amp, i++) {
          var dir = i % 2 ? -1 : 1;
          c.bezierCurveTo(x + amp * 0.4, row + off + dir * band * 0.55, x + amp * 0.6, row + off + dir * band * 0.55, x + amp, row + off);
        }
        c.strokeStyle = 'rgba(255,255,255,' + (0.18 + rnd() * 0.5) + ')';
        c.lineWidth = 1.5 + rnd() * 5; c.stroke();
      }
    }
    /* manchas circulares */
    var n = Math.round(w * h / 16000);
    for (i = 0; i < n; i++) {
      x = rnd() * w; y = rnd() * h; r = 22 + rnd() * 70;
      var a = rnd() * 6.28;
      c.beginPath(); c.arc(x, y, r, a, a + 1.2 + rnd() * 2.2);
      c.strokeStyle = 'rgba(255,255,255,' + (0.22 + rnd() * 0.45) + ')';
      c.lineWidth = 5 + rnd() * 20; c.stroke();
    }
    /* escorrimentos */
    for (i = 0; i < w / 26; i++) {
      x = rnd() * w; y = rnd() * h * 0.75;
      var len = 40 + rnd() * 190;
      c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 6, y + len * 0.3, x - 6, y + len * 0.65, x + rnd() * 6 - 3, y + len);
      c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 2 + rnd() * 5; c.stroke();
    }
    /* bolhas */
    var b = Math.min(1100, Math.round(w * h / 520));
    for (i = 0; i < b; i++) {
      x = rnd() * w; y = rnd() * h; r = 1 + Math.pow(rnd(), 3) * 11;
      c.beginPath(); c.arc(x, y, r, 0, 6.283);
      c.fillStyle = 'rgba(255,255,255,' + (0.35 + rnd() * 0.55) + ')'; c.fill();
      if (r > 3.5) {
        c.strokeStyle = 'rgba(90,128,165,.38)'; c.lineWidth = 0.8; c.stroke();
        c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.22, 0, 6.283); c.fillStyle = '#fff'; c.fill();
      }
    }
  }

  function setPos(p) {
    pos = Math.max(0, Math.min(100, p));
    wipe.style.setProperty('--x', pos + '%');
    var n = Math.round(pos);
    val.textContent = n;
    blade.setAttribute('aria-valuenow', n);
    blade.setAttribute('aria-valuetext', n + '% limpo');
  }
  function stopAuto() { touched = true; if (raf) cancelAnimationFrame(raf); raf = 0; }
  function animateTo(target, ms) {
    if (raf) cancelAnimationFrame(raf);
    if (reduced) { setPos(target); return; }
    var from = pos, t0 = null;
    raf = requestAnimationFrame(function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      setPos(from + (target - from) * e);
      raf = k < 1 ? requestAnimationFrame(step) : 0;
    });
  }
  function fromEvent(e) {
    var r = wipe.getBoundingClientRect();
    setPos((e.clientX - r.left - wipe.clientLeft) / wipe.clientWidth * 100);
  }
  wipe.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    stopAuto();
    dragging = true;
    try { wipe.setPointerCapture(e.pointerId); } catch (err) {}
    /* num ecrã tátil espera pelo movimento, para não saltar quando se faz scroll */
    if (e.pointerType === 'mouse' || blade.contains(e.target)) fromEvent(e);
  });
  wipe.addEventListener('pointermove', function (e) { if (dragging) fromEvent(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) {
    wipe.addEventListener(n, function () { dragging = false; });
  });
  blade.addEventListener('keydown', function (e) {
    var d = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -20, PageUp: 20 }[e.key];
    if (d !== undefined) { stopAuto(); setPos(pos + d); e.preventDefault(); }
    else if (e.key === 'Home') { stopAuto(); setPos(0); e.preventDefault(); }
    else if (e.key === 'End') { stopAuto(); setPos(100); e.preventDefault(); }
  });
  $('#wipeReset').addEventListener('click', function () { stopAuto(); animateTo(START, 600); });

  paintFoam();
  var lastW = wipe.clientWidth, lastH = wipe.clientHeight, rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (wipe.clientWidth !== lastW || Math.abs(wipe.clientHeight - lastH) > 40) {
        lastW = wipe.clientWidth; lastH = wipe.clientHeight; paintFoam();
      }
    }, 200);
  });
  if (hasIO && !reduced) {
    var wio = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { if (!touched) animateTo(28, 1400); wio.disconnect(); }
    }, { threshold: 0.55 });
    wio.observe(wipe);
  }

  /* ---------- residências: planta ---------- */
  var elev = $('#elevation'), homeBtns = $$('#homeList button');
  homeBtns.forEach(function (b) {
    function pick() {
      elev.setAttribute('data-k', b.dataset.k);
      homeBtns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
    }
    b.addEventListener('click', pick);
    b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') pick(); });
  });

  /* ---------- planos ---------- */
  var PRICES = { Essencial: [25, 30, 35, null], Regular: [55, 65, 75, null], Premium: [85, 100, 115, null] };
  var SIZES = ['Pequena (até 4 m²)', 'Média (4 a 8 m²)', 'Grande (8 a 12 m²)', 'Extra grande'];
  var radios = $$('input[name="size"]'), plans = $$('.plan');
  function updatePlans(animate) {
    var i = +(radios.filter(function (r) { return r.checked; })[0] || radios[0]).value;
    plans.forEach(function (card) {
      var name = card.dataset.plan, price = PRICES[name][i];
      var v = $('.val', card), per = $('.per', card), join = $('.join', card);
      v.textContent = price === null ? 'Orçamento' : price + ' €';
      v.classList.toggle('word', price === null);
      per.textContent = price === null ? 'valor mensal a confirmar' : 'por mês';
      join.textContent = price === null ? 'Pedir orçamento ' + name : 'Aderir ao ' + name;
      join.href = waLink('Olá VITRUS! Tenho interesse no Plano ' + name + ' para uma montra ' + SIZES[i] + '.\n' +
        (price === null ? 'Podem enviar-me um orçamento mensal?' : 'Valor indicado no site: ' + price + ' € por mês, sem fidelização. Como posso aderir?'));
      if (animate) { v.classList.remove('swap'); void v.offsetWidth; v.classList.add('swap'); }
    });
  }
  radios.forEach(function (r) { r.addEventListener('change', function () { updatePlans(true); }); });
  updatePlans(false);

  var mW = $('#mW'), mH = $('#mH'), mOut = $('#mOut');
  function measure() {
    var w = parseFloat(mW.value.replace(',', '.')), h = parseFloat(mH.value.replace(',', '.'));
    if (!(w > 0 && h > 0)) { mOut.textContent = 'Indique as duas medidas.'; return; }
    var a = Math.round(w * h * 100) / 100;
    var i = a <= 4 ? 0 : a <= 8 ? 1 : a <= 12 ? 2 : 3;
    mOut.textContent = 'Área aproximada: ' + String(a).replace('.', ',') + ' m² — ' + SIZES[i].split(' (')[0].toLowerCase() + ' (selecionada).';
    if (!radios[i].checked) { radios[i].checked = true; updatePlans(true); }
  }
  mW.addEventListener('input', measure);
  mH.addEventListener('input', measure);

  /* ---------- simulador residencial ---------- */
  var RATE = { w: [3, 8], d: [8, 12] }, MIN = 25;
  var inputs = { w: $('#qw'), d: $('#qd') };
  var facade = $('#facade'), estVal = $('#estVal'), estDetail = $('#estDetail'), simSend = $('#simSend'), place = $('#simPlace');
  var prev = { w: 0, d: 0 }, first = true;

  function qty(t) {
    var n = parseInt(inputs[t].value, 10);
    return isNaN(n) ? 0 : Math.max(0, Math.min(+inputs[t].dataset.max, n));
  }
  function plural(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  function drawFacade(w, d) {
    facade.textContent = '';
    if (!w && !d) { var p = document.createElement('p'); p.textContent = 'Adicione janelas ou portas.'; facade.appendChild(p); return; }
    var small = window.innerWidth <= 560;
    var cap = small ? 17 : 23;
    var sd = Math.min(d, w ? (small ? 5 : 7) : cap), sw = Math.min(w, cap - sd);
    function add(door, fresh) {
      var el = document.createElement('i');
      el.className = (door ? 'door' : '') + (fresh && !first ? ' new' : '');
      facade.appendChild(el);
    }
    var k;
    for (k = 0; k < sd; k++) add(true, k >= prev.d);
    for (k = 0; k < sw; k++) add(false, k >= prev.w);
    var rest = w + d - sd - sw;
    if (rest > 0) { var m = document.createElement('i'); m.className = 'more'; m.textContent = '+' + rest; facade.appendChild(m); }
  }
  function updateSim() {
    var w = qty('w'), d = qty('d');
    var lo = w * RATE.w[0] + d * RATE.d[0], hi = w * RATE.w[1] + d * RATE.d[1];
    var parts = [];
    if (w) parts.push(plural(w, 'janela', 'janelas'));
    if (d) parts.push(plural(d, 'porta de vidro', 'portas de vidro'));
    var any = w + d > 0, range = '', detail;
    if (!any) {
      estVal.textContent = '—';
      detail = 'Sem vidros selecionados';
    } else {
      var a = Math.max(MIN, lo), b = Math.max(MIN, hi);
      estVal.textContent = '';
      if (a === b) { range = a + ' €'; estVal.textContent = range; }
      else {
        range = a + ' € a ' + b + ' €';
        var mid = document.createElement('i'); mid.textContent = 'a';
        estVal.append(a + ' € ', mid, ' ' + b + ' €');
      }
      detail = parts.join(' e ');
      if (hi <= MIN) detail += ' · aplicado o valor mínimo de 25 € por serviço';
      else if (lo < MIN) detail += ' · inclui o valor mínimo de 25 € por serviço';
    }
    estDetail.textContent = detail;
    $('#miniVal').textContent = range || '—';
    drawFacade(w, d);
    prev = { w: w, d: d };
    $$('.stepper button').forEach(function (btn) {
      var t = btn.dataset.t, n = qty(t);
      btn.disabled = +btn.dataset.d < 0 ? n <= 0 : n >= +inputs[t].dataset.max;
    });
    simSend.setAttribute('aria-disabled', String(!any));
    if (any) {
      var loc = place.value.trim();
      simSend.href = waLink('Olá VITRUS! Fiz uma simulação no site:\n• Janelas: ' + w + '\n• Portas de vidro: ' + d +
        (loc ? '\n• Localidade: ' + loc : '') + '\n• Estimativa indicativa: ' + range +
        '\nPodem confirmar o valor e a disponibilidade?');
      simSend.removeAttribute('tabindex');
    } else {
      simSend.href = WA;
      simSend.setAttribute('tabindex', '-1');
    }
    first = false;
  }
  $$('.stepper button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var t = btn.dataset.t;
      inputs[t].value = Math.max(0, Math.min(+inputs[t].dataset.max, qty(t) + +btn.dataset.d));
      updateSim();
    });
  });
  ['w', 'd'].forEach(function (t) {
    inputs[t].addEventListener('input', function () {
      inputs[t].value = inputs[t].value.replace(/\D/g, '').slice(0, 2);
      if (inputs[t].value !== '') inputs[t].value = qty(t);
      updateSim();
    });
    inputs[t].addEventListener('blur', function () { inputs[t].value = qty(t); });
    inputs[t].addEventListener('focus', function () { inputs[t].select(); });
  });
  place.addEventListener('input', updateSim);
  var small = window.matchMedia('(max-width: 560px)');
  if (small.addEventListener) small.addEventListener('change', updateSim);
  updateSim();

  /* ---------- formulário ---------- */
  var form = $('#quoteForm'), sent = $('#sent');
  var required = [['nome', '#errNome'], ['local', '#errLocal']];
  required.forEach(function (r) {
    form.elements[r[0]].addEventListener('input', function () {
      $(r[1]).hidden = true; this.removeAttribute('aria-invalid');
    });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = null;
    required.forEach(function (r) {
      var f = form.elements[r[0]], empty = !f.value.trim();
      $(r[1]).hidden = !empty;
      if (empty) { f.setAttribute('aria-invalid', 'true'); bad = bad || f; }
    });
    if (bad) { bad.focus(); return; }
    var msg = form.elements.msg.value.trim();
    var url = waLink('Olá VITRUS! Gostaria de pedir um orçamento.\n• Nome: ' + form.elements.nome.value.trim() +
      '\n• Tipo de espaço: ' + form.elements.tipo.value + '\n• Localidade: ' + form.elements.local.value.trim() +
      (msg ? '\n• Pedido: ' + msg : ''));
    $('#sentLink').href = url;
    sent.hidden = false;
    var win = window.open(url, '_blank');
    if (win) win.opener = null; else window.location.href = url;
  });

  /* ---------- botão flutuante e entradas suaves ---------- */
  if (hasIO) {
    var fab = $('#fab'), hide = new Set();
    var fio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) hide.add(e.target); else hide.delete(e.target); });
      fab.classList.toggle('off', hide.size > 0);
    }, { rootMargin: '0px 0px -12% 0px' });
    [$('.hero-text .actions'), $('.quote'), $('.sim-result'), $('#wipe')].forEach(function (el) { fio.observe(el); });

    if (!reduced) {
      var rio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -6% 0px' });
      $$('.wipe-head, .com-head, .ledger li, .homes-head, .plans-head, .sim-head, .proc-text > h2, .contact-head').forEach(function (el) {
        if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add('rv'); rio.observe(el); }
      });
    }
  }
})();
