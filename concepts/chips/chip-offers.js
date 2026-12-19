// One purchase, ten treatments. Only the comparison and stage previews use
// this renderer. Each button keeps its own focus while the quote changes.
export const names = ["Direct buy", "Before and after", "Server crew", "Both earnings", "Click counter",
  "Rack slots", "Payback time", "Income ticket", "How it works", "Printer speed"];

const icon = (view, body) => '<svg viewBox="0 0 '+view+'" fill="none" aria-hidden="true" shape-rendering="crispEdges">'+body+'</svg>';
const bolt = icon("22 22", '<path fill="#ffc837" d="M10 2h6v2h-2v2h-2v2h6v2h-2v2h-2v2h-2v2h-2v2H8v2H6v-2h1v-2h1v-2h1v-2H4v-2h2V8h2V4h2z"/><path fill="#fff7ac" d="M11 3h3v1h-2v2h-2v3h5v1h-2v1h-2v2h-1v-3H7V9h1V7h1V5h2z"/>');
const arrow = icon("24 24", '<path fill="#0e1924" d="M6 5h2v2h2v2h2v2h2v2h2v2h2v2h-5v2h1v3h-4v-2H9v-3H8v2H6z"/><path fill="#f7fff6" d="M7 7h1v1h1v2h2v2h2v2h2v2h-4v2h1v2h1v1h-2v-2h-1v-3H9v1H7z"/><path fill="#37efa1" d="M8 10h1v1h1v1h1v1h1v1h1v1H9v1H8z"/><path fill="#67ffc0" d="M6 0h1v3H6zM0 6h4v1H0zM1 2h2v1H1zM3 3h1v1H3zM9 4h1V3h2v1h-1v1H9z"/>');
const chip = icon("20 20", '<path fill="#eea63c" d="M0 5h20v2H0zm0 4h20v2H0zm0 4h20v2H0zM5 0h2v20H5zM9 0h2v20H9zm4 0h2v20h-2z"/><path fill="#0f3f35" d="M3 3h14v14H3z"/><path fill="#43da9d" d="M4 4h12v12H4z"/><path fill="#172639" d="M6 6h8v8H6z"/><path fill="#bfe9ee" d="M8 8h4v4H8z"/>');
const hand = icon("16 18", '<path fill="currentColor" d="M5 1h3v6h6v7h-2v3H5v-3H3V9H1V7h2v1h2z"/>');
const clock = icon("20 20", '<path stroke="currentColor" stroke-width="2" d="M6 3h8v2h2v2h2v7h-2v2h-2v2H6v-2H4v-2H2V7h2V5h2zM10 6v5h4"/><path fill="#ffad38" d="M8 0h4v2H8z"/>');
const rack = icon("57 40", [0,1,2].map(i=>'<g transform="translate('+(2+i*15)+' '+(11-i*4)+')"><path fill="#10161d" d="M0 4l9-4 10 4v20l-9 4-10-4z"/><path fill="#627682" d="M1 4l8-4 10 4-9 4z"/><path fill="#384858" d="M1 5l9 4v18l-9-4z"/><path stroke="#38df91" stroke-width="2" d="M12 11l5-2m-5 6l5-2m-5 6l5-2"/><path stroke="#ffc24f" stroke-width="2" d="M12 23l5-2"/></g>').join(""));
const mark = (svg, extra="")=>'<span class="cp-icon '+extra+'">'+svg+'</span>';
const pair = (a,b)=>'<span class="cp-pair"><strong>'+a+'</strong><span>'+b+'</span></span>';
const tag = (price, action="")=>'<span class="cp-tag">'+(action?'<small>'+action+'</small>':'')+'<strong class="cp-price">'+price+'</strong></span>';
const time = seconds => seconds < 1 ? "<1s" : seconds < 60 ? Math.ceil(seconds)+"s" : seconds < 3600 ? Math.ceil(seconds/60)+"m" : Math.ceil(seconds/3600)+"h";

export function paintOffer(button, design, q) {
  const { n, qty, owned, limit, price, gain, perClick, before, after, seconds, fill, last } = q;
  const item = qty+(n === 1 ? " chip" : " chips"), action = "Buy "+item;
  const delta = "+"+gain+"/s", auto = "Auto-clicks · "+delta;
  const title = n === 1 && !fill ? "Buy your first chip" : "Buy "+qty+(fill ? " more" : "")+(n===1?" chip":" chips");
  const key = JSON.stringify([design, n, qty, owned, limit, price, gain, perClick, before, after, seconds, fill, q.next, last]);
  if (button.dataset.quote === key) return;
  button.dataset.quote = key;
  button.dataset.design = design;
  button.classList.add("cp-offer");
  button.disabled = !n;
  const pay = tag(price);
  const state = n && owned===limit ? "Almost full" : owned+" of "+limit+" chips installed";
  if (design === 10) {
    const label = n ? action : last ? "Planet at capacity" : "Expand to install more";
    button.innerHTML = '<span class="cp-heading">'+bolt+'<strong>Printer speed</strong><span>'+owned+(owned==="1"?" chip":" chips")+
      '</span></span><span class="cp-bar"><strong>'+label+'</strong><span>'+(n ? delta : "")+'</span><strong class="cp-price">'+(n ? price : "Full")+'</strong></span>';
    button.setAttribute("aria-label", "Printer speed. "+state+". "+(n ? action+" for "+price+". Earn "+gain+" more per second." : "Full. "+label+"."));
    return;
  }
  if (!n) {
    button.innerHTML = mark(chip)+pair(owned+" chips installed", last ? "Planet at capacity" : "Expand to install more")+tag("Full");
    button.setAttribute("aria-label", state + ". Full." + (last ? "" : " Expand to install more."));
    return;
  }
  const plus = tag(price,"+"+item);
  const icon = mark(arrow,"cp-tap");
  let html;
  switch (design) {
    case 1:
      html = icon+pair(title,auto)+pay;
      break;
    case 2:
      const change = before === after ? '<em>'+delta+'</em>' : before+' <i>→</i> <em>'+after+'</em>';
      html = '<span class="cp-rate"><span>Automatic income per second</span><strong>'+change+'</strong></span>'+plus;
      break;
    case 3:
      html = '<span class="cp-scene">'+rack+arrow+'</span>'+pair(owned+(owned==="1"?" chip":" chips")+" at work",item+" · "+delta)+pay;
      break;
    case 4:
      html = '<span class="cp-stack">'+chip+'<strong>+'+item+'</strong></span><span class="cp-split"><span>'+arrow+' Auto <strong>'+delta+'</strong></span><span>'+hand+' Click <strong>+'+perClick+'</strong></span></span>'+pay;
      break;
    case 5:
      html = '<strong class="cp-count">'+owned+'</strong>'+pair("Auto-clickers",delta+' with '+qty+' more')+tag(price,action);
      break;
    case 6:
      html = '<span class="cp-bank"><span><strong>'+(owned===limit?"Last slots":owned+' / '+limit+' chips')+'</strong><span>'+delta+'</span></span><span class="cp-slots" style="--used:'+(100*fill)+'%;--next:'+(100*q.next)+'%"></span><span>Auto-clicker slots</span></span>'+tag(price,'Install '+qty);
      break;
    case 7:
      html = mark(clock,"cp-time")+pair(item+" · "+delta,'Payback in '+time(seconds))+pay;
      break;
    case 8:
      html = '<span class="cp-slip"><span>Extra auto income</span><strong>+'+gain+'<small>/s</small></strong></span>'+tag(price,action);
      break;
    case 9:
      html = '<span class="cp-path"><span>'+chip+item+'</span><i>→</i><span>'+arrow+'Auto-click</span><i>→</i><strong>'+delta+'</strong></span>'+pay;
      break;
  }
  button.innerHTML = html;
  button.setAttribute("aria-label", action+" for "+price+". Earn "+gain+" more per second automatically. "+state+".");
}

// The comparison starts with the bedroom's 12 chips and two trained PCs.
// These constants mirror the rates of that loadout, including its upgrades.
export function bedroom(g) {
  const n = Math.min(2,40-g);
  const pow = v => v ** 1.5;
  const cost = 10*(pow(g+n)-pow(g)) + 3*(pow(Math.max(5,g+n))-pow(Math.max(5,g)));
  const dollars = v => "$"+Number(v.toFixed(2));
  return { n, qty:String(n), owned:String(g), limit:"40", price:"$"+Math.ceil(cost), gain:dollars(4.224*n),
    perClick:dollars(2.816*n), before:dollars(9.6+4.224*g), after:dollars(9.6+4.224*(g+n)),
    seconds:n ? cost/(4.224*n) : 0, fill:g/40, next:(g+n)/40, last:false };
}
