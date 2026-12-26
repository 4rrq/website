// the most fun part probably because
// it was just mapping out the stuff from the api

import {spotifyActivity} from './spotify.js';

const verbs = ['Playing', 'Streaming', 'Listening to', 'Watching', '', 'Competing in'];
const text = value => typeof value === 'string' ? value.trim() : '';

function activityLine(activity) {
  const {type, emoji, status_display_type} = activity;
  const name = text(activity.name);
  const state = text(activity.state);
  const details = text(activity.details);
  if (type === 4) {
    const symbol = text(emoji?.name);
    const custom = symbol && /^\d{15,22}$/.test(emoji?.id);
    const icon = custom ? ':'+symbol+':' : symbol;
    return {
      title: [icon,state || details].filter(Boolean).join(' '),
      ...(custom && {emoji: {src:'https://cdn.discordapp.com/emojis/'+emoji.id+'.webp?size=32', alt:icon}})
    };
  }
  const preferred = [name,state,details][status_display_type];
  const subject = preferred || (type === 1 && details) || name || details || state;
  if (!subject) return null;
  const extra = [...new Set([details,state,name].filter(s => s && s !== subject))];
  return {title:[verbs[type], subject].filter(Boolean).join(' '), detail:extra.join(' · ')};
}

export function activityLines(data, track) {
  const lines = [];
  const seen = new Set();
  function add(line) {
    if (!line?.title) return;
    const key = JSON.stringify(line);
    if (!seen.has(key)) lines.push(line);
    seen.add(key);
  }
  for (const activity of Array.isArray(data.activities) ? data.activities : []) {
    if(!activity || typeof activity !== 'object') continue;
    if (track && spotifyActivity(activity)) continue;
    add(activityLine(activity));
  }
  return lines;
}

export function renderActivities(list, lines) {
  list.replaceChildren(...lines.map(({title,detail,emoji}) => {
    const item = document.createElement('li');
    if (emoji) {
      const icon = document.createElement('img');
      icon.src = emoji.src;
      icon.alt = emoji.alt;
      icon.referrerPolicy = 'no-referrer';
      icon.onerror = () => icon.replaceWith(emoji.alt);
      item.append(icon,title.slice(emoji.alt.length));
    } else {
      item.textContent = title;
    }
    if (detail) {
      const extra = document.createElement('span');
      extra.textContent = ' · ' + detail;
      item.append(extra);
    }
    return item;
  }));
}
