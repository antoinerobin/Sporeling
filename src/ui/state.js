// The live game state, shared by every UI module. Importers see `S` change after setState (ES live binding).
export let S = null;
export function setState(next) { S = next; }
