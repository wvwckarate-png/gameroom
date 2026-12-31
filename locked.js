// Locked games: the file on the site is encrypted (AES-GCM) and only opens with the 4-digit family code, typed once per device.
// Made by ocarina-family-randomizer/lock-game.js. A locked game has  locked: "name"  in GAMES and lives in locked/name.lock
(function() {
  var DB = 'grLocked', keyInfo = null;
  function bytes(b64) { return Uint8Array.from(atob(b64), function(c) { return c.charCodeAt(0); }); }
  function store(mode, fn) {      // remembers the unlocked key on this device; the key cannot be read back out of it
    return new Promise(function(res, rej) {
      var o = indexedDB.open(DB, 1);
      o.onupgradeneeded = function() { o.result.createObjectStore('keys'); };
      o.onerror = function() { rej(o.error); };
      o.onsuccess = function() { var t = o.result.transaction('keys', mode), r = fn(t.objectStore('keys')); t.oncomplete = function() { o.result.close(); res(r.result); }; t.onerror = function() { rej(t.error); }; };
    });
  }
  function unseal(key, buf) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.subarray(0, 12) }, key, buf.subarray(12)); }
  function info() {
    if (keyInfo) return Promise.resolve(keyInfo);
    return fetch('locked/key.json', { cache: 'no-cache' }).then(function(r) { if (!r.ok) throw new Error('net'); return r.json(); }).then(function(k) { return (keyInfo = k); });
  }
  function works(key) { return info().then(function(k) { return unseal(key, bytes(k.check)); }); }
  function makeKey(pass) {
    var clean = pass.replace(/\D/g, '');
    return info().then(function(k) {
      return crypto.subtle.importKey('raw', new TextEncoder().encode(clean), 'PBKDF2', false, ['deriveKey']).then(function(m) {
        return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(k.salt), iterations: k.iterations }, m, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      });
    });
  }

  var box = document.createElement('div'); box.className = 'gr-modal'; box.id = 'locked-modal';
  box.innerHTML = '<form class="gr-box"><h2>FAMILY ONLY</h2><p id="locked-text"></p>' +
    '<div id="locked-ask"><label for="locked-pass" style="display:block;margin-bottom:8px;">Family code (4 numbers)</label>' +
    '<input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" id="locked-pass" autocomplete="off" autocapitalize="none" spellcheck="false" style="width:100%;box-sizing:border-box;background:#0d0d0d;border:2px solid #444;border-radius:6px;color:#fff;font-size:28px;letter-spacing:12px;text-align:center;padding:12px;"></div>' +
    '<p id="locked-msg" role="status" style="min-height:22px;margin:12px 0;"></p>' +
    '<div class="gr-actions"><button type="submit" class="gr-btn" id="locked-go">UNLOCK</button><button type="button" class="gr-btn ghost" id="locked-cancel">CANCEL</button></div></form>';
  document.body.appendChild(box);
  var $ = function(id) { return document.getElementById(id); }, job = 0;
  function say(t, bad) { $('locked-msg').textContent = t; $('locked-msg').style.color = bad ? '#ff7b80' : '#ffdc00'; }
  function close() { job++; box.classList.remove('active'); }
  $('locked-cancel').onclick = close;
  $('locked-pass').oninput = function() { if (/^\d{4}$/.test(this.value)) box.querySelector('form').requestSubmit(); };     // the fourth number opens it

  function download(url, mine) {
    return fetch(url).then(function(r) {
      if (!r.ok) throw new Error('net');
      var total = +r.headers.get('content-length') || 0, got = 0, parts = [];
      if (!r.body || !r.body.getReader) return r.arrayBuffer().then(function(b) { return new Uint8Array(b); });
      var rd = r.body.getReader();
      return (function next() {
        return rd.read().then(function(x) {
          if (job !== mine) { rd.cancel(); throw new Error('stop'); }
          if (x.done) { var all = new Uint8Array(got), at = 0; parts.forEach(function(p) { all.set(p, at); at += p.length; }); return all; }
          parts.push(x.value); got += x.value.length;
          say('LOADING ' + (total ? Math.min(100, Math.floor(got / total * 100)) + '%' : Math.floor(got / 1048576) + ' MB'));
          return next();
        });
      })();
    });
  }
  function start(game, sys, key, mine) {
    $('locked-ask').style.display = 'none'; $('locked-go').style.display = 'none';
    $('locked-text').textContent = game.title;
    say('LOADING...');
    return download('locked/' + game.locked + '.lock?v=' + (game.lockVersion || 1), mine).then(function(buf) { say('OPENING...'); return unseal(key, buf); }).then(function(rom) {
      if (job !== mine) return;
      close();
      currentSystem = sys;
      var ready = {}; for (var k in game) ready[k] = game[k];
      ready.url = URL.createObjectURL(new Blob([rom]));
      base(ready);
    });
  }
  function failed(e) { if (e && e.message === 'stop') return; $('locked-go').style.display = 'none'; say('COULD NOT LOAD THE GAME. CHECK THE INTERNET AND TRY AGAIN.', true); }

  var base = openGame;
  window.openGame = openGame = function(game) {
    if (!game.locked || isOverLimit()) return base(game);
    var sys = currentSystem, mine = ++job;
    $('locked-text').textContent = game.title; $('locked-ask').style.display = 'none'; $('locked-go').style.display = 'none'; say('');
    box.classList.add('active');
    if (!(window.crypto && crypto.subtle)) { say('THIS BROWSER CANNOT OPEN LOCKED GAMES.', true); return; }
    store('readonly', function(s) { return s.get('family'); }).catch(function() { return null; }).then(function(key) {
      return key ? works(key).then(function() { return key; }, function(e) { if (e && e.name === 'OperationError') return null; throw e; }) : null;
    }).then(function(key) {
      if (job !== mine) return;
      if (key) return start(game, sys, key, mine);
      $('locked-text').textContent = 'This one is just for us. Type the family code once and this device will remember it.';
      $('locked-ask').style.display = ''; $('locked-go').style.display = ''; $('locked-go').disabled = false; $('locked-pass').value = ''; $('locked-pass').focus();
      box.querySelector('form').onsubmit = function(ev) {
        ev.preventDefault();
        if ($('locked-go').disabled) return;
        if (!/^\d{4}$/.test($('locked-pass').value.trim())) { say('THE CODE IS 4 NUMBERS.', true); return; }
        $('locked-go').disabled = true; say('CHECKING...');
        var k;
        makeKey($('locked-pass').value).then(function(x) { k = x; return works(k); }).then(function() {
          if (job !== mine) return;
          return store('readwrite', function(s) { return s.put(k, 'family'); }).catch(function() {}).then(function() { return start(game, sys, k, mine); });
        }).catch(function(e) {
          if (e && e.name === 'OperationError') { $('locked-go').disabled = false; $('locked-pass').value = ''; $('locked-pass').focus(); say('THAT IS NOT IT. TRY AGAIN.', true); }
          else failed(e);
        });
      };
    }).catch(failed);
  };
})();
