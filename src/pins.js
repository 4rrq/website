// this was fully made by claude because i
// was too lazy to deal with H*ML

export const profileUrl = 'https://github.com/4rrq';
const headers = {'User-Agent':'portfolio', 'Accept-Language':'en-US'}; //gotta make sure we dont get ratelimited for the dumbest reason ever
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day:'numeric', month:'short', year:'numeric', timeZone:'UTC'
});

// this is for the projects tab, i was too lazy to MANUALLY add
// the different shit i worked on so i made it show the pinned stuff
export function parsePins(html) {
  const section = html.match(/<div\b[^>]*class="[^"]*\bjs-pinned-items-reorder-container\b[^"]*"[^>]*>\s*<h2\b[^>]*>\s*([^<]*)/i);
  if (!section) throw new Error('Unrecognized GitHub profile');
  const heading = section[1].trim();
  if (heading === 'Popular repositories') return [];
  if (heading !== 'Pinned') throw new Error('Unrecognized GitHub pin heading');
  const list = html.slice(section.index).match(/<ol\b[^>]*class="[^"]*\bjs-pinned-items-reorder-list\b[^"]*"[^>]*>([\s\S]*?)<\/ol>/i);
  if (!list) throw new Error('Missing GitHub pin list');

  const pins = new Map();
  for (const [item] of list[1].matchAll(/<li\b[^>]*>[\s\S]*?<\/li>/gi)) {
    const link = item.match(/<a\b[^>]*\bhref="\/([\w-]+)\/([\w.-]+)"[^>]*>[\s\S]*?<span\b[^>]*class="repo"/i);
    if (!link || /^\.{1,2}$/.test(link[2])) continue;
    const [,owner,repo] = link;
    const slug = owner+'/'+repo;
    const language = item.match(/itemprop="programmingLanguage"[^>]*>([^<]*)</i)?.[1]?.trim() || '';
    pins.set(slug.toLowerCase(), {
      name: owner.toLowerCase()==='4rrq' ? repo : slug,
      href:'https://github.com/'+slug, language, date:'', dateLabel:''
    });
    if (pins.size===6) break;
  }
  return [...pins.values()];
}

async function addDate(pin, request) {
  try {
    const slug = new URL(pin.href).pathname;
    const response = await request('https://api.github.com/repos'+slug, {
      headers, signal:AbortSignal.timeout(3500)
    });
    if (!response.ok) return pin;
    const data = await response.json();
    if (data.private) return null;
    const pushed = data.pushed_at || data.created_at;
    if (!Number.isFinite(Date.parse(pushed))) return pin;
    return {...pin, date:pushed.slice(0,10), dateLabel:dateFormat.format(new Date(pushed))};
  } catch {
    return pin;
  }
}

export async function fetchPins(request=fetch) {
  const response = await request(profileUrl, {
    headers, signal:AbortSignal.timeout(7500), redirect:'error'
  });
  if (!response.ok) throw new Error('GitHub profile unavailable');
  const pins = parsePins(await response.text());
  return (await Promise.all(pins.map(pin=>addDate(pin,request)))).filter(Boolean);
}
