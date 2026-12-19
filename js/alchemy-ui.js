// Alchemy uses the same sources, prints and PCs as the belt. Selecting a
// known result is navigation only. Loading it onto a PC is a separate choice.
const Lab = (() => {
  const el = id => document.getElementById(id);
  const shelf = el("labLibrary"), search = el("labSearch");
  const tree = el("labBranches"), list = el("labOutcomes");
  const pc = el("labPC"), install = el("labInstall"), canvas = el("labView");
  const names = {
    card: "Rookie Card", homework: "Homework", diary: "Diary", tape: "Demo Tape",
    album: "Photo Album", starter: "Sourdough", painting: "Painting", novel: "Novel",
    vase: "Vase", voice: "Voice", statue: "Statue", bonsai: "Bonsai", dinosaur: "Dinosaur",
    game: "Video Game", laws: "Laws", movies: "Movies", songs: "Songs", wave: "Great Wave",
    languages: "Languages", seeds: "Seed Vault", mammoth: "Mammoth", seagod: "Sea God", itself: "Itself",
  };
  const name = art => PRINT_BY_ART.get(art)?.name || names[art];
  const tier = Recipes.quality;
  const percent = art => "+" + Math.round(qualityBonus(art) * 100) + "%";
  const tiles = new Map();
  const room = el("labRoom");
  let active, suggested, opened, view, request = 0, key, book, pending;

  function node(tag, text, cl) {
    const n = document.createElement(tag);
    if (text) n.textContent = text;
    if (cl) n.className = cl;
    return n;
  }
  function chip(art) {
    const b = node("button");
    b.type = "button";
    b.dataset.art = art;
    b.setAttribute("aria-pressed", art === active);
    b.append(Studio.icon(art, 28), node("span", name(art)));
    b.onclick = () => select(art);
    return b;
  }
  function arrows() {
    el("labPrev").disabled = shelf.scrollLeft < 1;
    el("labNext").disabled = shelf.scrollLeft + shelf.clientWidth >= shelf.scrollWidth - 1;
  }
  // Rotating a phone changes both the width and number of visible items.
  // Re-anchor on the selected print instead of keeping a stale pixel offset.
  function centerShelf() {
    if (!opened) return;
    const current = shelf.querySelector('[aria-pressed="true"]');
    shelf.scrollLeft = search.value.trim() || !current ? 0 :
      current.offsetLeft - (shelf.clientWidth - current.offsetWidth) / 2;
    arrows();
  }
  new ResizeObserver(centerShelf).observe(shelf);
  function library() {
    const term = search.value.trim().toLowerCase();
    const options = collection();
    const focused = shelf.contains(document.activeElement) ? document.activeElement.dataset.art : null;
    const items = options.filter(art => name(art).toLowerCase().includes(term)).map(art => {
      if (!tiles.has(art)) tiles.set(art, chip(art));
      const b = tiles.get(art);
      b.setAttribute("aria-pressed", art === active);
      b.tabIndex = -1;
      return b;
    });
    shelf.replaceChildren(...items);
    if (!items.length) shelf.append("No matching items");
    const current = shelf.querySelector('[aria-pressed="true"]');
    if (items.length) (current || items[0]).tabIndex = 0;
    centerShelf();
    if (focused) tiles.get(focused)?.focus({ preventScroll: true });
    set("labCount", book.size + " / " + PRINT_BY_ART.size + " discovered");
  }
  const collection = () => G.alchemy.map(row => row.art).reverse().concat(fedList().map(p => p.feed.art));
  function nextDiscovery() {
    const items = collection(), known = new Set(items);
    return items.find(id => Recipes.branches(id).some(r => known.has(r.partner) && !known.has(r.product.art)));
  }
  search.oninput = () => { library(); Studio.watchIcons(); };
  search.onkeydown = e => {
    if (e.key === "Enter") shelf.firstElementChild?.click();
  };
  shelf.onkeydown = e => {
    const b = e.key === "ArrowRight" ? e.target.nextElementSibling :
      e.key === "ArrowLeft" ? e.target.previousElementSibling : null;
    if (!b) return;
    e.preventDefault();
    e.target.tabIndex = -1;
    b.tabIndex = 0;
    b.focus();
  };
  shelf.onscroll = arrows;
  el("labPrev").onclick = () => { shelf.scrollLeft -= shelf.clientWidth * .8; };
  el("labNext").onclick = () => { shelf.scrollLeft += shelf.clientWidth * .8; };

  async function preview(art, pair) {
    const seq = ++request, fallback = el("labFallback");
    view?.hide();
    el("labDrag").hidden = true;
    canvas.style.visibility = "hidden";
    fallback.replaceChildren(...(pair || [art]).map(id => Art.make(id, 0, 128)));
    function reveal() {
      if (seq !== request || !pending) return;
      const fresh = pending.fresh;
      endOrbit();
      present(art);
      room.classList.add("revealed");
      if (fresh) Sfx.match(tier(art));
    }
    try {
      if (!window.Scene3D?.printGeometry) return;
      if (!view) {
        const { createAlchemyView } = await import("./alchemy-view.js");
        if (seq !== request) return;
        view = createAlchemyView(canvas);
      }
      const ready = await view.show(art, pair, pair ? reveal : null);
      if (ready && seq === request) {
        canvas.style.visibility = "visible";
        fallback.replaceChildren();
        el("labDrag").hidden = false;
      }
    } catch (error) {
      console.warn("Using illustrated preview", error);
    } finally {
      if (seq === request && pair && canvas.style.visibility === "hidden") {
        fallback.replaceChildren(Art.make(art, 0, 128));
        reveal();
      }
    }
  }

  // Save the discovery on click, then wait for physical contact to open
  // its card. Dismissing the card or skipping never rolls another copy.
  function combine(partner) {
    if (pending) return;
    const pair = [active, partner], result = Alchemy.combine(...pair);
    if (!result) return;
    if (result.fresh) save();
    pending = result;
    room.classList.remove("revealed");
    room.classList.add("combining");
    el("labPair").replaceChildren(node("span", name(active)), "+", node("span", name(partner)));
    el("labProgress").hidden = el("labPair").hidden = false;
    if (list.querySelector(":focus-visible")) el("labSkip").focus({ preventScroll: true });
    tree.inert = true;
    el("studio").scrollTop = 0;
    preview(result.product.art, pair);
  }
  function endOrbit() {
    const keyboard = el("labSkip").matches(":focus-visible");
    pending = null;
    room.classList.remove("combining");
    el("labProgress").hidden = el("labPair").hidden = true;
    tree.inert = false;
    if (keyboard && opened) el("labName").focus({ preventScroll: true });
  }
  el("labSkip").onclick = () => {
    if (pending) select(pending.product.art);
  };

  // Each fork uses the first recipe the player actually discovered. Trace
  // earlier pairs upward, keeping two readable columns even at max depth.
  function ingredients(art, side = "center") {
    const { a, b } = book.get(art);
    const fork = node("div", null, "lab-fork");
    const pair = node("div", null, "lab-inputs");
    fork.dataset.side = side;
    pair.setAttribute("role", "group");
    pair.setAttribute("aria-label", "Ingredients for " + name(art));
    for (const id of [a, b]) {
      const row = node("div", null, "lab-node");
      const step = node("button", null, "lab-step");
      step.type = "button";
      step.dataset.art = id;
      step.append(Studio.icon(id, 31), node("b", name(id)));
      // Put the recipe we came from first so the player can retrace it.
      step.onclick = () => select(id, id === a ? b : a);
      row.append(step);
      if (book.has(id)) {
        const fold = node("button", null, "lab-fold");
        fold.type = "button";
        fold.title = "Ingredients for " + name(id);
        fold.setAttribute("aria-label", fold.title);
        fold.setAttribute("aria-expanded", "false");
        fold.onclick = () => {
          const expand = fold.getAttribute("aria-expanded") !== "true";
          pair.querySelector('[aria-expanded=true]')?.setAttribute("aria-expanded", "false");
          pair.previousElementSibling?.remove();
          if (expand) {
            const earlier = ingredients(id, id === a ? "left" : "right");
            fold.setAttribute("aria-expanded", "true");
            fork.prepend(earlier);
            // Reveal only the newly added pair. The game underneath stays put.
            const offset = earlier.getBoundingClientRect().top - tree.getBoundingClientRect().top;
            if (offset < 0) tree.scrollTop += offset;
            Studio.watchIcons();
          }
        };
        row.append(fold);
      }
      pair.append(row);
    }
    fork.append(pair);
    return fork;
  }

  // Point to the first missing step of a special recipe, without granting
  // the player an untrained source or disclosing a hidden result.
  function hint(art, options, goal) {
    if (options.has(art)) return;
    function action(text, onClick) {
      const b = node("button", null, "lab-hint");
      b.type = "button";
      if (goal && goal !== art) b.append(node("small", "Next step toward " + name(goal)));
      b.append(text);
      b.onclick = onClick;
      return b;
    }
    const pair = Recipes.parents(art);
    if (!pair) {
      const p = FEEDS.find(p => p.feed.art === art);
      if (p === nextFeed() && p.stage <= G.stage) {
        const ready = atScanner(p);
        return action(ready ? "Train " + name(art) + " at the shredder →" :
          "Find " + name(art) + " " + p.feed.found + " and train it on a PC →", () => {
          Studio.close();
          if (ready && Phone.enabled() && !el("dockTrain").hidden) {
            if (Phone.panel() !== "train") el("dockTrain").click();
            return;
          }
          const target = !el("shred").hidden ? el("shred") :
            !el("feedPC").hidden ? el("feedPC") : el("viewport");
          target.scrollIntoView({ block: "nearest" });
          target.focus({ preventScroll: true });
        });
      }
      const why = goal ? "For " + name(goal) + ", train " : "Train ";
      return node("p", why + name(art) + " in " + STAGES[p.stage].name + ".");
    }
    const missing = pair.find(a => !Alchemy.known(a));
    if (missing) return hint(missing, options, goal);
    return action(name(pair[0]) + " + " + name(pair[1]) + " → " + name(art),
      () => select(pair[0], pair[1]));
  }

  function entry(art, detail) {
    const box = node("span"), copy = node("span");
    copy.append(node("b", art ? name(art) : "Mystery print"));
    if (detail) copy.append(node("small", detail));
    box.append(art ? Studio.icon(art, 34) : node("i", "?"), copy);
    return box;
  }

  function branch(partner, art, show, locked) {
    const found = book.has(art), visible = show || found;
    const item = node("li"), row = node(locked ? "div" : "button", null, "lab-branch");
    row.classList.toggle("lab-future", !!locked);
    row.classList.toggle("special", partner === suggested);
    row.classList.toggle("known", found);
    const result = visible ? percent(art) + " income" : "Quality " + tier(art);
    row.append(entry(partner, locked), node("strong", "→"), entry(visible ? art : null, result));
    if (found) row.append(node("small", "View"));
    if (!locked) {
      row.type = "button";
      row.dataset.art = partner;
      const label = (found ? "View " + name(art) + " made with " + name(partner) :
        "Combine " + name(active) + " with " + name(partner) + " for " +
        (visible ? name(art) : "a mystery print")) + ", " + result;
      row.setAttribute("aria-label", label);
      row.onclick = () => found ? select(art) : combine(partner);
    }
    item.append(row);
    return item;
  }

  function branches() {
    tree.setAttribute("aria-label", "Combo tree for " + name(active));
    const history = el("labHistory");
    history.replaceChildren();
    if (book.has(active)) history.append(ingredients(active));
    el("labCurrent").replaceChildren(Studio.icon(active, 32), node("b", name(active)));
    outcomes();
    tree.scrollTop = 0;
  }

  function outcomes() {
    const show = el("labResults").checked, partners = Recipes.branches(active);
    const available = partners.filter(r => Alchemy.known(r.partner));
    const options = new Set(available.map(r => r.product.art));
    el("labResults").parentElement.hidden = !partners.length;
    list.replaceChildren();
    if (options.size) {
      const head = node("div", null, "lab-columns");
      head.append(node("span", "Combine with"), node("span", "Result"),
        node("small", options.size + (options.size === 1 ? " combo" : " combos")));
      list.append(head);
    } else {
      const note = !partners.length ? (tier(active) === Recipes.maxQuality ? "Maximum quality reached." : "This recipe is complete.") :
        M.fed === 1 ? "Train a second source to combine." : "Find another ingredient to combine.";
      list.append(node("div", note, "lab-empty"));
    }
    choices(partners, available, options, show);
    Studio.watchIcons();
  }

  function choices(partners, available, options, show) {
    // Prioritize a requested pair, then fresh results with the highest bonus.
    const score = r => r.partner === suggested ? -1 : book.has(r.product.art) ? 1 : 0;
    available.sort((a, b) => score(a) - score(b) ||
      (show ? qualityBonus(b.product.art) - qualityBonus(a.product.art) : 0));
    const seen = new Set(), extras = [], limbs = node("ul", null, "lab-choices");
    for (const {partner, product} of available) {
      if (seen.has(product.art)) extras.push({partner, product});
      else limbs.append(branch(partner, product.art, show));
      seen.add(product.art);
    }
    const upcoming = [];
    if (!options.size && partners.length) {
      for (const p of FEEDS) {
        const art = p.feed.art, result = Recipes.get(active, art);
        if (!result || Alchemy.known(art)) continue;
        limbs.append(branch(art, result.art, show, STAGES[p.stage].name));
        upcoming.push(art);
        if (upcoming.length === 3) break;
      }
    }
    // A path that needs another discovery can still preview its destination.
    // Keep undiscovered ingredients private when result previews are off.
    const missing = show && !upcoming.length && partners.find(r => !Recipes.base(r.product.art) &&
      !Alchemy.known(r.partner) && !book.has(r.product.art));
    if (!options.size && missing) limbs.append(branch(missing.partner, missing.product.art, show, "Make first"));
    if (limbs.childElementCount) list.append(limbs);
    if (extras.length) {
      const more = node("button", "Show " + extras.length + (extras.length === 1 ? " alternate recipe" : " alternate recipes"), "lab-more");
      more.type = "button";
      more.onclick = () => {
        for (const {partner, product} of extras) limbs.append(branch(partner, product.art, show));
        if (more.matches(":focus-visible")) limbs.children[seen.size].firstChild.focus();
        more.remove();
        Studio.watchIcons();
      };
      list.append(more);
    }
    const next = nextFeed()?.feed.art;
    const tip = missing && hint(missing.partner, options, options.size ? missing.product.art : missing.partner);
    if (upcoming.includes(next)) list.append(hint(next, options));
    else if (tip) list.append(tip);
    if (!options.size) {
      const start = nextDiscovery();
      if (start) {
        const b = node("button", "Explore " + name(start) + " →", "lab-more");
        b.type = "button";
        b.onclick = () => select(start);
        list.append(b);
      } else if (!tip && next && !upcoming.includes(next)) list.append(hint(next, options));
    }
  }
  el("labResults").onchange = outcomes;

  function quote() {
    if (!tier(active)) return;
    const q = M.printers.find(p => p.id === pc.value);
    if (!q) return;
    const current = q.featured, diff = qualityBonus(active) - q.bonus;
    set("labValue", copyDollars(comboValue(q, active)));
    install.disabled = current === active || diff < 0;
    set("labInstall", current === active ? "Loaded" : current ? "Replace" : "Load on PC");
    const gain = q.rate * q.baseWorth * diff;
    const change = gain * perWorth() * SPEED;
    const note = current === active ? "Printing on " + q.name + " " + q.ver :
      diff < 0 ? name(current) + " is worth more" :
      (current ? "Replaces " + name(current) + " · " : "") + (!diff ? "Same income" :
        change < 10 ? "+$" + change.toFixed(2) + "/s" : perSec(gain));
    set("labGain", note);
  }
  pc.onchange = quote;
  install.onclick = () => {
    const id = pc.value;
    if (!Alchemy.assign(active, id)) return;
    const q = M.printers.find(p => p.id === id);
    save();
    update();
    Sfx.feed();
    window.Scene3D?.sample(q.items[0].feed.art, featuredPrint(q, true));
    quote();
  };

  function bookKey() {
    return [Alchemy.count(), M.fed, !!window.Scene3D?.printGeometry].join("/");
  }
  function populate() {
    key = bookKey();
    book = new Map(G.alchemy.map(row => [row.art, row]));
    library();
  }
  function present(art, partner) {
    const keyboard = tree.querySelector(":focus-visible");
    active = art;
    // A hinted recipe stays first when loading the 3D assets repaints the list.
    suggested = partner;
    search.value = "";
    populate();
    set("labName", name(art));
    const printer = trainedOn(art);
    el("labOrigin").hidden = !printer;
    if (printer) set("labOrigin", "Trained on " + printer.name + " " + printer.ver);
    const level = tier(art);
    room.dataset.tier = level;
    const profile = Recipes.profile(art);
    el("labFacts").hidden = !profile;
    if (profile) {
      const {rarity, color, finish} = profile;
      room.style.setProperty("--rarity", color);
      room.style.setProperty("--finish", finish.color);
      set("labRarity", rarity);
      set("labFinish", finishLabel(finish));
      el("labFinish").dataset.finish = finish.id;
      el("labFacts").title = "Every copy keeps this finish. Each print can roll up to two extra modifiers.";
    }
    set("labQuality", level ? "Quality " + level + " · " + percent(art) + " income" : "Trained source");
    el("labLoad").hidden = !level || !M.printers.length;
    branches();
    quote();
    if (keyboard) el("labName").focus({ preventScroll: true });
  }
  function select(art, partner) {
    if (!Alchemy.known(art)) return;
    if (document.activeElement === search && Phone.enabled()) search.blur();
    endOrbit();
    room.classList.remove("revealed");
    present(art, partner);
    preview(art);
    if (room.getBoundingClientRect().top < 0) el("studio").scrollTop = 0;
  }
  function refresh() {
    if (!opened || pending) return;
    if (key !== bookKey()) {
      populate();
      branches();
      if (!view && window.Scene3D?.printGeometry) preview(active);
    }
    quote();
  }
  function open(art, partner) {
    opened = true;
    const old = pc.value;
    pc.replaceChildren(...M.printers.map(q => new Option(q.name + " " + q.ver, q.id)));
    if (M.printers.some(q => q.id === old)) pc.value = old;
    if (Alchemy.known(art)) return select(art, partner);
    if (Alchemy.known(active)) return select(active);
    // Start on a recent print with both a recipe and an untried route.
    select(nextDiscovery() || G.alchemy.at(-1)?.art || fedList().at(-1)?.feed.art);
  }
  function close() {
    opened = false;
    if (pending) active = pending.product.art;
    endOrbit();
    tiles.clear();
    shelf.replaceChildren();
    el("labHistory").replaceChildren();
    el("labCurrent").replaceChildren();
    list.replaceChildren();
    request++;
    view?.hide();
  }
  window.addEventListener("editions", () => {
    if (!opened || pending) return;
    // Late illustrations must not collapse a tree or move a focused branch.
    for (const icon of el("studio-alchemy").querySelectorAll("canvas[data-print-icon]:not(.voxel-icon)")) {
      if (icon.width > 1) Art.draw(icon, icon.dataset.printIcon, 0, null, 64);
    }
    if (!el("labDrag").hidden) return;
    el("labFallback").replaceChildren(Art.make(active, 0, 128));
  });
  return { open, close, refresh };
})();
