// host.js — loaded by every demo page BEFORE the Emscripten script. Defines window.Module and wires the
// UI (status, errors, pause, fullscreen, resize, pointer, CLI) plus the postMessage protocol with the portfolio.
// No inline script / eval is used so the page can run under a strict CSP.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var body = document.body;
  var slug = body.dataset.slug;
  var mode = body.dataset.mode;
  var cliExport = body.dataset.cliExport || '';
  var inFrame = window.parent !== window;
  var parentOrigin = '*';
  try { parentOrigin = new URL(document.referrer).origin; } catch (e) { /* no referrer */ }
  if (parentOrigin === 'null') parentOrigin = '*';

  var stage = $('stage'), canvas = $('canvas'), statusEl = $('status'), progress = $('progress');
  var errorBox = $('error'), errorText = $('error-text'), unsupported = $('unsupported');
  var btnPause = $('btn-pause'), btnFs = $('btn-fullscreen'), logEl = $('console');
  var ready = false, failed = false, paused = false;

  function post(type, extra) {
    if (!inFrame) return;
    var msg = { source: 'portfolio-demo', slug: slug, type: type };
    for (var k in extra) msg[k] = extra[k];
    window.parent.postMessage(msg, parentOrigin);
  }
  function setState(s) { stage.dataset.state = s; }
  function mod(name) { return typeof window.Module[name] === 'function' ? window.Module[name] : null; }

  // ---- capability checks -------------------------------------------------------------------------------
  function wasmSupported() {
    try {
      return typeof WebAssembly === 'object' &&
        new WebAssembly.Module(Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0)) instanceof WebAssembly.Module;
    } catch (e) { return false; }
  }
  function webglSupported() {
    try {
      var c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch (e) { return false; }
  }
  function showUnsupported(reason) {
    failed = true; setState('unsupported');
    $('overlay').hidden = true;
    $('unsupported-text').textContent = reason;
    var fb = body.dataset.fallback;
    if (fb) { var img = $('fallback'); img.src = fb; img.hidden = false; }
    btnPause.disabled = true;
    post('unsupported', { reason: reason });
  }
  function fail(message) {
    if (failed) return;
    failed = true; setState('error');
    $('overlay').hidden = true;
    errorText.textContent = message;
    errorBox.hidden = false;
    post('error', { message: message });
  }
  function markReady() {
    if (ready || failed) return;
    ready = true; setState('running');
    $('overlay').hidden = true;
    var inp = $('cli-input'); if (inp && mode === 'console') { inp.disabled = false; inp.focus({ preventScroll: true }); }
    post('ready', {});
  }

  // ---- Module ------------------------------------------------------------------------------------------
  function appendLog(text) {
    if (!logEl) return;
    logEl.appendChild(document.createTextNode(text + '\n'));   // textContent only: never innerHTML
    while (logEl.childNodes.length > 2000) logEl.removeChild(logEl.firstChild);
    logEl.scrollTop = logEl.scrollHeight;
  }
  var Module = window.Module = {
    canvas: canvas,
    print: function () { var t = Array.prototype.join.call(arguments, ' '); if (mode === 'console') appendLog(t); else console.log(t); },
    printErr: function () { var t = Array.prototype.join.call(arguments, ' '); if (mode === 'console') appendLog('! ' + t); else console.warn(t); },
    setStatus: function (text) {
      if (!text) { statusEl.textContent = 'Starting…'; progress.hidden = true; return; }
      var m = /([^(]+)\((\d+(?:\.\d+)?)\/(\d+)\)/.exec(text);
      if (m) { progress.hidden = false; progress.max = +m[3]; progress.value = +m[2]; statusEl.textContent = m[1].trim() + '…'; }
      else { progress.hidden = true; statusEl.textContent = text; }
    },
    onAbort: function (what) { fail('The program stopped unexpectedly' + (what ? ': ' + what : '.')); },
    preRun: [function () { resizeCanvas(); }],
    postRun: [function () { markReady(); }]
  };

  // ---- resizing ----------------------------------------------------------------------------------------
  function resizeCanvas() {
    if (mode !== 'canvas') return;
    var r = stage.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      var f = mod('_demo_resize'); if (f) f(w, h);
    }
  }
  if ('ResizeObserver' in window) new ResizeObserver(resizeCanvas).observe(stage);
  window.addEventListener('resize', resizeCanvas);

  // ---- pointer (mouse / touch / pen unified) -----------------------------------------------------------
  function toCanvas(e) {
    var r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height];
  }
  function sendPointer(e, pressed) {
    var f = mod('_demo_pointer'); if (!f) return;
    var p = toCanvas(e); f(p[0], p[1], pressed ? 1 : 0);
  }
  if (mode === 'canvas') {
    canvas.addEventListener('pointerdown', function (e) {
      if (!e.isPrimary) return;
      canvas.focus({ preventScroll: true });
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      sendPointer(e, true);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!e.isPrimary) return;
      if (e.pointerType === 'mouse' || e.buttons) sendPointer(e, (e.buttons & 1) === 1);
    });
    var up = function (e) { if (e.isPrimary) sendPointer(e, false); };
    canvas.addEventListener('pointerup', function (e) { up(e); if (e.pointerType !== 'mouse') { var f = mod('_demo_pointer'); if (f) f(-1, -1, 0); } });
    canvas.addEventListener('pointercancel', function () { var f = mod('_demo_pointer'); if (f) f(-1, -1, 0); });
    canvas.addEventListener('pointerleave', function () { var f = mod('_demo_pointer'); if (f) f(-1, -1, 0); });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fail('The graphics context was lost. Reload the demo.'); });
    // Keyboard trap escape hatch: Esc moves focus to the toolbar.
    canvas.addEventListener('keydown', function (e) { if (e.key === 'Escape') { btnPause.focus(); e.preventDefault(); } });
  }

  // ---- toolbar -----------------------------------------------------------------------------------------
  function setPaused(p) {
    paused = p; btnPause.setAttribute('aria-pressed', String(p)); btnPause.textContent = p ? 'Resume' : 'Pause';
    var f = mod('_demo_set_paused'); if (f) f(p ? 1 : 0);
    post('paused', { value: p });
  }
  btnPause.addEventListener('click', function () { setPaused(!paused); });
  if (mode === 'console') btnPause.hidden = true;

  var fsTarget = stage, fsOk = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  if (fsOk && mode === 'canvas') {
    btnFs.hidden = false;
    btnFs.addEventListener('click', function () {
      if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
      else { (fsTarget.requestFullscreen || fsTarget.webkitRequestFullscreen).call(fsTarget); }
    });
  }

  (body.dataset.actions || '').split('|').forEach(function (part) {
    var i = part.lastIndexOf('='); if (i < 1) return;
    var label = part.slice(0, i), id = parseInt(part.slice(i + 1), 10);
    if (isNaN(id)) return;
    var b = document.createElement('button'); b.type = 'button'; b.textContent = label;
    b.addEventListener('click', function () { var f = mod('_demo_action'); if (f) f(id); canvas.focus({ preventScroll: true }); });
    $('actions').appendChild(b);
  });

  $('retry').addEventListener('click', function () { location.reload(); });

  // ---- CLI mode ----------------------------------------------------------------------------------------
  if (mode === 'console') {
    var form = $('cli-form'), input = $('cli-input'), btnRun = $('cli-run'), history = [], hpos = 0;
    function submitLine() {
      var line = input.value; if (!line.trim()) return;
      history.push(line); hpos = history.length; input.value = '';
      appendLog('> ' + line);
      if (line.trim() === 'clear') { logEl.textContent = ''; return; }
      try { appendLog(Module.ccall(cliExport, 'string', ['string'], [line])); }
      catch (err) { appendLog('! ' + (err && err.message ? err.message : err)); }
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); submitLine(); });
    if (btnRun) btnRun.addEventListener('click', function (e) { e.preventDefault(); submitLine(); input.focus({ preventScroll: true }); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); submitLine(); }
      else if (e.key === 'ArrowUp' && hpos > 0) { input.value = history[--hpos]; e.preventDefault(); }
      else if (e.key === 'ArrowDown') { hpos = Math.min(hpos + 1, history.length); input.value = history[hpos] || ''; e.preventDefault(); }
    });
    $('hint').textContent = 'Type an expression and press Enter. ↑/↓ recalls history, "help" lists commands.';
  } else {
    $('hint').textContent = 'Click or tap the canvas to focus it. Press Esc to move focus back to the controls.';
  }

  // ---- parent protocol ---------------------------------------------------------------------------------
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent || !e.data || e.data.source !== 'portfolio-host') return;
    if (e.data.type === 'pause' && !paused) setPaused(true);
    else if (e.data.type === 'resume' && paused) setPaused(false);
  });

  // ---- failures ----------------------------------------------------------------------------------------
  window.addEventListener('error', function (e) {
    if (e.target && e.target.tagName === 'SCRIPT') fail('Could not load ' + (e.target.src || 'a script').split('/').pop() + '.');
  }, true);
  window.addEventListener('unhandledrejection', function (e) { fail('Unexpected error: ' + (e.reason && e.reason.message || e.reason)); });

  // ---- start -------------------------------------------------------------------------------------------
  if (!wasmSupported()) {
    showUnsupported('This browser cannot run WebAssembly, or has it disabled.');
    Module.noInitialRun = true; Module.instantiateWasm = function () { return {}; };
  } else if (body.dataset.requiresWebgl === '1' && !webglSupported()) {
    showUnsupported('This demo needs WebGL, which is unavailable in this browser.');
    Module.instantiateWasm = function () { return {}; };
  }
})();
