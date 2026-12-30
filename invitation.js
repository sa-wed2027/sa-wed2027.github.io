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
const flight = document.querySelector('.flight');
const flightPath = flight.querySelector('.flight-path');
const root = document.documentElement;
const pages = document.querySelector('main');
const viewport = window.visualViewport;
const mobile = matchMedia('(pointer: coarse), (max-width: 700px), (max-height: 540px)');
let active = -1;

function selectScene(index) {
  if (active === index) return;
  active = index;
  root.classList.toggle('looking-up', index === last);
  root.classList.toggle('flying', index >= last - 1);
  scenes.forEach((scene, i) => {
    scene.inert = i !== index;
    if (i === index) markers[i].setAttribute('aria-current', 'location');
    else markers[i].removeAttribute('aria-current');
  });
}

document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey ||
      event.target.closest('input, textarea, select, [contenteditable]') ||
      (event.key === ' ' && event.target.closest('button, a'))) return;
  const page = currentPage();
  const keys = {
    ArrowDown: page + 1, PageDown: page + 1,
    ArrowUp: page - 1, PageUp: page - 1,
    ' ': page + (event.shiftKey ? -1 : 1),
    Home: 0, End: last
  };
  if (event.key in keys) {
    event.preventDefault();
    if (!event.repeat) goToPage(keys[event.key]);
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
  const tiltStart = 6.16;
  scenes.forEach((scene, index) => {
    const offsets = index === last ? [-.37, -.02, 0]
      : [-.57, -.06, 0, .06, .57].filter(d => index + d >= 0 && index + d <= last);
    track(scene, offsets.map(d => [index + d, {
      opacity: Math.abs(d) > .06 ? 0 : 1,
      transform: `translate3d(0, ${-d * 16}%, 0)`
    }]));
    const card = scene.querySelector('.card');
    if (card) track(card, offsets.map(d => [index + d, { transform: `rotateX(${-d * 18}deg)` }]));
  });

  if (!reducedMotion.matches) {
    // Continue pulling back as the camera tilts into the sky.
    const zoom = [2.12, 1.94, 1.78, 1.62, 1.48, 1.35, 1.35, 1];
    track(panorama, zoom.map((scale, i) => [i, { transform: `scale(${scale})` }]));
  }
  track(camera, [[tiltStart, { transform: 'translateY(0%)' }], [7, { transform: 'translateY(100%)' }]]);
  // Keep the flock independent of both cards and the moving horizon.
  const approach = { transform: 'translateY(var(--takeoff-y))' };
  const aboveTitle = 'calc(var(--farewell-height, 400px) / -2 + var(--wingspan) * .16875)';
  track(flight, [
    [5.26, { ...approach, opacity: 0 }],
    [6, { ...approach, opacity: .76 }],
    [6.46, { transform: 'translateY(-37%)', opacity: .9 }],
    [7, { transform: `translateY(${aboveTitle})`, opacity: .7 }]
  ]);
  track(flightPath, [
    [5.26, { transform: 'translateX(-38%) scale(.44)' }],
    [6, { transform: 'translateX(var(--takeoff-x)) scale(.87)' }],
    [6.54, { transform: 'translateX(-9%) scale(1.13)' }],
    [7, { transform: 'translateX(0%) scale(1)' }]
  ]);
  fade(flock, [[.28, .8], [1, 0]]);
  fade(shade, [[1.3, 0], [2, 1], [2.7, 0]]);
  fade(haze, [[5.1, 0], [5.93, 1], [6, 1], [6.26, 0]]);
  layer(couple, [[0, 1], [.74, 0]], 0, 29, 0, 160);
  layer(olive, [[1.17, 0], [1.98, 1], [2.18, 1], [3, 1, .84], [4, 1, .91],
    [4.71, 1], [tiltStart, 1], [7, 0]], -12, -60, -8, 205);
  layer(hill, [[1.34, 0], [2, 1], [2.18, 1], [3, 0]], 28, 4, 0, -135);
  layer(town, [[2.18, 0], [3, 1], [3.82, 0]], 7, 61, 0, -145);
  layer(garden, [[2.44, 0], [3, 1], [3.56, 0]], -18, 83, -5, 245);
  const celebration = [[3.29, 0], [4, 1], [4.71, 0]];
  layer(lights, celebration, 10, -70, 0, 120);
  // Pull away from the rail into the covered terrace before revealing the table.
  layer(balcony, [[3.29, 0, 1.52], [4, 1, 1.52], [5, 1], [6, 1], [tiltStart, 1], [6.82, 0]], 0, 0);
  layer(table, [[4.29, 0], [5, 1], [6, 1], [tiltStart, 1], [6.75, 0]], 0, 35, 0, 100);
}

function clearTracks() {
  for (const { animation, element, poses } of tracks) {
    if (animation) animation.cancel();
    else for (const property of Object.keys(poses[0])) element.style[property] = '';
  }
  tracks.length = 0;
}

function setupMotion() {
  stopAscent();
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

// Always read the live height. A remembered one can be slightly out of date, and
// that error grows with every page until the last few show their neighbour.
const pageHeight = () => scenes[0].parentElement.getBoundingClientRect().height;

const clampPage = index => Math.max(0, Math.min(last, index));

// Every swipe, wheel gesture and key press turns the page here, and nowhere else.
// The painting and the scroller are moved together, so they can't disagree.
let destination = 0;
let departed = -Infinity;
// Desktop scroll timelines normally inherit the browser's short scroll duration.
// Give the final ascent its own pace, interruptible by the next navigation.
let ascent;
function stopAscent() {
  if (!ascent) return;
  cancelAnimationFrame(ascent);
  ascent = null;
  root.classList.remove('climbing');
}

function goToPage(index) {
  const target = clampPage(index);
  if (ascent && target === last) return;
  stopAscent();
  destination = target;
  departed = performance.now();
  if (!mobile.matches && !reducedMotion.matches && target === last && active === last - 1) {
    const start = scrollY / pageHeight();
    const began = departed;
    root.classList.add('climbing');
    function rise(now) {
      const t = Math.min(1, Math.max(0, (now - began) / 2650));
      const progress = t * (1.5 - .5 * t);
      window.scrollTo({ top: (start + (last - start) * progress) * step, behavior: 'instant' });
      if (t < 1) ascent = requestAnimationFrame(rise);
      else {
        ascent = null;
        root.classList.remove('climbing');
      }
    }
    ascent = requestAnimationFrame(rise);
    return;
  }
  if (mobile.matches) showPage(destination);
  (mobile.matches ? pages : document.scrollingElement).scrollTo({
    top: destination * pageHeight(),
    behavior: mobile.matches || reducedMotion.matches ? 'instant' : 'smooth'
  });
}

function currentPage() {
  if (mobile.matches) return active;
  if (ascent) return destination;
  // While still gliding, count from where the page is heading.
  if (performance.now() - departed < 1000) return destination;
  return clampPage(Math.round(scrollY / pageHeight()));
}

// Swipes never scroll the pages natively. This follows links and assistive
// technology, which move the scroller directly.
function syncPage() {
  const position = pages.scrollTop / pageHeight();
  const nearest = clampPage(Math.round(position));
  if (active < 0 || Math.abs(position - nearest) < .04) showPage(nearest);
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
  // Crossing between the phone and desktop layouts rebuilds the motion first.
  if (root.classList.contains('paged') !== mobile.matches) {
    setupMotion();
    return;
  }
  const previous = step;
  step = pageHeight();
  if (mobile.matches) {
    // Leave image pixels above and below the visible area for Safari's glass.
    alignPainting();
    // When Safari's controls change the height, stay on the same page. The old
    // scroll offset could otherwise be mistaken for a different one.
    if (active >= 0 && previous && Math.abs(previous - step) > .5) {
      pages.scrollTo({ top: active * step, behavior: 'instant' });
      showPage(active);
    } else syncPage();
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

// Touch: one swipe turns one page, as soon as the finger has clearly moved. It is
// decided once per touch, so a slow or hesitant swipe can't turn it back again.
let touch = null;
window.addEventListener('touchstart', event => {
  touch = null;
  if (!mobile.matches || event.touches.length !== 1) return;
  const { clientX, clientY } = event.touches[0];
  touch = { x: clientX, y: clientY, mode: '', turned: false, inForm: replyCard.contains(event.target) };
}, { passive: true });
window.addEventListener('touchmove', event => {
  if (!touch || touch.mode === 'native') return;
  if (event.touches.length !== 1 || (viewport && viewport.scale > 1.01)) {
    touch = null; // Leave pinching, and moving around a zoomed page, to the browser.
    return;
  }
  const dx = touch.x - event.touches[0].clientX;
  const dy = touch.y - event.touches[0].clientY;
  if (!touch.mode) {
    // A long form, or one above the keyboard, scrolls by itself first.
    const native = touch.inForm && scenes[active] === replyScene &&
      (replyScene.classList.contains('keyboard-open') || (dy && canScrollReply(dy)));
    touch.mode = native ? 'native' : 'page';
    if (native) return;
  }
  if (event.cancelable) event.preventDefault();
  if (touch.turned || Math.abs(dy) < 32 || Math.abs(dy) <= Math.abs(dx)) return;
  touch.turned = true;
  goToPage(active + Math.sign(dy));
}, { passive: false });
for (const type of ['touchend', 'touchcancel']) {
  window.addEventListener(type, () => { touch = null; }, { passive: true });
}

// A browser hands a whole trackpad gesture to its own scrolling if the first
// event isn't cancelled, and then scrolls against us. With a mouse or trackpad,
// only goToPage may move the pages (see .steered in the stylesheet).
root.classList.add('steered');

// Wheel and trackpad: one gesture turns one page. After a swipe, trackpads keep
// sending momentum, and often a slight recoil as the fingers lift. Neither may
// turn another page. Only a pause, a clear new push or a clear reversal can.
const wheel = {
  last: -Infinity, turned: -Infinity, direction: 0, travel: 0, size: 0,
  peak: 0, low: Infinity, back: 0, same: 0, done: false, inForm: false, recoil: false
};
window.addEventListener('wheel', event => {
  if (event.ctrlKey || event.defaultPrevented || Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
      (viewport && viewport.scale > 1.01)) return;
  const now = event.timeStamp; // When the fingers moved, even if the page was busy.
  const since = now - wheel.turned;
  const sign = Math.sign(event.deltaY);
  const size = Math.abs(event.deltaY) * (event.deltaMode ? 30 : 1);

  const idle = now - wheel.last;
  // Momentum can stall while the page is busy, then resume weaker than before.
  const resumed = wheel.done && idle < 500 && sign === wheel.direction && size < wheel.size;
  let fresh = idle > 180 && !resumed;
  // Fingers lifting, even after a pause, often push slightly the other way.
  if (fresh) wheel.recoil = sign !== wheel.direction && idle < 1500;
  if (wheel.done && !fresh) {
    wheel.peak = Math.max(wheel.peak, size);
    if (sign === wheel.direction && size < wheel.peak / 2) wheel.low = Math.min(wheel.low, size);
    wheel.back = sign === wheel.direction ? 0 : wheel.back + size;
    wheel.same = size === wheel.size ? wheel.same + 1 : 0;
    fresh = (since > 450 && sign === wheel.direction && size >= 16 && size > wheel.low * 2.5) ||
      (since > 450 && wheel.back >= 120) ||
      (since > 700 && size >= 40 && wheel.same >= 4); // A mouse wheel turning steadily.
    if (fresh) wheel.recoil = false;
  }
  wheel.last = now;
  wheel.size = size;
  if (fresh) Object.assign(wheel, { travel: 0, done: false, inForm: false });

  // A long form scrolls first; leaving it takes a separate gesture.
  if (!wheel.done && scenes[active] === replyScene && replyCard.contains(event.target) && canScrollReply(sign)) {
    wheel.inForm = true;
    return;
  }
  event.preventDefault();
  if (wheel.done || wheel.inForm) return;

  wheel.travel += size * sign;
  // Settling or lifting fingers moves a few dozen pixels, which must not turn a
  // page. A slow mouse wheel click is just as small, but always the same size.
  const clicks = size / 4.000244140625;
  const notch = event.deltaMode !== 0 ||
    (size % 1 !== 0 && Math.abs(clicks - Math.round(clicks)) < 1e-6);
  if (!notch && Math.abs(wheel.travel) < (wheel.recoil ? 120 : 60)) return;
  Object.assign(wheel, {
    done: true, turned: now, direction: sign, peak: size, low: Infinity, back: 0, same: 0
  });
  goToPage(currentPage() + sign);
}, { passive: false });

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
  form.elements.plusOne.disabled = !attending;
}
form.addEventListener('change', updateAttendance);
window.addEventListener('pageshow', updateAttendance);

form.addEventListener('submit', event => {
  event.preventDefault();
  // Preview only. Connect the Google Sheets submission here before launch.
  const attending = form.elements.attendance.value === 'yes';
  const plusOne = form.elements.plusOne.value.trim();
  confirmation.querySelector('p').textContent = attending
    ? `We can’t wait to see you${plusOne ? ' and ' + plusOne : ''} in Marseille.`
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

// The wrist leads each stroke. The tips trail on the downstroke and tuck
// inward on recovery. Coordinates describe one wing, mirrored by the SVG.
function animateGulls() {
  // Measured in layout space so the cards' entrance transforms don't move the birds.
  const size = new ResizeObserver(entries => {
    for (const { target } of entries) {
      const key = target.matches('.gifts') ? '--pot-height' : '--farewell-height';
      flight.style.setProperty(key, target.offsetHeight + 'px');
    }
  });
  size.observe(document.querySelector('.gifts'));
  size.observe(document.querySelector('.farewell'));
  const birds = [...document.querySelectorAll('.glider')].map((group, i) => ({
    group, wing: group.querySelector('path'), phase: i * 2.3,
    start: [.42, .27, .61][i], duration: [.95, 1.02, .87][i], beats: [4, 5, 4][i]
  }));
  const glide = [6,-7, 12,-8, 18,-10, 25,-8, 17,-8, 12,-6, 6,-4];
  const raised = [5,-9, 10,-12, 16,-16, 20,-17, 15,-13, 11,-10, 6,-6];
  const stroke = [
    [0, raised],
    [.24, [6,-3, 12,-3, 19,-4, 25,-8, 20,-2, 12,0, 6,0]],
    [.47, [6,3, 11,5, 17,9, 20,14, 14,9, 10,7, 5,5]],
    [.72, [5,-6, 10,-6, 16,-5, 20,2, 14,-3, 10,-3, 5,-3]],
    [1, raised]
  ];
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  function pose(bird, t) {
    const progress = (t - bird.start) / bird.duration;
    if (progress < -.32) return glide;
    if (progress > bird.beats + .46) {
      bird.start = t + .32 + Math.random() * .36;
      bird.duration = .86 + Math.random() * .21;
      bird.beats = 3 + Math.floor(Math.random() * 3);
      return glide;
    }
    if (progress < 0) return mix(glide, raised, 1 + progress / .32);
    if (progress >= bird.beats) return mix(raised, glide, (progress - bird.beats) / .46);
    const f = progress % 1;
    const i = stroke.findIndex(([end]) => end > f);
    const [from, a] = stroke[i - 1], [to, b] = stroke[i];
    const u = (f - from) / (to - from);
    // Carry velocity through the intermediate poses; ease only at the top.
    const prev = stroke[i - 2]?.[1], next = stroke[i + 1]?.[1];
    return mix(a, b, u * u * (3 - 2 * u)).map((value, k) => {
      const incoming = prev ? (b[k] - prev[k]) / 2 : 0;
      const outgoing = next ? (next[k] - a[k]) / 2 : 0;
      return value + u * (1 - u) * ((1 - u) * incoming - u * outgoing);
    });
  }

  let elapsed = 0, previous, request;
  function fly(now) {
    elapsed += Math.min((now - previous) / 1000, .08);
    previous = now;
    const t = elapsed;
    for (const bird of birds) {
      const p = bird.phase, wind = t * .32 + p * .24;
      const x = 25 * Math.sin(t * .23 - .8) + 10 * Math.sin(wind);
      const y = 5 * Math.sin(t * .53 + p) + 3 * Math.sin(wind);
      const bank = 6 * Math.cos(wind) + 3 * Math.sin(t * .76 + p);
      bird.group.setAttribute('transform', `translate(${x} ${y}) rotate(${bank})`);
      const points = pose(bird, t);
      if (points !== bird.lastPose) {
        bird.wing.setAttribute('d', 'M0 0Q' + points.map((n,i) => i % 2 ? n : -n).join(' ') + ' 0 2Z');
        bird.lastPose = points;
      }
    }
    request = requestAnimationFrame(fly);
  }
  let climbing = false;
  function syncFlight() {
    cancelAnimationFrame(request);
    if (reducedMotion.matches || document.hidden || !root.classList.contains('flying')) return;
    const rising = root.classList.contains('looking-up') || root.classList.contains('climbing');
    if (rising && !climbing) {
      // The lead bird lifts first. Never interrupt a stroke already in progress.
      birds.forEach((bird, i) => {
        if (elapsed < bird.start - .32 * bird.duration || elapsed > bird.start + bird.beats * bird.duration + .46 * bird.duration) {
          bird.start = elapsed + [.47, .32, .64][i];
          bird.duration = [.96, 1.04, .91][i];
          bird.beats = 4;
        } else {
          bird.beats = Math.max(bird.beats, Math.ceil((elapsed - bird.start) / bird.duration) + 4);
        }
      });
    }
    climbing = rising;
    previous = performance.now();
    request = requestAnimationFrame(fly);
  }
  new MutationObserver(syncFlight).observe(root, { attributes: true, attributeFilter: ['class'] });
  reducedMotion.addEventListener('change', syncFlight);
  document.addEventListener('visibilitychange', syncFlight);
  syncFlight();
}
animateGulls();
