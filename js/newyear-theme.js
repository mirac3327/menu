/**
 * Yılbaşı teması.
 * Kapatmak için enabled değerini false yapın.
 * Tek tek kapatmak için snowfall, santaHat veya cardAccents değerini false yapın.
 * greetingText boş bırakılırsa ibare gösterilmez.
 */
const NEW_YEAR_THEME = {
  enabled: true,
  snowfall: true,
  santaHat: true,
  cardAccents: true,
  greetingText: 'Mutlu Yıllar'
};

(function () {
  if (!NEW_YEAR_THEME || NEW_YEAR_THEME.enabled !== true) return;

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = () => window.innerWidth < 720;
  let canvas = null;
  let ctx = null;
  let flakes = [];
  let raf = 0;
  let running = false;
  let last = 0;

  document.body.classList.add('newyear-mode');
  if (NEW_YEAR_THEME.cardAccents) document.body.classList.add('newyear-accents');

  function addHat() {
    if (!NEW_YEAR_THEME.santaHat) return;
    const mark = document.querySelector('.brand-mark');
    if (!mark || mark.querySelector('.newyear-hat')) return;
    mark.insertAdjacentHTML('beforeend',
      '<svg class="newyear-hat" viewBox="0 0 72 52" aria-hidden="true" focusable="false">' +
        '<path d="M14 34c2-16 12-28 28-30 8 8 16 16 22 26-8 4-18 6-28 6-8 0-16-1-22-2z" fill="#8b1e24"/>' +
        '<path d="M22 30c4-12 12-20 22-22 4 6 8 12 12 18-6 3-14 4-22 4-5 0-9 0-12 0z" fill="#a3242b" opacity="0.55"/>' +
        '<path d="M18 33.5c8 1.2 18 1.6 28 1.2" fill="none" stroke="#d4af37" stroke-width="0.7" opacity="0.8"/>' +
        '<ellipse cx="30" cy="37.5" rx="24" ry="6.4" fill="rgba(255,255,255,0.92)"/>' +
        '<ellipse cx="30" cy="36.2" rx="22" ry="3.2" fill="rgba(255,255,255,0.55)"/>' +
        '<circle cx="60" cy="16" r="6.2" fill="rgba(255,255,255,0.94)"/>' +
        '<circle cx="58.2" cy="14.2" r="2.1" fill="rgba(255,255,255,0.45)"/>' +
      '</svg>'
    );
  }

  function addGreeting() {
    const text = NEW_YEAR_THEME.greetingText == null ? '' : String(NEW_YEAR_THEME.greetingText).trim();
    const intro = document.querySelector('.intro');
    if (!text || !intro || intro.querySelector('.newyear-greeting')) return;
    const line = document.createElement('p');
    line.className = 'newyear-greeting';
    line.textContent = text;
    intro.appendChild(line);
  }

  function flakeCount() {
    return mobile() ? 32 : 56;
  }

  function makeFlake(width, height, scatter) {
    return {
      x: Math.random() * width,
      y: scatter ? Math.random() * height : -8 - Math.random() * 40,
      r: 0.7 + Math.random() * 1.8,
      speed: 18 + Math.random() * 28,
      drift: 8 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.28 + Math.random() * 0.5
    };
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = flakeCount();
    if (flakes.length !== count) {
      flakes = Array.from({ length: count }, () => makeFlake(width, height, true));
    }
  }

  function draw(now) {
    if (!running || !ctx || !canvas) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < flakes.length; i += 1) {
      const flake = flakes[i];
      flake.phase += dt * 1.4;
      flake.y += flake.speed * dt;
      flake.x += Math.sin(flake.phase) * flake.drift * dt;
      if (flake.y - flake.r > height) {
        flakes[i] = makeFlake(width, height, false);
        continue;
      }
      if (flake.x < -6) flake.x = width + 4;
      if (flake.x > width + 6) flake.x = -4;
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255, 255, 255, ' + flake.alpha.toFixed(2) + ')';
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
      ctx.fill();
    }
    raf = window.requestAnimationFrame(draw);
  }

  function stopSnow() {
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
  }

  function startSnow() {
    if (!canvas || running || document.hidden || reduceMotion()) return;
    running = true;
    last = performance.now();
    raf = window.requestAnimationFrame(draw);
  }

  function syncSnow() {
    if (!NEW_YEAR_THEME.snowfall) return;
    if (document.hidden || reduceMotion()) stopSnow();
    else startSnow();
  }

  function addSnow() {
    if (!NEW_YEAR_THEME.snowfall) return;
    canvas = document.createElement('canvas');
    canvas.className = 'newyear-snow';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    document.addEventListener('visibilitychange', syncSnow);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.addEventListener) motion.addEventListener('change', syncSnow);
    else if (motion.addListener) motion.addListener(syncSnow);
    syncSnow();
  }

  addHat();
  addGreeting();
  addSnow();
})();
