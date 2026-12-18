export const provinces = {
  AB: 'Alberta', BC: 'British Columbia', MB: 'Manitoba', NB: 'New Brunswick',
  NL: 'Newfoundland and Labrador', NT: 'Northwest Territories', NS: 'Nova Scotia',
  NU: 'Nunavut', ON: 'Ontario', PE: 'Prince Edward Island', QC: 'Québec',
  SK: 'Saskatchewan', YT: 'Yukon'
};
const rad = x => x * Math.PI / 180;
// Same spherical Lambert projection and viewBox as the Observatory Atlas map.
const tangent = x => Math.tan(Math.PI/4 + rad(x)/2);
const n = Math.log(Math.cos(rad(49))/Math.cos(rad(77)))/Math.log(tangent(77)/tangent(49));
const factor = Math.cos(rad(49)) * tangent(49)**n / n;
export function position({lat, lon}) {
  const r = 6371 * factor / tangent(lat)**n;
  const a = n * rad(lon+94);
  return {x:(r * Math.sin(a) + 2500) / 5600, y:(r * Math.cos(a) - 2600) / 2900};
}

export const categories = {
  rides: 'Rides', fair: 'Fair midway', water: 'Water park', indoor: 'Indoors', closed: 'Permanently closed'
};

const fold = str => str.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export function matches(parks, {query='', province='', type=''} = {}) {
  const words = fold(query).split(' ');
  return parks.filter(park => {
    if ((province && province !== park.province) || (type && !park.kinds.includes(type))) return false;
    const haystack = fold([park.name, park.city, park.province, provinces[park.province], park.aliases,
      ...park.kinds.map(k => categories[k])].join(' '));
    return words.every(word => haystack.includes(word));
  });
}

// Anchor clusters on a member, keeping every pin independently selectable on small maps.
export function clusters(parks, width, height) {
  const groups = [];
  for (const park of parks) {
    const p = position(park);
    const x = Math.max(17, Math.min(width - 17, p.x * width));
    const y = Math.max(17, Math.min(height - 17, p.y * height));
    const near = groups.find(g => Math.abs(g.x - x) < 35 && Math.abs(g.y - y) < 35);
    if (near) near.parks.push(park);
    else groups.push({x, y, parks:[park]});
  }
  return groups;
}

export const isFormer = park => park.kinds.includes('closed');
export function linkedPark(parks, hash) {
  const id = new URLSearchParams(hash.replace(/^#/, '')).get('park');
  return parks.find(p => p.id === id);
}

// Exact integer cents at input. Accept a comma or a period as decimal separator.
function cents(text) {
  const m = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(text.trim());
  return m ? Number(m[1] + (m[2] || '').padEnd(2, '0')) : NaN;
}
export function estimate(regular, other, rate, second, extras) {
  if (![regular,other].every(n => /^\d+$/.test(n) && Number.isSafeInteger(+n)) ||
      !Number.isSafeInteger(+regular + +other) || +regular + +other < 1)
    return {error:'Enter whole numbers for both groups, with at least one visitor.'};
  if ((+regular && !rate.trim()) || (+other && !second.trim()))
    return {error:'Enter a ticket cost for each group, or 0 for free entry.'};
  const values = [+regular ? cents(rate) : 0, +other ? cents(second) : 0, extras.trim() ? cents(extras) : 0];
  if (!values.every(Number.isSafeInteger))
    return {error:'Use non-negative dollar amounts with up to two decimal places.'};
  const total = values[0] * regular + values[1] * other + values[2];
  if (!Number.isSafeInteger(total) || total > 10**14)
    return {error:'This estimate is too large. Check the group sizes and costs.'};
  return {total, each:Math.round(total / (+regular + +other))};
}
