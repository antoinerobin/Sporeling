// " · 3m 12s" until `cost` is affordable at `rate` spores/s; '' when affordable or not growing.
import * as G from '../game/index.js';
import { S } from './state.js';

export const eta = (cost, rate) => (cost <= S.spores || !(rate > 0) ? '' : etaText((cost - S.spores) / rate));
export const etaText = sec => (!(sec > 0) || sec === Infinity ? '' : ' · ' + (sec > 100 * 86400 ? G.t('100d+') : G.fmtTime(Math.ceil(sec))));
