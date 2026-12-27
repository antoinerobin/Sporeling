// Redraws the page from S. Tabs that are closed are skipped.
import { renderColony } from './colony.js';
import { renderGoal } from './goal.js';
import { renderProducers } from './producers.js';
import { renderUpgrades, resetUpgrades } from './upgrades.js';
import { renderPrestige } from './prestige.js';
import { renderVoid } from './void.js';
import { renderPanspermia, renderStars } from './panspermia.js';
import { renderMutations, renderMutationBadge } from './mutations.js';
import { renderChallenges, renderChallengeBar } from './challenges.js';
import { renderSymbionts, renderSymbiontBadge } from './symbionts.js';
import { renderFeats, renderFeatBadge, resetFeats } from './feats.js';
import { renderStats, resetStats } from './stats.js';
import { tabOpen, renderTabs } from './tabs.js';
import { renderHints } from './hints.js';
import { renderOptions } from './options.js';

export function render() {
  const now = Date.now();
  renderTabs();
  renderColony(now);
  renderGoal(now);
  renderProducers(now);
  renderUpgrades(now);
  renderPrestige(now);
  renderVoid();
  renderPanspermia();
  renderChallengeBar();
  renderMutationBadge();
  renderSymbiontBadge();
  if (tabOpen('mutations')) { renderMutations(); renderStars(); }
  if (tabOpen('challenges')) renderChallenges();
  if (tabOpen('symbionts')) renderSymbionts(now);
  if (tabOpen('achievements')) renderFeats();
  renderFeatBadge();
  if (tabOpen('stats')) renderStats(now);
  if (tabOpen('options')) renderOptions();
  renderHints();
}

// Render with every cache dropped: after a reset, an import, a setting change or a tab switch.
export function refreshAll() { resetUpgrades(); resetFeats(); resetStats(); render(); }
