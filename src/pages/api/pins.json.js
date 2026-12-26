import {fetchPins} from '../../pins.js';

export const prerender = false;

export async function GET() {
  try {
    return Response.json(await fetchPins(), {headers:{'Cache-Control':'private, max-age=60'}});
  } catch {
    return Response.json({error:'Pins unavailable'}, {status:503,headers:{'Cache-Control':'no-store'}});
  }
}
