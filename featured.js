// The Family Triforce: its own spot at the top of the home screen, and the ?play=family-triforce link used by the booklet.
(function() {
  var shelves = document.getElementById('gr-shelves'), grid = document.querySelector('#systems .systems-grid');
  if (!grid) return;
  var TITLE = 'The Family Triforce';
  function play() {
    var g = GAMES.snes.filter(function(x) { return x.title === TITLE; })[0];
    if (g) { currentSystem = 'snes'; openGame(g); }
  }
  var fonts = document.createElement('link'); fonts.rel = 'stylesheet';
  fonts.href = 'https://fonts.googleapis.com/css2?family=Alegreya:wght@500&family=Josefin+Sans:wght@700&display=swap';
  document.head.appendChild(fonts);

  var box = document.createElement('section'); box.id = 'tf-feature'; box.setAttribute('aria-label', TITLE);
  box.innerHTML =
    '<img src="icons/boxart/snes/the-family-triforce-cover.jpg?v=4.8.0" width="840" height="596" alt="The Family Triforce box art">' +
    '<div><h2>We made a Super Nintendo game about us.</h2>' +
    '<p>Somebody broke Grandma\u2019s window, and the whole family has to help put it back together. It came with a booklet, like they used to.</p>' +
    '<div class="tf-go"><button type="button" class="tf-btn tf-play">Play the game</button><a class="tf-btn alt" href="family-triforce/">Read the booklet</a></div></div>';
  (shelves || grid).parentNode.insertBefore(box, shelves || grid);
  box.querySelector('.tf-play').onclick = play;

  // index.html?play=family-triforce goes straight to the game, after the password if that is still needed
  if (new URLSearchParams(location.search).get('play') === 'family-triforce') {
    var go = function() { history.replaceState(null, '', location.pathname); play(); };
    if (ssGet('loggedIn') === 'yes') go();
    else { var base = showScreen, waiting = true; window.showScreen = showScreen = function(id) { base(id); if (waiting && id === 'systems') { waiting = false; go(); } }; }
  }
})();
