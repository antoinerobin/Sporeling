// Worlds: picking the next one, the current one and the mastered ones under the Panspermia button, and announcing mastery.
import * as G from '../game/index.js';
const { t } = G;
import { $, el, setText } from './dom.js';
import { S } from './state.js';
import { toast } from './toast.js';
import { play } from './sound.js';
import { save } from './save.js';
import { refreshAll } from './render.js';

// The three choices as radio buttons for the Panspermia dialog. `picked()` is the id of the chosen one.
export function worldPicker() {
  const box = el('fieldset', 'worlds'), first = G.autoWorld(S);
  box.append(el('legend', null, t('Pick your next world')));
  for (const id of G.worldChoices(S)) {
    const w = G.WORLD_BY_ID[id], label = el('label', 'world'), radio = el('input'), text = el('span');
    radio.type = 'radio'; radio.name = 'world'; radio.value = id; radio.checked = id === first;
    text.append(el('b', null, `${w.icon} ${w.name}`), el('span', 'small', w.trait),
      el('span', 'muted small', t(S.mastered[id] ? '✓ Mastered: {bonus}' : 'Master it at {at} Spores of the Void: {bonus}', { at: G.MASTERY_AT, bonus: w.mastery })));
    label.append(radio, text);
    box.append(label);
  }
  return { box, picked: () => box.querySelector(':checked').value };
}

// Called from the game loop: announces a world that was just mastered.
export function checkMastery() {
  const w = G.checkMastery(S);
  if (!w) return;
  play('jingle');
  toast(t('{icon} {world} mastered! In every world from now on: {bonus}', { icon: w.icon, world: w.name, bonus: w.mastery }));
  save(); refreshAll();
}

export function renderWorlds() {
  const w = G.WORLD_BY_ID[S.world], ul = $('planets'), key = Object.keys(S.mastered).join() + S.world;
  setText($('world-info'), `${w.icon} ${w.name}: ${w.trait}`);
  if (ul.dataset.key === key) return;
  ul.dataset.key = key;
  ul.replaceChildren(...G.WORLDS.map(x => {
    const got = !!S.mastered[x.id], li = el('li'), planet = el('span', `planet${got ? ' got' : ''}${x.id === S.world ? ' here' : ''}`, got ? x.icon : '');
    planet.style.setProperty('--planet', x.sky);
    planet.title = `${x.name}: ${got ? t('mastered') : t('not mastered')}. ${x.mastery}`;
    planet.setAttribute('role', 'img'); planet.setAttribute('aria-label', planet.title);
    li.append(planet);
    return li;
  }));
}
