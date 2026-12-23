// " · 3m 12s" until `cost` is affordable at `rate` spores/s; '' when affordable or not growing.
import * as G from '../game/index.js';
import { S } from './state.js';

export function eta(cost, rate) {
  if (cost <= S.spores || !(rate > 0)) return '';
  const sec = Math.ceil((cost - S.spores) / rate);
  return ' · ' + (sec > 100 * 86400 ? G.t('100d+') : G.fmtTime(sec));
}
