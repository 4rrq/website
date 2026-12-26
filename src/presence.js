import {readTrack} from './spotify.js';
import {activityLines} from './activity.js';

export const id = '1485408109064097894';
export const discordURL = 'https://discord.com/users/' + id;
const labels = new Map([
  ['online','Online'], ['idle','Idle'], ['dnd','Do not disturb'], ['offline','Offline'] // get the response which is in json and turn it into something we can use
]);

export function parsePresence(response) {
  const profile = response?.data?.discord_user;
  const status = response?.data?.discord_status;
  if (!response?.success || profile?.id !== id || !labels.has(status)) return null;
  const track = readTrack(response.data);
  return {
    status,
    label: labels.get(status),
    activities: activityLines(response.data, track),
    track
  };
}

export function watchPresence(update) {
  let timer, controller;
  async function refresh() {
    clearTimeout(timer);
    controller?.abort();
    if (document.hidden) return;
    const request = controller = new AbortController();
    const timeout = setTimeout(() => request.abort(), 9000);
    let result;
    try {
      const response = await fetch('https://api.lanyard.rest/v1/users/' + id, {
        signal: request.signal, cache: 'no-store', referrerPolicy: 'no-referrer'
      });
      if (response.ok) result = parsePresence(await response.json());
    } catch {
      // if this breaks then do this and this and this and this and this and this
    } finally {
      clearTimeout(timeout);
    }
    if (controller !== request || document.hidden) return;
    update(result || { status: 'unavailable', label: 'Status unavailable', activities: [], track: null });
    const remaining = result?.track?.end - Date.now();
    const delay = remaining > 0 ? Math.min(12000, remaining + 1000) : 12000;
    timer = setTimeout(refresh, result ? delay : 10000);
  }
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('online', refresh);
  refresh();
}
