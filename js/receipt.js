import { BASE_ORDER, MAX_ORDER, cartValue, cartPayout, printPayout } from "./buyer-queue.js?v=single-pad";

// The packing line reuses its canvases. Hold a copy of the last shipment
// while its receipt is open, even as new parcels leave the station.
export function makeReceipt(host, extras, dollars) {
  function add(parent, tag, cls, text) {
    const el = document.createElement(tag);
    if (tag === "canvas") el.setAttribute("aria-hidden", "true");
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  }
  const register = add(host, "div", "sale-register");
  const cart = add(register, "button", "cart-summary");
  cart.type = "button";
  cart.setAttribute("aria-controls", "cartReceipt");
  cart.setAttribute("aria-expanded", "false");
  const company = add(cart, "span", "shipment-company");
  const count = add(cart, "span", "cart-count");
  const previews = add(cart, "span", "cart-prints");
  const images = Array.from({length: MAX_ORDER}, () => add(previews, "canvas"));
  const rows = [], portraits = [];
  const price = add(cart, "strong");
  const rate = add(register, "span", "cart-rate");
  const slip = add(host, "section", "sale-receipt print-slip");
  slip.id = "cartReceipt";
  slip.setAttribute("aria-label", "Shipping receipt");
  register.hidden = cart.hidden = slip.hidden = true;
  const mods = new Map(extras.map(mod => [mod.id, mod]));
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  let last = null, items = [], sales, total = "", quantity = "", open = false, pinned = false;
  let overStation = false, overCart = false, timer;

  function copy(dst, src, solid = false) {
    if (dst.width !== src.width) dst.width = src.width;
    if (dst.height !== src.height) dst.height = src.height;
    dst.classList.toggle("voxel-icon", solid);
    const ctx = dst.getContext("2d");
    ctx.clearRect(0, 0, dst.width, dst.height);
    ctx.drawImage(src, 0, 0);
  }

  // Keep both sizes on one frame, even if a pinned order has left the line.
  const repaint = images.map((image, i) => picture => {
    copy(image, picture, true);
    if (open) copy(rows[i], picture, true);
  });
  function display(image, sale, i) {
    image.dataset.payout = printPayout(sale);
    copy(image, sale.c);
    // A pack may finish loading after the sale. Follow the original
    // shipment, never the reusable belt slot or the next parcel's canvas.
    sale.portrait.then(picture => {
      if (!picture || items[i] !== sale) return;
      portraits[i] = picture;
      repaint[i](picture);
    });
  }

  function update(visible, sale, income) {
    const hidden = !visible || (!sale && !income.total);
    if (register.hidden !== hidden) register.hidden = hidden;
    if (hidden) {
      if (open) close();
      return;
    }
    if (rate.textContent !== income.total) {
      rate.textContent = income.total;
      rate.hidden = !income.total;
    }
    // A dispatch is final. New boxes or upgrades cannot change its contents.
    if (open || !sale || last === sale) return;
    last = sale;
    sales = income;
    items = [sale, ...sale.extras];
    portraits.length = 0;
    total = dollars(cartValue(sale));
    cart.dataset.payout = cartPayout(sale);
    cart.hidden = false;
    const capacity = sale.capacity || income.basketSize || BASE_ORDER;
    register.style.setProperty("--basket-size", capacity);
    company.textContent = sale.shop || "Online order";
    company.style.setProperty("--site-bar", sale.site?.bar || "var(--ink)");
    company.style.setProperty("--site-ink", sale.site?.ink || "var(--paper)");
    quantity = items.length + (items.length === 1 ? " item" : " items");
    count.textContent = items.length + "/" + capacity;
    price.textContent = total;
    if (motion.matches) price.animate([
      { transform: "translateY(2px)" },
      { transform: "translateY(-1px)", textShadow: "0 0 6px currentColor", offset: .38 },
      { transform: "none" },
    ], { duration: 260, easing: "ease-out" });
    images.forEach((image, i) => {
      image.hidden = !items[i];
      if (items[i]) display(image, items[i], i);
    });
    cart.setAttribute("aria-label", "View " + company.textContent + (sale.orderNumber != null ? " order #" + sale.orderNumber : "") +
      ", shipped " + quantity + " of " + capacity + ", " + total + ". " +
      items.map(s => {
        const kind = printPayout(s);
        return s.item.name + (kind === "standard" ? "" : " (" + kind + ")");
      }).join(", "));
  }

  function itemRow(sale, i) {
    const { item, by, manual } = sale;
    const row = add(slip, "div", "receipt-item");
    rows[i] = add(row, "canvas");
    copy(rows[i], images[i], images[i].classList.contains("voxel-icon"));
    const info = add(row, "div");
    add(info, "b", "", item.name);
    const meta = add(info, "div", "receipt-meta");
    const profile = item.finish && Recipes.profile(item.print);
    const quality = add(meta, "span", profile ? "receipt-quality combo" : "receipt-quality", profile ? profile.rarity + " · Q" + profile.quality :
      item.quality ? "Quality " + item.quality : "★".repeat(item.stars));
    if (profile) quality.style.setProperty("--rarity", profile.color);
    if (!item.quality) quality.setAttribute("aria-label", item.stars + " out of 5 stars");
    add(meta, "span", "", by || (manual ? "By hand" : "Auto-print"));
    const tags = add(info, "ul");
    if (profile) {
      const finish = add(tags, "li", "finish", profile.finish.name + " +" + profile.finish.points + "%");
      finish.style.setProperty("--finish", profile.finish.color);
      finish.title = "Permanent finish";
    }
    for (const id of item.mods) {
      const mod = mods.get(id);
      if (mod) add(tags, "li", mod.x < 1 ? "loss" : "", mod.name + " ×" + mod.x);
    }
    const amount = add(row, "div", "receipt-amount");
    amount.dataset.payout = images[i].dataset.payout;
    add(amount, "strong", "", dollars(sale.value));
    add(amount, "small", "", manual ? "Click" : last.batchCopies ? "Batch" : "Auto");
  }

  function show() {
    clearTimeout(timer);
    if (open || !items.length || register.hidden) return;
    open = true;
    slip.replaceChildren();
    rows.length = 0;
    const header = add(slip, "header", "slip-head");
    header.dataset.payout = cart.dataset.payout;
    const label = add(header, "span", "shipment-label");
    label.append(company.cloneNode(true));
    add(label, "small", "", (last.orderNumber != null ? "Order #" + last.orderNumber + " · " : "") + quantity + " shipped");
    add(header, "strong", "", total);
    items.forEach(itemRow);
    if (items.some(s => !s.manual) && (last.batchCopies || sales.boost > 1)) {
      const summary = add(slip, "p", "receipt-batch");
      if (last.batchCopies) add(summary, "span", "", last.batchCopies === 1 ? "1 automatic print" :
        fmt(last.batchCopies) + " automatic prints");
      if (sales.boost > 1) {
        const multiplier = sales.boost < 100 ? +sales.boost.toFixed(2) : fmt(sales.boost);
        add(summary, "strong", "", "Chips ×" + multiplier);
      }
    }
    const footer = add(slip, "footer");
    if (sales.total) {
      const base = add(footer, "span", "", sales.bonus ? "Base sales" : "Auto sales");
      add(base, "b", "", sales.base);
      if (sales.bonus) {
        const gpu = add(footer, "span", "", "Chip bonus");
        add(gpu, "b", "", "+" + sales.bonus);
      }
      const all = add(footer, "span", "", "Total sales");
      add(all, "b", "", sales.total);
    } else footer.textContent = "Buy a PC to sell automatically.";
    cart.setAttribute("aria-expanded", "true");
    slip.hidden = false;
    slip.scrollTop = 0;
    slip.tabIndex = slip.scrollHeight > slip.clientHeight ? 0 : -1;
  }
  function close() {
    clearTimeout(timer);
    pinned = open = false;
    slip.hidden = true;
    cart.setAttribute("aria-expanded", "false");
  }
  function leave() {
    clearTimeout(timer);
    if (!overStation && !overCart && !pinned) timer = setTimeout(close, 110);
  }
  cart.addEventListener("pointerenter", e => {
    if (e.pointerType === "touch") return;
    overCart = true;
    show();
  });
  cart.addEventListener("pointerleave", () => { overCart = false; leave(); });
  cart.addEventListener("focus", () => { if (cart.matches(":focus-visible")) show(); });
  cart.addEventListener("click", () => {
    if (pinned) close();
    else { show(); pinned = true; }
  });
  slip.addEventListener("pointerenter", () => clearTimeout(timer));
  slip.addEventListener("pointerleave", leave);
  function closeOutside(e) {
    if (!cart.contains(e.target) && !slip.contains(e.target)) close();
  }
  document.addEventListener("pointerdown", closeOutside);
  document.addEventListener("focusin", closeOutside);
  document.addEventListener("keydown", e => {
    if (open && e.key === "Escape") {
      if (slip.contains(document.activeElement)) cart.focus({preventScroll: true});
      close();
    }
  });
  window.addEventListener("scroll", e => { if (e.target !== slip) close(); }, true);
  window.addEventListener("resize", close);
  window.addEventListener("blur", close);
  return {
    update,
    collectIcons(add) {
      if (register.hidden || cart.hidden) return;
      portraits.forEach((picture, i) => add(picture, repaint[i]));
    },
    hover(on) {
      if (on === overStation) return;
      overStation = on;
      if (on) {
        clearTimeout(timer);
        timer = setTimeout(show, 180);
      } else leave();
    },
    tap() {
      show();
      pinned = true;
      timer = setTimeout(close, 4000);
    },
  };
}
