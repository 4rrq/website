// i wrote this yesterday at 3:43 and i do not know what i was doing
// skidded from: Stackoverflow and claude

const text = value => typeof value === 'string' ? value.trim() : '';

export function spotifyActivity(activity) {
  return activity?.type === 2 && text(activity.name).toLowerCase() === 'spotify';
}

// lanyard is a bitch 
export function readTrack(data) {
  if (!data.listening_to_spotify) return null;
  const raw = Array.isArray(data.activities) ? data.activities.find(spotifyActivity) : null;
  const track = data.spotify;
  const song = text(track?.song) || text(raw?.details);
  if (!song) return null;
  const artist = (text(track?.artist) || text(raw?.state)).replace(/;\s*/g, ', ');
  const id = text(track?.track_id) || text(raw?.sync_id);
  const href = /^[a-zA-Z0-9]{22}$/.test(id)
    ? 'https://open.spotify.com/track/' + id
    : 'https://open.spotify.com/search/' + encodeURIComponent([song,artist].filter(Boolean).join(' '));
  const imageId = text(raw?.assets?.large_image).match(/^spotify:([a-z0-9]+)$/i)?.[1];
  const cover = text(track?.album_art_url) || (imageId ? 'https://i.scdn.co/image/' + imageId : '');
  const art = /^https:\/\/i\.scdn\.co\/image\/[a-z0-9]+$/i.test(cover) ? cover : '';
  const {start,end} = track?.timestamps || raw?.timestamps || {};
  const timed = Number.isFinite(start) && Number.isFinite(end) && end > start;
  return {song, artist, href, art, start:timed ? start : null, end:timed ? end : null};
}

function timestamp(ms) {
  const seconds = Math.floor(ms/1000);
  return Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2,'0');
}

export function progress(track, now) {
  if (track?.end == null) return null;
  const duration = track.end-track.start;
  const elapsed = Math.min(duration, Math.max(0, now-track.start));
  return {elapsed:timestamp(elapsed), duration:timestamp(duration), fraction:elapsed/duration};
}

// everything beyond this is just for the timing of the song and some other dumb shit i forgot about
export function coverTint(pixels) {
  const bins = new Map();
  let best;
  for(let i=0;i<pixels.length;i+=4) {
    if(pixels[i+3]<128) continue;
    const key = (pixels[i]>>5)*64+(pixels[i+1]>>5)*8+(pixels[i+2]>>5);
    const bin = bins.get(key) || {count:0,sum:[0,0,0]};
    bin.count++;
    for(let c=0;c<3;c++) bin.sum[c]+=pixels[i+c];
    bins.set(key,bin);
    if(!best || best.count<bin.count) best=bin;
  }
  if(!best) return 'white';
  const rgb=best.sum.map(v=>Math.round(155+100*v/(best.count*255)));
  return 'rgb('+rgb.join(',')+')';
}

export function mountPlayer(player, tint) {
  const art = player.querySelector('.cover');
  const title = player.querySelector('.song');
  const artist = player.querySelector('.artist');
  const timeline = player.querySelector('.timeline');
  const bar = player.querySelector('.track-fill');
  let current = null, timer;

  function hide() {
    clearInterval(timer);
    player.classList.remove('playing');
    player.inert = true;
    player.removeAttribute('href');
    art.replaceChildren();
    tint('white');
    current = null;
  }

  function tick() {
    const position = progress(current, Date.now());
    if (!position) return;
    if (position.fraction >= 1) return hide();
    timeline.firstElementChild.textContent = position.elapsed;
    timeline.lastElementChild.textContent = position.duration;
    bar.style.transform = 'scaleX(' + position.fraction + ')';
  }

  function loadCover(src) {
    art.replaceChildren();
    tint('white');
    if (!src) return;
    const img = new Image();
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (current?.art !== src) return;
      art.replaceChildren(img);
      if (!img.crossOrigin) return;
      try {
        const sample = document.createElement('canvas');
        sample.width = sample.height = 16;
        const ctx = sample.getContext('2d');
        ctx.drawImage(img,0,0,16,16);
        tint(coverTint(ctx.getImageData(0,0,16,16).data));
      } catch { /* the cover still works when pixel access is restricted */ }
    };
    img.onerror = () => {
      if (current?.art !== src || !img.crossOrigin) return;
      img.removeAttribute('crossorigin');
      img.src = src;
    };
    img.src = src;
  }

  return function update(track) {
    if (!track || (track.end != null && track.end <= Date.now())) {
      if (current) hide();
      return;
    }
    const previous = current;
    current = track;
    if (previous?.art !== track.art) loadCover(track.art);
    if (previous?.song !== track.song || previous?.artist !== track.artist || previous?.href !== track.href) {
      title.textContent = track.song;
      artist.textContent = track.artist;
      player.href = track.href;
      player.title = [track.song, track.artist].filter(Boolean).join(' — ');
      player.setAttribute('aria-label', 'Open on Spotify, ' + player.title);
    }
    player.inert = false;
    player.classList.add('playing');
    timeline.hidden = track.end == null;
    clearInterval(timer);
    if (!timeline.hidden) {
      tick();
      if (current) timer = setInterval(tick, 1000);
    }
  };
}
