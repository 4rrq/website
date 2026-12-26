const {sin, cos, min, max, exp, sqrt, floor, ceil} = Math;

// slow moving field please thank you
export function elevation(x, y, t) {
  const u = x + .24*sin(2.1*y + .83*x - .29*t) + .11*cos(3.2*y - .19*t);
  const v = y + .18*cos(2.7*x + .17*t) + .14*sin(1.7*y + .34*t);
  return 3.75*cos(4.3*u + .32*t) + 2.8*cos(2.75*v + .23*t)
    + 1.15*sin(3.6*v - 1.5*u - .25*t) + .64*cos(5.2*u + 3.9*v + .18*t);
}

// this is hell and i never want to do this again
export function trace(ctx, w, h, phase, pointer, wave) {
  const unit = min(680,max(290,sqrt(w*h)*.48));
  const step = max(7,ceil(sqrt(w*h/17500)));
  const cols = ceil(w/step)+1;
  let previous = new Float32Array(cols), row = new Float32Array(cols);
  const radius = min(235,unit*.46);
  ctx.beginPath();
  for(let j=0;j<=ceil(h/step);j++) {
    const y = j*step;
    for(let i=0;i<cols;i++) {
      const x = i*step;
      let px = x, py = y;
      if(pointer?.power > .002) {
        const dx = x-pointer.x, dy = y-pointer.y;
        const r2 = (dx*dx+dy*dy)/(radius*radius);
        if(r2<3) {
          const push = pointer.power*.86*exp(-2.2*r2);
          px -= dx*push;
          py -= dy*push;
        }
      }
      if(wave) {
        const dx = x-wave.x, dy = y-wave.y, r = sqrt(dx*dx+dy*dy);
        const d = (r/radius-2.25*wave.age)/.34;
        const push = .21*radius*(1-wave.age)**2*exp(-d*d)/max(r,1);
        px -= dx*push;
        py -= dy*push;
      }
      row[i] = .77*elevation((px-w*.52)/unit,(py-h*.48)/unit,phase);
      if(!i || !j) continue;
      const a=previous[i-1], b=previous[i], c=row[i], d=row[i-1];
      const high=max(a,b,c,d);
      for(let k=floor(min(a,b,c,d))+1;k<=high;k++) {
        const top=(a<k)!==(b<k), right=(b<k)!==(c<k);
        const bottom=(d<k)!==(c<k), left=(a<k)!==(d<k);
        const x0=x-step, y0=y-step;
        const tx=top ? x0+step*(k-a)/(b-a) : 0;
        const ry=right ? y0+step*(k-b)/(c-b) : 0;
        const bx=bottom ? x0+step*(k-d)/(c-d) : 0;
        const ly=left ? y0+step*(k-a)/(d-a) : 0;
        if(top && bottom && left && right) {
          // i hope ai replaces math
          const aroundA = (a<k) !== ((a+b+c+d)/4<k);
          ctx.moveTo(tx,y0); ctx.lineTo(aroundA?x0:x,aroundA?ly:ry);
          ctx.moveTo(bx,y); ctx.lineTo(aroundA?x:x0,aroundA?ry:ly);
        } else {
          if(top) ctx.moveTo(tx,y0);
          else if(left) ctx.moveTo(x0,ly);
          else ctx.moveTo(x,ry);
          if(bottom) ctx.lineTo(bx,y);
          else if(right) ctx.lineTo(x,ry);
          else ctx.lineTo(x0,ly);
        }
      }
    }
    const swap=previous; previous=row; row=swap;
  }
  ctx.stroke();
}

export function startContours(canvas) {
  const ctx=canvas.getContext('2d');
  if(!ctx) return () => {};
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let width, height, last=0, phase=0, frame;
  let wave, target, tint = "white";
  const pointer={x:0,y:0,power:0};

  function draw() {
    ctx.clearRect(0,0,width,height);
    trace(ctx,width,height,phase,pointer,wave);
  }
  function tick(now) {
    if(document.hidden || reduce.matches) return;
    frame=requestAnimationFrame(tick);
    if(now-last < (target || wave || pointer.power>.01 ? 15 : 39)) return;
    const dt=min(.08,(now-last)/1000);
    last=now;
    phase+=dt*.32;
    const follow=1-exp(-dt*17);
    if(target) {
      pointer.x+=(target.x-pointer.x)*follow;
      pointer.y+=(target.y-pointer.y)*follow;
    }
    pointer.power+=((target?1:0)-pointer.power)*(1-exp(-dt*7));
    if(wave && (wave.age+=dt/1.35)>=1) wave=null;
    draw();
  }
  function reset() {
    cancelAnimationFrame(frame);
    target=wave=null;
    pointer.power=0;
    if(document.hidden) return;
    width=canvas.clientWidth; height=canvas.clientHeight;
    const dpr=min(devicePixelRatio,2);
    canvas.width=Math.round(width*dpr);
    canvas.height=Math.round(height*dpr);
    ctx.scale(dpr,dpr);
    ctx.lineWidth=.9;
    ctx.lineCap='round';
    ctx.strokeStyle=tint;
    draw();
    last=performance.now();
    if(!reduce.matches) frame=requestAnimationFrame(tick);
  }
  function track(event) {
    if(!event.isPrimary || reduce.matches) return;
    target={x:event.clientX,y:event.clientY};
    if(pointer.power<.01) Object.assign(pointer,target);
    if(event.type==='pointerdown') wave={...target,age:0};
  }
  window.addEventListener('pointermove',track,{passive:true});
  window.addEventListener('pointerdown',track,{passive:true});
  window.addEventListener('pointerup',e=>{ if(e.pointerType!=='mouse') target=null; });
  window.addEventListener('pointercancel',()=>{ target=null; });
  document.documentElement.addEventListener('pointerleave',()=>{ target=null; });
  window.addEventListener('blur',()=>{ target=null; });
  window.addEventListener('resize',reset);
  document.addEventListener('visibilitychange',reset);
  reduce.addEventListener('change',reset);
  reset();
  return color => {
    tint = color;
    ctx.strokeStyle = color;
    if (reduce.matches && !document.hidden) draw();
  };
}
