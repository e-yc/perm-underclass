// Training Combos saves the inputs as well as the result. A model can have
// more than one recipe, and its first successful combination is its history.
const Alchemy = (() => {
  const sources = new Map(FEEDS.map(p => [p.feed.art, p.id]));
  const discovered = art => G.alchemy.some(row => row.art === art);
  const known = art => sources.has(art) ? G.projects[sources.get(art)] === true : discovered(art);
  const count = () => G.alchemy.length;
  const entries = () => G.alchemy.map(({ a, b, art }) => ({ a, b, product: PRINT_BY_ART.get(art) })).reverse();

  function combine(a, b) {
    if (a === b || !known(a) || !known(b)) return null;
    if (a > b) [a, b] = [b, a];
    const product = Recipes.get(a, b);
    if (!product || PRINT_BY_ART.get(product.art) !== product) return null;
    const fresh = !discovered(product.art);
    if (fresh) G.alchemy.push({ a, b, art: product.art });
    return { product, fresh };
  }

  // A sale carries no lineage, so it can only prove a direct source pair.
  function collect(art) {
    if (!PRINT_BY_ART.has(art) || discovered(art)) return false;
    const pair = Recipes.base(art);
    if (!pair || Recipes.get(...pair)?.art !== art) return false;
    return combine(...pair)?.fresh === true;
  }

  function owned(id) {
    return G.slots > 0 && G.printers.some(ids => ids[0] === id);
  }

  function assign(art, id) {
    if (!owned(id) || !discovered(art)) return false;
    const current = G.featured[id];
    if (current === art || qualityBonus(current) > qualityBonus(art)) return false;
    G.featured[id] = art;
    recalc();
    return true;
  }

  // Called after mendPrinters, before recalc. Rebuild from an empty book in
  // chronological order so later entries cannot unlock their own ancestors.
  function restore() {
    const saved = G.alchemy;
    G.alchemy = [];
    if (Array.isArray(saved)) {
      for (const row of saved) {
        if (!PRINT_BY_ART.has(row?.art) || !known(row.a) || !known(row.b)) continue;
        if (Recipes.get(row.a, row.b)?.art === row.art) combine(row.a, row.b);
      }
    }

    // Replay each drop against the recorded monitor, including misses.
    // Only pre-monitor saves should search the original sources for a win.
    const trainedWith = G.trainedWith;
    G.trainedWith = {};
    for (const source of fedList()) {
      const ids = G.printers.find(group => group.includes(source.id));
      const index = ids?.indexOf(source.id);
      if (!index) continue;
      const items = ids.slice(0, index).map(projectById);
      const drop = trainedWith?.[source.id];
      const legacy = typeof drop === "string";
      const partner = legacy ? drop : drop?.partner;
      if (discovered(partner) || items.some(it => it.feed.art === partner)) {
        // The first monitor saves only named the partner. Check which
        // routes were available then, even if a different route to the
        // same product was already in the player's archive.
        const art = Recipes.get(partner, source.feed.art)?.art;
        const won = art && (legacy ? Recipes.previousDrop(partner, source.feed.art) : drop.result === art);
        G.trainedWith[source.id] = { partner, result: won ? art : null };
        if (won) combine(partner, source.feed.art);
        continue;
      }
      const { product } = blendQuote(source, items);
      if (product) collect(product.art);
    }

    const featured = G.featured;
    G.featured = {};
    for (const [id, art] of Object.entries(featured || {})) {
      if (owned(id) && discovered(art)) G.featured[id] = art;
    }
  }

  return { known, combine, collect, assign, restore, entries, count };
})();
