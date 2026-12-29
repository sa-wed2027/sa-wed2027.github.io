const scenes = [...document.querySelectorAll('.scene')];
const markers = [...document.querySelectorAll('.progress a')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const landscape = document.querySelector('.landscape');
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
let active = -1;

function selectScene(index) {
  if (active === index) return;
  active = index;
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

// One unit of travel is the distance between two consecutive scroll stops.
function ease(value, start, end) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function paintLayer(element, amount, x, y, angle = 0, depth = 0) {
  element.style.opacity = amount;
  if (!amount) return;
  const rest = 1 - amount;
  element.style.transform = `perspective(1200px) translate3d(${rest * x}%, ${rest * y}%, ${rest * depth}px) rotate(${rest * angle}deg)`;
}

function paint(position) {
  const distance = reducedMotion.matches ? Math.round(position) : position;
  selectScene(Math.round(distance));

  scenes.forEach((scene, index) => {
    const offset = index - distance;
    const opacity = 1 - ease(Math.abs(offset), .06, .53);
    scene.style.visibility = opacity ? 'visible' : 'hidden';
    if (!opacity) return;
    scene.style.opacity = opacity;
    scene.style.setProperty('--tilt', `${offset * 18}deg`);
    scene.style.transform = `translate3d(0, ${offset * 16}%, 0)`;
  });

  const coast = ease(distance, 1.17, 1.98);
  const tilt = ease(distance, 6.05, 7);
  const blur = ease(distance, 5.1, 5.93) * (1 - ease(distance, 6, 6.8));

  // Ease the pullback into each stop, anchored on the painted horizon.
  const stage = Math.floor(distance);
  const travel = stage + ease(distance, stage, stage + 1);
  const zoom = reducedMotion.matches ? 1 : 1 + .022 * (scenes.length - 1 - travel);
  panorama.style.transform = `scale(${zoom})`;

  landscape.style.setProperty('--birds', .8 * (1 - ease(distance, .28, 1)));
  landscape.style.setProperty('--shade', 1 - ease(Math.abs(distance - 2), 0, .7));
  const ceremony = 1 - ease(Math.abs(distance - 3), 0, .82);
  const balconyView = 1 - ease(Math.abs(distance - 4), 0, .71);
  paintLayer(couple, 1 - ease(distance, 0, .74), 0, 29, 0, 160);
  paintLayer(olive, coast * (1 - tilt), -12, -60, -8, 205);
  olive.style.scale = 1 - .16 * ceremony - .09 * balconyView;
  // Marseille belongs to the countdown only.
  paintLayer(hill, ease(distance, 1.34, 2) * (1 - ease(distance, 2.18, 3)), 28, 4, 0, -135);
  paintLayer(lights, balconyView, 10, -70, 0, 120);
  paintLayer(town, ceremony, 7, 61, 0, -145);
  paintLayer(garden, 1 - ease(Math.abs(distance - 3), 0, .56), -18, 83, -5, 245);
  paintLayer(balcony, balconyView, 0, 65, 0, 170);
  paintLayer(table, 1 - ease(Math.abs(distance - 5), 0, .71), 0, 70, 0, 170);
  camera.style.filter = blur ? `blur(${blur * 12}px)` : 'none';
  camera.style.transform = `translateY(${tilt * 100}%)`;
}

// Subtle layered movement on desktop. Touch devices use the scroll motion.
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
window.addEventListener('pointermove', event => {
  if (!finePointer.matches || reducedMotion.matches) return;
  camera.style.setProperty('--look-x', `${(event.clientX / innerWidth - .5) * 18}px`);
  camera.style.setProperty('--look-y', `${(event.clientY / innerHeight - .5) * 12}px`);
});

let frame;
function render() {
  frame = null;
  const step = scenes[1].parentElement.getBoundingClientRect().height;
  paint(Math.min(scenes.length - 1, Math.max(0, scrollY / step)));
}

function requestRender() {
  if (!frame) frame = requestAnimationFrame(render);
}

window.addEventListener('scroll', requestRender, { passive: true });
window.addEventListener('resize', requestRender);
window.addEventListener('pageshow', requestRender);
reducedMotion.addEventListener('change', requestRender);
render();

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
