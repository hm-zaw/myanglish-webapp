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
    // IME inserts text programmatically, so 'input' events are not reliable.
    setInterval(convert, 250);
    document.addEventListener('keyup', convert);
    document.addEventListener('click', function () { setTimeout(convert, 50); });
  }

  function initBurglish() {
    if (typeof window.hH !== 'function') {
      status.textContent = 'Burglish loader failed. Check your connection, or use the original test area.';
      return;
    }
    // hH(modules, callback, baseUrl) is Burglish's own loader from basic.js.
    window.hH('lib,burglish,burmese,syllable', function () {
      window.gZ({ id: 'myanglish', N_: true, self: true, KY: false, rows: 5 });
      status.textContent = 'Burglish v' + (window.gv || '') +
        ' ready. Type a syllable, then Enter to accept the top candidate ' +
        '(Space cycles candidates, number keys pick one).';
      startPolling();
      convert();
    }, BURGLISH_BASE);
    // If the engine scripts never arrive, say so instead of spinning forever.
    setTimeout(function () {
      if (typeof window.gZ !== 'function') {
        status.textContent = 'Burglish engine did not load from burglish.my-mm.org. ' +
          'Check your connection and reload.';
      }
    }, 10000);
  }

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
