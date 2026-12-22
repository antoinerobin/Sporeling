// Redraws the page from S. Tabs that are closed are skipped.
import { renderColony } from './colony.js';
import { renderProducers } from './producers.js';
import { renderUpgrades, resetUpgrades } from './upgrades.js';
import { renderPrestige } from './prestige.js';
import { renderVoid } from './void.js';
import { renderMutations } from './mutations.js';
import { renderChallenges, renderChallengeBar } from './challenges.js';
import { renderFeats, resetFeats } from './feats.js';
import { renderStats, resetStats } from './stats.js';
import { tabOpen } from './tabs.js';

export function render() {
  const now = Date.now();
  renderColony(now);
  renderProducers(now);
  renderUpgrades(now);
  renderPrestige(now);
  renderVoid();
  renderChallengeBar();
  if (tabOpen('mutations')) { renderMutations(); renderChallenges(); }
  if (tabOpen('achievements')) renderFeats();
  if (tabOpen('stats')) renderStats(now);
}

// Render with every cache dropped: after a reset, an import, a setting change or a tab switch.
export function refreshAll() { resetUpgrades(); resetFeats(); resetStats(); render(); }
