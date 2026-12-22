// Anonymous milestone counts (GoatCounter, loaded async in index.html; a no-op if blocked or not loaded yet).
export const track = name => window.goatcounter?.count?.({ path: name, event: true });
