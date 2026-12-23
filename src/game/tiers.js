import { localize } from './i18n.js';

// The producers, cheapest first. Ids are stored in saves: never rename or reuse them.
export const TIERS = [
  { id: 'hypha',     name: 'Hypha',             icon: '🌱', cost: 12,     rate: 0.3,   flavor: 'A single thread of fungus, quietly digesting.' },
  { id: 'puffball',  name: 'Puffball',          icon: '⚪', cost: 130,    rate: 2.4,   flavor: 'Squeeze gently. Spores everywhere.' },
  { id: 'toadstool', name: 'Toadstool',         icon: '🍄', cost: 1500,   rate: 18,    flavor: 'Red cap, white dots, serious output.' },
  { id: 'mat',       name: 'Mycelial Mat',      icon: '🕸️', cost: 1.8e4,  rate: 120,   flavor: 'A carpet of threads beneath the forest floor.' },
  { id: 'ring',      name: 'Fairy Ring',        icon: '💫', cost: 2.2e5,  rate: 760,   flavor: 'A perfect circle of caps. Nobody knows why.' },
  { id: 'lichen',    name: 'Lichen Colony',     icon: '🌿', cost: 2.8e6,  rate: 4800,  flavor: 'Fungus and algae, splitting rent on a rock.' },
  { id: 'grove',     name: 'Fungal Grove',      icon: '🌳', cost: 3.6e7,  rate: 3e4,   flavor: 'Trees? No. Very tall mushrooms.' },
  { id: 'mind',      name: 'Hive Mind',         icon: '🧠', cost: 5e8,    rate: 2e5,   flavor: 'The network has started to think.' },
  { id: 'bloom',     name: 'Planetary Bloom',   icon: '🌍', cost: 8e9,    rate: 1.4e6, flavor: 'Continents turn soft and spongy.' },
  { id: 'cosmic',    name: 'Cosmic Spore',      icon: '🌌', cost: 1.4e11, rate: 1e7,   flavor: 'Drifting between stars, seeding new worlds.' },
  { id: 'nebula',    name: 'Nebula Mycelium',   icon: '🌠', cost: 2.4e12, rate: 7e7,   flavor: 'Threads strung between stars, glowing faintly.' },
  { id: 'void',      name: 'Void Truffle',      icon: '🕳️', cost: 4.2e13, rate: 5e8,   flavor: 'Grows in the dark between galaxies. Tastes of nothing.' },
  { id: 'singular',  name: 'Spore Singularity', icon: '🌀', cost: 7.5e14, rate: 3.6e9, flavor: 'Every spore that ever was, folded into a point.' },
  // void: only appears once you own that many Spores of the Void.
  { id: 'abyss',     name: 'Abyssal Bloom',     icon: '🌑', cost: 1.3e16, rate: 2.6e10, flavor: 'It came back from the Void, hungrier.', void: 1 },
  { id: 'eclipse',   name: 'Eclipse Cap',       icon: '🌘', cost: 2.3e17, rate: 1.9e11, flavor: 'Its shade falls on suns that have not formed yet.', void: 3 },
  { id: 'mother',    name: 'Mother Spore',      icon: '🥚', cost: 4.2e18, rate: 1.4e12, flavor: 'The first one. It was waiting for you.', void: 5 },
];
localize(TIERS, 'name', 'flavor');
