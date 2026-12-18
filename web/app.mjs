import {categories, provinces, matches, clusters, linkedPark, isFormer, estimate} from './model.mjs';

const $ = id => document.getElementById(id);
const {parks, compareLimit} = JSON.parse($('directory').textContent);
let found = parks;
let subset = null;
let selected = linkedPark(parks, location.hash) ?? parks[0];
const plan = new Map();
const cad = new Intl.NumberFormat('en-CA', {style:'currency', currency:'CAD'});
const price = cents => cad.format(cents / 100);
const place = park => park.city + ', ' + park.province;
function el(tag, text, css) {
  const item = document.createElement(tag);
  if (text) item.textContent = text;
  if (css) item.className = css;
  return item;
}
function action(text, handler, css) {
  const button = el('button', text, css);
  button.addEventListener('click', handler);
  return button;
}
function external(park, text) {
  const a = el('a', text);
  a.href = park.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}

for (const [key, name] of Object.entries(provinces))
  if (parks.some(p => p.province === key)) $('province').add(new Option(name, key));
for (const [key, name] of Object.entries(categories))
  if (parks.some(p => p.kinds.includes(key))) $('type').add(new Option(name, key));

function paintMap() {
  const map = $('map');
  const pins = $('pins');
  pins.replaceChildren();
  for (const group of clusters(found, map.clientWidth, map.clientHeight)) {
    const active = group.parks.includes(selected);
    const pin = action(String(group.parks.length), () => {
      subset = group.parks;
      selectPark(subset[0]);
      if (subset.length > 1) {
        $('choices').querySelector('button').focus({preventScroll:true});
        $('list').scrollIntoView({block:'nearest'});
      } else {
        $('park-name').focus({preventScroll:true});
        $('ticket').scrollIntoView({block:'nearest'});
      }
    }, 'pin');
    pin.style.left = group.x + 'px';
    pin.style.top = group.y + 'px';
    pin.title = group.parks.map(p => p.name + (isFormer(p) ? ' (closed)' : '')).join(', ');
    pin.setAttribute('aria-label', 'Show ' + pin.title);
    pin.setAttribute('aria-pressed', String(active));
    pins.append(pin);
  }
}

function paintList() {
  $('list-heading').textContent = subset ? 'Places under this pin' : 'Choose a stop';
  $('ungroup').hidden = !subset;
  const choices = $('choices');
  choices.replaceChildren();
  for (const park of subset ?? found) {
    const button = action('', () => selectPark(park, true));
    button.setAttribute('aria-pressed', String(park === selected));
    const category = isFormer(park) ? 'Closed' : categories[park.kinds[0]];
    button.append(el('strong', park.name), el('span', place(park) + ' · ' + category));
    choices.append(button);
  }
  if (!found.length) choices.append(el('p', 'Try another name or reset the filters.'));
  const closed = found.filter(isFormer).length;
  $('status').textContent = found.length + (found.length === 1 ? ' result' : ' results')
    + (closed ? ' · ' + closed + ' permanently closed' : '')
    + (subset ? ' · ' + subset.length + ' under this pin' : '');
}

function updateButton() {
  const included = plan.has(selected);
  const full = plan.size >= compareLimit && !included;
  $('add').disabled = full;
  $('add').textContent = included ? 'Remove from plan' : full ? 'Plan full' : '+ Add to plan';
  $('compare').hidden = plan.size === 0;
  $('plan-count').textContent = plan.size;
  $('empty-plan').hidden = plan.size > 0;
  $('print').disabled = plan.size === 0;
}

function selectPark(park, interact=false) {
  selected = park;
  $('notice').textContent = '';
  $('ticket').hidden = !park;
  $('map-panel').hidden = !park;
  if (park) {
    const historical = isFormer(park);
    $('location').textContent = place(park);
    $('serial').textContent = '№ ' + String(parks.indexOf(park) + 1).padStart(3, '0');
    $('park-name').textContent = park.name;
    $('tags').replaceChildren(...park.kinds.map(k => el('span', categories[k], k)));
    $('hint').textContent = park.tip;
    $('operator').href = park.url;
    $('operator').textContent = historical ? 'Read history ↗' : 'Operator website ↗︎';
    $('caution').hidden = historical;
    $('add').hidden = historical;
    $('permalink').href = '#park=' + park.id;
    paintMap();
    if (interact) {
      $('park-name').focus({preventScroll:true});
      $('ticket').scrollIntoView({block:'nearest'});
    }
  }
  updateButton();
  paintList();
}

function filter(useLink=false) {
  subset = null;
  found = matches(parks, {query:$('query').value, province:$('province').value, type:$('type').value});
  selectPark((useLink && linkedPark(parks, location.hash)) || found[0]);
}
function reset(useLink=false) {
  for (const id of ['query','province','type']) $(id).value = '';
  filter(useLink);
}
$('query').addEventListener('input', () => filter());
for (const id of ['province', 'type']) $(id).addEventListener('change', () => filter());
$('reset').onclick = () => { reset(); $('query').focus(); };
$('ungroup').onclick = () => {
  subset = null;
  paintList();
  $('choices').querySelector('[aria-pressed="true"]')?.focus();
};
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('permalink').href);
    $('notice').textContent = 'Park link copied.';
  } catch {
    $('notice').textContent = 'Use the Park link to copy the address.';
    $('permalink').focus();
  }
};
function followLink() {
  if (!linkedPark(parks, location.hash)) return;
  reset(true);
  $('ticket').scrollIntoView({block:'nearest'});
}
window.addEventListener('hashchange', followLink);
$('permalink').addEventListener('click', () => {
  if ($('permalink').hash === location.hash) followLink();
});

// Keep group inputs shared. Each comparison column has independent rates and extras.
function calculate() {
  const totals = [];
  const a = $('regular').value.trim();
  const b = $('other').value.trim();
  for (const {inputs, output} of plan.values()) {
    inputs[0].disabled = /^0+$/.test(a);
    inputs[1].disabled = /^0+$/.test(b);
    const value = estimate(a, b, ...inputs.map(i => i.value));
    output.textContent = value.error || price(value.total) + ' total · ' + price(value.each) + ' each';
    if (!value.error) totals.push(value.total);
  }
  let difference = '';
  if (totals.length === plan.size && totals.length > 1) {
    const gap = Math.max(...totals) - Math.min(...totals);
    difference = gap ? price(gap) + ' between the lowest and highest estimates.' : 'All estimates are equal.';
  }
  $('difference').textContent = difference;
}
function remove(park) {
  plan.get(park).column.remove();
  plan.delete(park);
  updateButton();
  calculate();
}
function add(park) {
  if (!park || isFormer(park) || plan.size >= compareLimit) return;
  const column = el('article');
  const heading = el('h3', park.name);
  heading.id = 'heading-' + park.id;
  column.setAttribute('aria-labelledby', heading.id);
  column.append(heading, el('div', place(park)), el('p', park.kinds.map(k => categories[k]).join(' · ')),
    external(park, 'Check admission ↗'), el('p', park.tip, 'trip-tip'));
  const inputs = ['Ticket A · per person', 'Ticket B · per person', 'Extras · whole group'].map((title, i) => {
    const label = el('label', title);
    const input = el('input');
    input.id = park.id + '-' + ['rate', 'second', 'extras'][i];
    input.inputMode = 'decimal';
    input.placeholder = i === 2 ? 'Parking, food, rentals' : 'CAD';
    input.autocomplete = 'off';
    input.addEventListener('input', calculate);
    label.append(input);
    column.append(label);
    return input;
  });
  const output = el('output');
  const clear = action('Remove', () => {
    remove(park);
    ($('budgets').querySelector('button') ?? $('empty-plan').querySelector('a')).focus();
  }, 'plain');
  clear.setAttribute('aria-label', 'Remove ' + park.name);
  column.append(output, clear);
  $('budgets').append(column);
  plan.set(park, {column, inputs, output});
  updateButton();
  calculate();
}

$('add').onclick = () => {
  if (plan.has(selected)) {
    remove(selected);
    $('notice').textContent = 'Removed from the plan.';
  } else {
    add(selected);
    $('notice').textContent = 'Added. Choose another park or see your plan below.';
  }
};
for (const id of ['regular', 'other']) $(id).addEventListener('input', calculate);
$('print').onclick = () => window.print();
window.addEventListener('beforeprint', () => {
  $('paper').textContent = $('notes').value;
});
$('limit').textContent = compareLimit;
document.querySelector('.interactive').hidden = false;
reset(true);
new ResizeObserver(paintMap).observe($('map'));
