// The Family Triforce: a Christmas present on the home screen, and the ?play=family-triforce link used by the booklet.
(function() {
  var shelves = document.getElementById('gr-shelves'), grid = document.querySelector('#systems .systems-grid');
  if (!grid) return;
  var KEY = 'grFamilyTriforceOpened', TITLE = 'The Family Triforce';
  function play() {
    var g = GAMES.snes.filter(function(x) { return x.title === TITLE; })[0];
    if (g) { currentSystem = 'snes'; openGame(g); }
  }
  var fonts = document.createElement('link'); fonts.rel = 'stylesheet';
  fonts.href = 'https://fonts.googleapis.com/css2?family=Alegreya:wght@500&family=Josefin+Sans:wght@700&display=swap';
  document.head.appendChild(fonts);

  var box = document.createElement('section'); box.id = 'tf-gift'; box.setAttribute('aria-label', TITLE);
  box.innerHTML =
    '<div class="tf-in"><img src="' + 'icons/boxart/snes/the-family-triforce-cover.jpg?v=4.8.0' + '" width="840" height="596" alt="The Family Triforce box art">' +
    '<div><h2>We made a Super Nintendo game about us.</h2>' +
    '<p>Somebody broke Grandma\u2019s window, and the whole family has to help put it back together. It came with a booklet, like they used to.</p>' +
    '<div class="tf-go"><button type="button" class="tf-btn tf-play">Play the game</button><a class="tf-btn alt" href="family-triforce/">Read the booklet</a></div>' +
    '<button type="button" class="tf-again">Wrap it up again</button></div></div>' +
    '<button type="button" class="tf-wrap" aria-label="A present for the whole family, from Gregory. Open it.">' +
    '<svg class="tf-bow" viewBox="0 0 330 200" aria-hidden="true"><g stroke="#7c0a1a" stroke-width="3" stroke-linejoin="round">' +
    '<path d="M150 104 92 190l34-6 14 14 38-84Z" fill="#c81c34"/><path d="M180 104l58 86-34-6-14 14-38-84Z" fill="#b3142a"/>' +
    '<path d="M165 100C130 34 62 2 26 22S14 118 48 130s84-6 117-30Z" fill="#e62a40"/><path d="M165 100C200 34 268 2 304 22s12 96-22 108-84-6-117-30Z" fill="#e62a40"/>' +
    '<path d="M165 100C128 66 82 50 58 62s-10 46 14 48 64-2 93-10Z" fill="#9c0f22"/><path d="M165 100c37-34 83-50 107-38s10 46-14 48-64-2-93-10Z" fill="#9c0f22"/>' +
    '<rect x="139" y="74" width="52" height="54" rx="15" fill="#f04a5a"/></g><path d="M36 34c22-14 60 0 90 28M294 34c-22-14-60 0-90 28M150 84c8-5 22-5 30 0" fill="none" stroke="#ff9aa4" stroke-width="5" stroke-linecap="round"/></svg>' +
    '<span class="tf-tag">To: the whole family<br>From: Gregory<b>Open me</b></span></button>';
  (shelves || grid).parentNode.insertBefore(box, shelves || grid);
  var wrap = box.querySelector('.tf-wrap'), playBtn = box.querySelector('.tf-play');

  function open() {
    var W = box.clientWidth, H = box.clientHeight, calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.classList.remove('closed'); lsSet(KEY, 'yes');
    playBtn.focus({ preventScroll: true });
    if (calm || !box.animate) return;
    // the paper bursts into triangles of glass
    var cols = W < 600 ? 4 : 8, rows = W < 600 ? 5 : 4, cw = W / cols, ch = H / rows, shapes = ['0 0,100% 0,0 100%', '100% 0,100% 100%,0 100%'];
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) for (var k = 0; k < 2; k++) {
      var s = document.createElement('i'), dx = (x + 0.35 + k * 0.3) * cw - W / 2, dy = (y + 0.35 + k * 0.3) * ch - H / 2;
      s.className = 'tf-shard';
      s.style.cssText = 'left:' + x * cw + 'px;top:' + y * ch + 'px;width:' + (cw + 1) + 'px;height:' + (ch + 1) + 'px;clip-path:polygon(' + shapes[k] + ');background:url(family-triforce/img/paper.svg) ' + (-x * cw) + 'px ' + (-y * ch) + 'px/630px';
      box.appendChild(s);
      var a = s.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 40) + 'px) rotate(' + (dx > 0 ? 50 : -50) + 'deg)', opacity: 1, offset: 0.4 },
        { transform: 'translate(' + dx * 1.3 + 'px,' + (dy + H * 0.9) + 'px) rotate(' + (dx > 0 ? 220 : -220) + 'deg) scale(.6)', opacity: 0 }],
        { duration: 1000 + Math.random() * 500, delay: Math.hypot(dx, dy) * 0.35, easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'both' });
      a.onfinish = (function(el) { return function() { el.remove(); }; })(s);
    }
    box.querySelector('.tf-in img').animate([{ transform: 'scale(.82)' }, { transform: 'scale(1.03)', offset: 0.7 }, { transform: 'none' }], { duration: 900, easing: 'ease-out' });
  }
  if (lsGet(KEY) !== 'yes') box.classList.add('closed');
  wrap.onclick = open;
  playBtn.onclick = play;
  box.querySelector('.tf-again').onclick = function() { lsSet(KEY, 'no'); box.classList.add('closed'); wrap.focus({ preventScroll: true }); };

  // index.html?play=family-triforce goes straight to the game, after the password if that is still needed
  if (new URLSearchParams(location.search).get('play') === 'family-triforce') {
    var go = function() { history.replaceState(null, '', location.pathname); lsSet(KEY, 'yes'); box.classList.remove('closed'); play(); };
    if (ssGet('loggedIn') === 'yes') go();
    else { var base = showScreen, waiting = true; window.showScreen = showScreen = function(id) { base(id); if (waiting && id === 'systems') { waiting = false; go(); } }; }
  }
})();
