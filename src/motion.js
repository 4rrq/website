// Bla bla bla object oriented programming give dx stuff and return it like a true OOP programmer
export function particle(x, y, seed) {
  return {x, y, seed, dx: 0, dy: 0, vx: 0, vy: 0};
}

// a fast mouse naturally jumps between frames, checking distance to a single cursor point would miss dots in between
// and to prevent that we calculate the shortest distance from each dot to the line 
export function repel(p, from, to, radius, strength) {
  const mx = to.x - from.x, my = to.y - from.y;
  const px = p.x + p.dx - from.x, py = p.y + p.dy - from.y;
  const t = Math.min(1, Math.max(0, (px*mx + py*my) / (mx*mx + my*my || 1)));
  const x = px - t*mx, y = py - t*my;
  const d = Math.hypot(x,y);
  if (d >= radius) return false;
  const force = strength * (1-d/radius)**1.5 * (0.7+p.seed*.6);
  const a = (d < .001 ? p.seed*2*Math.PI : Math.atan2(y,x)) + (p.seed-.5)*.8;
  p.vx += Math.cos(a)*force;
  p.vy += Math.sin(a)*force;
  const limit = Math.max(1, Math.hypot(p.vx,p.vy)/3.2);
  p.vx /= limit;
  p.vy /= limit;
  return true;
}

// i have absolutely zero clue how or what this does but claude told me this would work
export function advance(p, dt) {
  const drag = Math.pow(.79,dt);
  const spring = (.034 + .02*p.seed)*dt;
  p.vx = (p.vx - p.dx*spring)*drag;
  p.vy = (p.vy - p.dy*spring)*drag;
  p.dx += p.vx*dt;
  p.dy += p.vy*dt;
  if (Math.abs(p.dx)+Math.abs(p.dy)+Math.abs(p.vx)+Math.abs(p.vy) > .005) return true;
  p.dx = p.dy = p.vx = p.vy = 0;
  return false;
}

export function animateLetters() {
  const svg = document.querySelector('#wordmark');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const particles = Array.from(svg.querySelectorAll('circle'), el => ({
    ...particle(el.cx.baseVal.value, el.cy.baseVal.value, Math.random()), el
  }));
  const moving = new Set();
  let frame = 0, lastTime, lastPoint;
  function paint(time) {
    const dt = Math.max(.1, Math.min(2, (time-lastTime)*.06));
    lastTime = time;
    for (const p of moving) {
      if (!advance(p,dt)) moving.delete(p);
      if (reduced.matches) {
        p.el.style.opacity = String(Math.max(.25, 1-Math.hypot(p.dx,p.dy)*.16));
      } else {
        p.el.cx.baseVal.value = p.x + p.dx;
        p.el.cy.baseVal.value = p.y + p.dy;
      }
    }
    frame = moving.size ? requestAnimationFrame(paint) : 0;
  }
  function wake() {
    if (!frame && moving.size) {
      lastTime = performance.now();
      frame = requestAnimationFrame(paint);
    }
  }
  function sweep(e) {
    const box = svg.getBoundingClientRect();
    const scale = svg.viewBox.baseVal.width / box.width;
    const point = {x:(e.clientX-box.left)*scale, y:(e.clientY-box.top)*scale};
    const tap = e.type === 'pointerdown';
    const start = tap ? point : lastPoint ?? point;
    const speed = Math.hypot(point.x-start.x,point.y-start.y);
    const strength = tap ? 4 : Math.min(2.6,.33+speed*.83);
    for(const p of particles) {
      if(repel(p, start, point, tap ? 13 : 5.2 + 3.2*p.seed, strength)) moving.add(p);
    }
    lastPoint = point;
    wake();
  }
  svg.addEventListener('pointermove', sweep);
  svg.addEventListener('pointerdown', sweep);
  for(const event of ['pointerleave','pointercancel','pointerup']) {
    svg.addEventListener(event, () => { lastPoint = undefined; });
  }
  reduced.addEventListener('change', () => {
    for (const p of particles) {
      p.el.cx.baseVal.value = p.x;
      p.el.cy.baseVal.value = p.y;
      p.el.style.removeProperty('opacity');
    }
  });
}
