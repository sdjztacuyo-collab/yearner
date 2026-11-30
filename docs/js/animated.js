/* LAKBAY NORTH COTABATO – animated.js
   Homepage script: image fallback, popups, destination carousel, search. */

(function () {
  'use strict';

  /* ---------- 1. Image fallback (homepage cards) ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.photo img'), function (img) {
    function fail() { img.parentNode.classList.add('img-missing'); }
    img.addEventListener('error', fail);
    if (img.complete && img.naturalWidth === 0) fail();
  });

  /* ---------- 2. Esc closes About / Contact popup ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.querySelector('.panel:target')) location.hash = '#home';
  });

  /* ---------- 2b. Missing destination photos -> "Add photo" box (destination pages) ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.img-card img, .about-photo img'), function (img) {
    var box = img.parentNode;
    function fail() { box.classList.add('is-empty'); }
    img.addEventListener('error', fail);
    if (img.complete && img.naturalWidth === 0) fail();
  });

  /* ---------- 3. Carousel setup (homepage) ---------- */
  var scroller = document.querySelector('.showcase-scroll');
  if (!scroller) return;
  var cards = Array.prototype.slice.call(scroller.querySelectorAll('.show-card'));
  if (!cards.length) return;

  var prevBtn = document.querySelector('.ctrl-prev');
  var nextBtn = document.querySelector('.ctrl-next');
  var dotsBox = document.querySelector('.showcase-dots');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var behavior = reduceMotion ? 'auto' : 'smooth';
  var ticking = false, activeIndex = 0, dots = [];

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  /* helpers */
  /* distance between the centres of two neighbouring cards */
  function stepWidth() {
    return cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : cards[0].offsetWidth;
  }
  function goTo(i) {
    i = clamp(i, 0, cards.length - 1);
    scroller.scrollTo({ left: i * stepWidth(), behavior: behavior });
  }

  /* ---------- 4. Pagination dots ---------- */
  if (dotsBox) {
    cards.forEach(function (card, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Show ' + card.querySelector('.show-name').textContent);
      b.addEventListener('click', function () { goTo(i); });
      dotsBox.appendChild(b); dots.push(b);
    });
    dotsBox.removeAttribute('aria-hidden');
  }

  /* ---------- 5. Card fade / scale while scrolling ---------- */
  /* p = 0 -> card is centred; |p| grows as it moves away (and fades) */
  function update() {
    ticking = false;
    var step = stepWidth() || 1;
    var pos = scroller.scrollLeft / step;
    activeIndex = clamp(Math.round(pos), 0, cards.length - 1);

    cards.forEach(function (card, i) {
      var d = Math.abs(i - pos);
      var opacity = clamp(1 - d * 0.3, 0, 1);
      var scale = clamp(1 - d * 0.1, 0.78, 1);
      if (reduceMotion) { opacity = d > 1.5 ? 0.4 : 1; scale = 1; }
      card.style.setProperty('--o', opacity.toFixed(3));
      card.style.setProperty('--s', scale.toFixed(3));
      card.classList.toggle('is-active', i === activeIndex);
    });
    dots.forEach(function (d, i) { d.classList.toggle('is-on', i === activeIndex); });

    if (prevBtn) prevBtn.disabled = pos <= 0.02;
    if (nextBtn) nextBtn.disabled = pos >= cards.length - 1.02;
  }
  function requestUpdate() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }

  scroller.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  window.addEventListener('load', requestUpdate);

  /* ---------- 6. Prev / next buttons + keyboard ---------- */
  if (prevBtn) prevBtn.addEventListener('click', function () { goTo(activeIndex - 1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { goTo(activeIndex + 1); });
  scroller.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    goTo(activeIndex + (e.key === 'ArrowRight' ? 1 : -1));
  });

  /* ---------- 7. Mouse dragging (touch/pen keep native swipe) ---------- */
  var dragging = false, moved = false, startX = 0, startScroll = 0;

  scroller.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    dragging = true; moved = false;
    startX = e.clientX; startScroll = scroller.scrollLeft;
  });
  window.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 5) { moved = true; scroller.classList.add('is-dragging'); }
    if (moved) { scroller.scrollLeft = startScroll - dx; e.preventDefault(); }
  });
  function endDrag() {
    if (!dragging) return;
    dragging = false;
    if (!moved) return;
    var step = stepWidth() || 1;
    var target = clamp(Math.round(scroller.scrollLeft / step), 0, cards.length - 1) * step;
    scroller.classList.remove('is-dragging');
    scroller.scrollTo({ left: target, behavior: behavior });
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  scroller.addEventListener('dragstart', function (e) { e.preventDefault(); });

  /* ---------- 8. Click side card -> centre it ---------- */
  cards.forEach(function (card, i) {
    card.addEventListener('click', function () { if (i !== activeIndex) goTo(i); });
  });

  /* ---------- 9. Popular Destinations links ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.popular a'), function (link) {
    link.addEventListener('click', function (e) {
      var card = document.getElementById(link.getAttribute('href').slice(1));
      if (!card) return;
      e.preventDefault();
      goTo(cards.indexOf(card));
    });
  });

  /* ---------- 10. Search -> centre first matching destination ---------- */
  var form = document.getElementById('search');
  if (form) {
    var input = form.querySelector('input');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = input.value.trim().toLowerCase();
      if (!q) return;
      var hit = cards.filter(function (c) { return c.textContent.toLowerCase().indexOf(q) > -1; })[0];
      if (hit) {
        goTo(cards.indexOf(hit));
        hit.classList.remove('is-found'); void hit.offsetWidth; hit.classList.add('is-found');
      } else {
        input.setCustomValidity('No matching destination found.');
        input.reportValidity();
      }
    });
    input.addEventListener('input', function () { input.setCustomValidity(''); });
  }

  /* first render */
  update();
})();