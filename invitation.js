const scenes = [...document.querySelectorAll('.scene')];
const markers = [...document.querySelectorAll('.progress a')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const camera = document.querySelector('.camera');
const panorama = document.querySelector('.panorama');
const couple = document.querySelector('.couple');
const olive = document.querySelector('.olive');
const hill = document.querySelector('.hill');
const lights = document.querySelector('.lights');
const town = document.querySelector('.town');
const garden = document.querySelector('.garden');
const balcony = document.querySelector('.balcony');
const table = document.querySelector('.table');
const flock = document.querySelector('.flock');
const shade = document.querySelector('.shade');
const haze = document.querySelector('.haze');
const root = document.documentElement;
const pages = document.querySelector('main');
const viewport = window.visualViewport;
const mobile = matchMedia('(pointer: coarse), (max-width: 700px), (max-height: 540px)');
let active = -1;

function selectScene(index) {
  if (active === index) return;
  active = index;
  root.classList.toggle('looking-up', index === last);
  // Let a return swipe pass several scenes. Restore single stops at the start.
  if (index === last) root.classList.add('returning');
  if (!mobile.matches && index === 0) root.classList.remove('returning');
  scenes.forEach((scene, i) => {
    scene.inert = i !== index;
    if (i === index) markers[i].setAttribute('aria-current', 'location');
    else markers[i].removeAttribute('aria-current');
  });
}

document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey ||
      event.target.closest('input, textarea, select, [contenteditable]')) return;
  const keys = {
    ArrowDown: active + 1, PageDown: active + 1,
    ArrowUp: active - 1, PageUp: active - 1,
    Home: 0, End: scenes.length - 1
  };
  if (event.key in keys) {
    event.preventDefault();
    scenes[keys[event.key]]?.parentElement.scrollIntoView();
  }
});

// Use the browser's scroll timeline for the painting and the text together.
// One unit is the distance between two consecutive snap points (100svh).
const last = scenes.length - 1;
const smooth = 'cubic-bezier(.33333, 0, .66667, 1)';
const tracks = [];
let timeline, step, frame;

function track(element, stops) {
  if (mobile.matches) {
    // At every snap point the artwork is either resting or at an explicit key.
    const poses = scenes.map((_, i) => {
      const next = stops.find(([at]) => at >= i);
      return (next || stops[stops.length - 1])[1];
    });
    tracks.push({ element, poses });
    return;
  }
  const keys = stops.map(([position, values]) => ({
    ...values, offset: position / last, easing: smooth
  }));
  // Hold the first and last poses outside the transition, in either direction.
  if (keys[0].offset > 0) keys.unshift({ ...keys[0], offset: 0 });
  if (keys[keys.length - 1].offset < 1) keys.push({ ...keys[keys.length - 1], offset: 1 });
  const animation = element.animate(keys, timeline
    ? { timeline, rangeEnd: `${last * 100}svh`, fill: 'both' }
    : { duration: last * 1000, fill: 'both' });
  if (!timeline) animation.pause();
  tracks.push({ animation, start: stops[0][0], end: stops[stops.length - 1][0] });
  if (timeline && animation.timeline !== timeline) throw new Error('Unsupported scroll timeline');
}

function fade(element, stops) {
  track(element, stops.map(([at, opacity]) => [at, { opacity }]));
}

function layer(element, stops, x, y, angle = 0, depth = 0) {
  track(element, stops.map(([at, opacity, scale = 1]) => {
    const rest = 1 - opacity;
    const transform = `perspective(1200px) translate3d(${rest * x}%, ${rest * y}%, ${rest * depth}px) rotate(${rest * angle}deg) scale(${scale})`;
    return [at, { opacity, transform }];
  }));
}

function buildTracks() {
  scenes.forEach((scene, index) => {
    const offsets = index === last ? [-.29, -.02, 0]
      : [-.57, -.06, 0, .06, .57].filter(d => index + d >= 0 && index + d <= last);
    track(scene, offsets.map(d => [index + d, {
      opacity: Math.abs(d) > .06 ? 0 : 1,
      transform: `translate3d(0, ${-d * 16}%, 0)`
    }]));
    const card = scene.querySelector('.card');
    if (card) track(card, offsets.map(d => [index + d, { transform: `rotateX(${-d * 18}deg)` }]));
  });

  if (!reducedMotion.matches) {
    track(panorama, scenes.map((_, i) => [i, { transform: `scale(${1 + .022 * (last - i)})` }]));
  }
  track(camera, [[6.35, { transform: 'translateY(0%)' }], [7, { transform: 'translateY(100%)' }]]);
  fade(flock, [[.28, .8], [1, 0]]);
  fade(shade, [[1.3, 0], [2, 1], [2.7, 0]]);
  fade(haze, [[5.1, 0], [5.93, 1], [6, 1], [6.26, 0]]);
  layer(couple, [[0, 1], [.74, 0]], 0, 29, 0, 160);
  layer(olive, [[1.17, 0], [1.98, 1], [2.18, 1], [3, 1, .84], [4, 1, .91],
    [4.71, 1], [6.35, 1], [7, 0]], -12, -60, -8, 205);
  layer(hill, [[1.34, 0], [2, 1], [2.18, 1], [3, 0]], 28, 4, 0, -135);
  layer(town, [[2.18, 0], [3, 1], [3.82, 0]], 7, 61, 0, -145);
  layer(garden, [[2.44, 0], [3, 1], [3.56, 0]], -18, 83, -5, 245);
  const celebration = [[3.29, 0], [4, 1], [4.71, 0]];
  layer(lights, celebration, 10, -70, 0, 120);
  layer(balcony, celebration, 0, 65, 0, 170);
  layer(table, [[4.29, 0], [5, 1], [5.71, 0]], 0, 70, 0, 170);
}

function clearTracks() {
  for (const { animation, element, poses } of tracks) {
    if (animation) animation.cancel();
    else for (const property of Object.keys(poses[0])) element.style[property] = '';
  }
  tracks.length = 0;
}

function setupMotion() {
  root.classList.remove('playing');
  clearTracks();
  root.classList.toggle('paged', mobile.matches);
  timeline = null;
  if (!mobile.matches && !reducedMotion.matches && typeof ScrollTimeline === 'function' &&
      CSS.supports('animation-range-end', '700svh')) {
    try {
      timeline = new ScrollTimeline({ source: document.scrollingElement, axis: 'y' });
      buildTracks();
    } catch {
      clearTracks();
      timeline = null;
    }
  }
  if (!timeline) buildTracks();
  if (active >= 0) {
    const scroller = mobile.matches ? pages : document.scrollingElement;
    scroller.scrollTo({ top: active * scenes[0].parentElement.getBoundingClientRect().height, behavior: 'instant' });
  }
  measure();
  if (mobile.matches) requestAnimationFrame(() => root.classList.add('playing'));
}

function showPage(index) {
  if (index === active && tracks[0].current) return;
  selectScene(index);
  for (const track of tracks) {
    const pose = track.poses[index];
    if (pose === track.current) continue;
    for (const [property, value] of Object.entries(pose)) {
      if (value !== track.current?.[property]) track.element.style[property] = value;
    }
    track.current = pose;
  }
}

// On touch, start after the first part of the swipe. Re-arm only once the
// scroll reaches a snap point, so a hesitant swipe can't oscillate between two.
let settled = 0;
function syncPage() {
  const position = Math.min(last, Math.max(0, pages.scrollTop / step));
  const nearest = Math.round(position);
  if (Math.abs(position - nearest) < .04) {
    settled = nearest;
    if (nearest === 0) root.classList.remove('returning');
    showPage(nearest);
  } else if (Math.abs(position - settled) > .2) {
    showPage(position > settled ? Math.ceil(position) : Math.floor(position));
  }
}

function syncScene() {
  frame = null;
  if (mobile.matches) {
    syncPage();
    return;
  }
  const position = Math.min(last, Math.max(0, scrollY / step));
  const index = Math.round(position);
  selectScene(index);
  // Older browsers scrub the same keyframes. Only touch tracks currently moving.
  if (timeline) return;
  for (const track of tracks) {
    const at = Math.max(track.start, Math.min(track.end, reducedMotion.matches ? index : position));
    if (track.at === at) continue;
    track.at = at;
    track.animation.currentTime = at * 1000;
  }
}

// Safari can pan the outer document to reveal an input. Once the keyboard
// closes, restore the painting's offset without moving the scene scroller.
function alignPainting() {
  if (!mobile.matches || (viewport && (viewport.scale !== 1 || viewport.height < step - 80))) return;
  const inset = pages.offsetTop;
  if (Math.abs(window.scrollY - inset) > .5) window.scrollTo({ top: inset, behavior: 'instant' });
}

function measure() {
  step = scenes[1].parentElement.getBoundingClientRect().height;
  if (mobile.matches) {
    // Leave image pixels above and below the visible area for Safari's glass.
    alignPainting();
    settled = Math.max(0, Math.min(last, Math.round(pages.scrollTop / step)));
    showPage(settled);
    return;
  }
  syncScene();
}

function scheduleSync() {
  if (!frame) frame = requestAnimationFrame(syncScene);
}
window.addEventListener('scroll', () => {
  if (mobile.matches) requestAnimationFrame(alignPainting);
  else scheduleSync();
}, { passive: true });
pages.addEventListener('scroll', () => {
  if (mobile.matches) scheduleSync();
}, { passive: true });
window.addEventListener('resize', measure);
window.addEventListener('pageshow', measure);
mobile.addEventListener('change', setupMotion);
reducedMotion.addEventListener('change', setupMotion);
setupMotion();

// Subtle layered movement on desktop. Touch devices use the scroll motion.
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
window.addEventListener('pointermove', event => {
  if (!finePointer.matches || reducedMotion.matches) return;
  camera.style.setProperty('--look-x', `${(event.clientX / innerWidth - .5) * 18}px`);
  camera.style.setProperty('--look-y', `${(event.clientY / innerHeight - .5) * 12}px`);
});


// Midnight in Marseille, on the wedding day.
const wedding = Date.parse('2027-09-04T00:00:00+02:00');
const digits = document.querySelectorAll('.clock span');
function updateClock() {
  const remaining = Math.ceil((wedding - Date.now()) / 1000);
  if (remaining <= 0) {
    document.querySelector('.countdown h2').textContent =
      remaining > -86400 ? 'Today is the day!' : 'Our wedding day';
    document.querySelector('.clock').hidden = true;
    return;
  }
  const values = [
    Math.floor(remaining / 86400),
    Math.floor(remaining / 3600) % 24,
    Math.floor(remaining / 60) % 60,
    remaining % 60
  ];
  digits.forEach((digit, i) => {
    digit.textContent = String(values[i]).padStart(2, '0');
  });
  setTimeout(updateClock, 1000 - Date.now() % 1000);
}
updateClock();

const form = document.querySelector('#response');
const party = document.querySelector('#party');
const confirmation = document.querySelector('.confirmation');

// Keep the active field inside the portion of the screen above the keyboard.
// Scroll the card itself so the invitation doesn't snap to another scene.
const replyScene = form.closest('.scene');
const replyCard = form.closest('.card');

function canScrollReply(delta) {
  return delta > 0
    ? replyCard.scrollTop + replyCard.clientHeight < replyCard.scrollHeight - 1
    : replyCard.scrollTop > 1;
}

// Keep wheel/trackpad scrolling inside a long form until it reaches an edge.
replyCard.addEventListener('wheel', event => {
  if (event.ctrlKey || event.defaultPrevented || Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
      canScrollReply(event.deltaY) || scenes[active] !== replyScene) return;
  event.preventDefault();
  const scroller = mobile.matches ? pages : document.scrollingElement;
  scroller.scrollTo({
    top: (active + Math.sign(event.deltaY)) * step,
    behavior: mobile.matches || reducedMotion.matches ? 'instant' : 'smooth'
  });
}, { passive: false });

// Safari doesn't always pass a swipe from this nested form to main. Leave
// taps, text editing and internal scrolling native. At either end, advance
// only if neither the form nor the invitation consumed the gesture.
let replySwipe;
replyCard.addEventListener('touchstart', event => {
  replySwipe = null;
  if (!mobile.matches || event.touches.length !== 1 || replyScene.classList.contains('keyboard-open')) return;
  const { clientX, clientY } = event.touches[0];
  replySwipe = {
    x: clientX, y: clientY, page: pages.scrollTop, top: replyCard.scrollTop,
    canGoDown: canScrollReply(1), canGoUp: canScrollReply(-1)
  };
}, { passive: true });
replyCard.addEventListener('touchend', event => {
  const start = replySwipe;
  replySwipe = null;
  if (!start || event.touches.length || Math.abs(pages.scrollTop - start.page) > 1 ||
      Math.abs(replyCard.scrollTop - start.top) > 1 || replyScene.classList.contains('keyboard-open')) return;
  const { clientX, clientY } = event.changedTouches[0];
  const dy = start.y - clientY;
  if (Math.abs(dy) < 44 || Math.abs(dy) <= Math.abs(start.x - clientX)) return;
  if (dy > 0 ? start.canGoDown : start.canGoUp) return;
  pages.scrollTo({ top: (active + Math.sign(dy)) * step, behavior: 'instant' });
}, { passive: true });

function fitReply() {
  const field = document.activeElement;
  const typing = form.contains(field) && viewport.scale === 1 && viewport.height < step - 80;
  replyScene.classList.toggle('keyboard-open', typing);
  if (!typing) {
    alignPainting();
    return;
  }
  replyScene.style.setProperty('--visible-top', `${viewport.offsetTop + (mobile.matches ? window.scrollY : 0)}px`);
  replyScene.style.setProperty('--visible-height', `${viewport.height}px`);
  const card = replyCard.getBoundingClientRect();
  const input = field.getBoundingClientRect();
  if (input.bottom > card.bottom - 16) replyCard.scrollTop += input.bottom - card.bottom + 16;
  else if (input.top < card.top + 16) replyCard.scrollTop += input.top - card.top - 16;
}
if (viewport) {
  viewport.addEventListener('resize', fitReply);
  viewport.addEventListener('scroll', () => {
    if (replyScene.classList.contains('keyboard-open')) fitReply();
  });
  form.addEventListener('focusin', fitReply);
  form.addEventListener('focusout', () => requestAnimationFrame(fitReply));
}

function updateAttendance() {
  const attending = form.elements.attendance.value === 'yes';
  party.hidden = !attending;
  form.elements.guests.disabled = !attending;
}
form.addEventListener('change', updateAttendance);
window.addEventListener('pageshow', updateAttendance);

form.addEventListener('submit', event => {
  event.preventDefault();
  // Preview only. Connect the Google Sheets submission here before launch.
  const attending = form.elements.attendance.value === 'yes';
  confirmation.querySelector('p').textContent = attending
    ? 'We can’t wait to see you in Marseille.'
    : 'We’ll miss you and will be thinking of you on the day.';
  form.hidden = true;
  confirmation.hidden = false;
  confirmation.focus({ preventScroll: true });
});

confirmation.querySelector('button').addEventListener('click', () => {
  confirmation.hidden = true;
  form.hidden = false;
  form.elements.guest.focus({ preventScroll: true });
});
