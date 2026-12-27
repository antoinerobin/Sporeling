// Sporeling boot: load the save, wire up the page, credit time away, start the loop.
import * as G from './game/index.js';
import { S, setState } from './ui/state.js';
import { loadSave, backup, save, watchOtherTabs } from './ui/save.js';
import { initColony } from './ui/colony.js';
import { initProducers } from './ui/producers.js';
import { initUpgrades } from './ui/upgrades.js';
import { initMutations } from './ui/mutations.js';
import { initTabs } from './ui/tabs.js';
import { initPrestige } from './ui/prestige.js';
import { initVoid } from './ui/void.js';
import { initPanspermia } from './ui/panspermia.js';
import { initChallenges } from './ui/challenges.js';
import { initSymbionts } from './ui/symbionts.js';
import { initGlowcaps } from './ui/glowcaps.js';
import { initHints } from './ui/hints.js';
import { initGoal } from './ui/goal.js';
import { initKeys } from './ui/keys.js';
import { initReleaseNotes } from './ui/release-notes.js';
import { initOptions, applySettings } from './ui/options.js';
import { initLang } from './ui/lang.js';
import { checkAch } from './ui/feats.js';
import { timeAway } from './ui/offline.js';
import { render } from './ui/render.js';
import { resetClock, startLoop } from './ui/loop.js';

initLang(); // before anything builds text
setState(loadSave() || G.newState(Date.now()));
initGlowcaps();
initProducers();
initUpgrades();
initMutations();
initTabs();
initColony();
initPrestige();
initVoid();
initPanspermia();
initChallenges();
initSymbionts();
initHints();
initGoal();
initKeys();
initReleaseNotes();
initOptions();
applySettings();

backup(); // the save from the last session, before this one overwrites it
const away = (Date.now() - S.lastSave) / 1000;
resetClock();
G.markDay(S, new Date());
checkAch(); // feats already earned before the time away
timeAway(away);
render();
save();
watchOtherTabs();
startLoop();
