'use strict';
/*
 * Myanglish -> Burmese Unicode
 * Pipeline: Burglish IME (romanized -> Zawgyi, loaded at runtime from
 * burglish.my-mm.org; closed source, not copied) -> Rabbit.zg2uni
 * (Zawgyi -> Unicode, WTFPL, loaded via CDN).
 */
(function () {
  var BURGLISH_BASE = 'https://burglish.my-mm.org/latest/trunk/web/';
  var input = document.getElementById('myanglish');
  var output = document.getElementById('unicode');
  var status = document.getElementById('status');
  var copyStatus = document.getElementById('copy-status');
  var lastValue = null;
  var MAX_LOAD_ATTEMPTS = 4;
  var engineReady = false;
  var pollingStarted = false;

  function convert() {
    // The IME rewrites the textarea; always re-fetch it.
    var ta = document.getElementById('myanglish');
    if (!ta) return;
    if (ta.value === lastValue) return;
    lastValue = ta.value;
    if (!ta.value) { output.value = ''; return; }
    if (window.Rabbit && typeof window.Rabbit.zg2uni === 'function') {
      output.value = window.Rabbit.zg2uni(ta.value);
    } else {
      output.value = ta.value;
      status.textContent = 'Rabbit Converter failed to load — showing Zawgyi text as-is.';
    }
  }

  function startPolling() {
    if (pollingStarted) return;
    pollingStarted = true;
    // IME inserts text programmatically, so 'input' events are not reliable.
    setInterval(convert, 250);
    document.addEventListener('keyup', convert);
    document.addEventListener('click', function () { setTimeout(convert, 50); });
  }

  function showLoadFailure(message) {
    status.textContent = message + ' ';
    var retry = document.createElement('button');
    retry.type = 'button';
    retry.id = 'burglish-retry';
    retry.className = 'btn';
    retry.textContent = 'Retry';
    retry.addEventListener('click', function () { loadBurglish(1, true); });
    status.appendChild(retry);
  }

  function initEngine() {
    if (engineReady) return;
    // hH(modules, callback, baseUrl) is Burglish's own loader from basic.js.
    window.hH('lib,burglish,burmese,syllable', function () {
      if (engineReady) return;
      engineReady = true;
      window.gZ({ id: 'myanglish', N_: true, self: true, KY: false, rows: 5 });
      status.textContent = 'Burglish v' + (window.gv || '') +
        ' ready. Type a syllable, then Enter to accept the top candidate ' +
        '(Space cycles candidates, number keys pick one).';
      startPolling();
      convert();
    }, BURGLISH_BASE);
    // If the engine modules never arrive, say so instead of spinning forever.
    // Retry re-runs the whole load (fresh basic.js, then hH again).
    setTimeout(function () {
      if (!engineReady) {
        showLoadFailure('Burglish engine did not load from burglish.my-mm.org. ' +
          'Check your connection, or use the original test area.');
      }
    }, 10000);
  }

  // Load basic.js dynamically with retries: a single failed/blocked request
  // (adblock, flaky network, stale cache) should not kill the app.
  function loadBurglish(attempt, forceReload) {
    if (engineReady) return;
    if (typeof window.hH === 'function' && attempt === 1 && !forceReload) { initEngine(); return; }
    status.textContent = 'Loading Burglish engine…' +
      (attempt > 1 ? ' (attempt ' + attempt + ' of ' + MAX_LOAD_ATTEMPTS + ')' : '');
    var settled = false;
    var script = document.createElement('script');
    // Cache-bust retries so a cached failure/partial file is not reused.
    script.src = BURGLISH_BASE + 'basic.js' +
      (attempt > 1 || forceReload ? '?retry=' + attempt + '&t=' + Date.now() : '');
    function fail() {
      if (settled) return;
      settled = true;
      if (attempt < MAX_LOAD_ATTEMPTS) {
        setTimeout(function () { loadBurglish(attempt + 1); }, 800 * attempt);
      } else {
        showLoadFailure('Burglish loader failed. Check your connection, ' +
          'or use the original test area.');
      }
    }
    script.onload = function () {
      if (settled) return;
      if (typeof window.hH === 'function') { settled = true; initEngine(); }
      else fail();
    };
    script.onerror = fail;
    // A hung request may fire neither onload nor onerror.
    setTimeout(fail, 8000);
    document.head.appendChild(script);
  }

  function initBurglish() { loadBurglish(1); }

  // Simulate real typing so the IME converts the example, syllable by syllable,
  // committing the top candidate with Enter after each syllable.
  function typeIntoIme(text) {
    var ta = document.getElementById('myanglish');
    if (!ta || typeof window.gZ !== 'function') return;
    ta.focus();
    ta.value = '';
    lastValue = null;
    ta.selectionStart = ta.selectionEnd = 0;
    var words = text.split(/\s+/);
    words.forEach(function (word) {
      word.split('').forEach(function (ch) { pressKey(ta, ch); });
      pressKey(ta, '\n'); // Enter: commit top candidate
    });
    convert();
  }

  function pressKey(ta, ch) {
    var code = ch === '\n' ? 13 : ch.toUpperCase().charCodeAt(0);
    function mk(type) {
      var e = new KeyboardEvent(type, { bubbles: true, cancelable: true });
      Object.defineProperty(e, 'keyCode', { value: type === 'keypress' ? 0 : code });
      Object.defineProperty(e, 'charCode', { value: type === 'keypress' ? ch.charCodeAt(0) : 0 });
      Object.defineProperty(e, 'which', { value: code });
      return e;
    }
    var kd = mk('keydown');
    ta.dispatchEvent(kd);
    if (!kd.defaultPrevented && ch !== '\n') {
      var kp = mk('keypress');
      ta.dispatchEvent(kp);
      if (!kp.defaultPrevented) {
        // Synthetic events don't insert text; do what the browser would do.
        var s = ta.selectionStart == null ? ta.value.length : ta.selectionStart;
        var en = ta.selectionEnd == null ? s : ta.selectionEnd;
        ta.value = ta.value.slice(0, s) + ch + ta.value.slice(en);
        ta.selectionStart = ta.selectionEnd = s + 1;
      }
    }
    ta.dispatchEvent(mk('keyup'));
  }

  document.querySelectorAll('.chip').forEach(function (chip) {
    chip.addEventListener('click', function () { typeIntoIme(chip.dataset.type); });
  });

  document.getElementById('copy').addEventListener('click', function () {
    if (!output.value) { copyStatus.textContent = 'Nothing to copy yet.'; return; }
    function done() { copyStatus.textContent = 'Copied Unicode text.'; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(output.value).then(done, function () {
        output.select(); document.execCommand('copy'); done();
      });
    } else {
      output.select(); document.execCommand('copy'); done();
    }
  });

  document.getElementById('clear').addEventListener('click', function () {
    var ta = document.getElementById('myanglish');
    if (ta) { ta.value = ''; ta.focus(); }
    output.value = '';
    lastValue = '';
    copyStatus.textContent = '';
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBurglish);
  } else {
    initBurglish();
  }
})();
