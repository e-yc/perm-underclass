(() => {
  "use strict";
  const root = document.getElementById("machine-board");
  const get = selector => root.querySelector(selector);
  const cash = amount => "$" + amount.toFixed(2) + "/s";
  const machines = [
    {id:"power", name:"Power", label:"Faster prints", stat:"Speed", path:"M14 1 3 14h7l-1 9 12-14h-8z"},
    {id:"chips", name:"Chips", label:"Extra copies", stat:"Copies", path:"M8 1h2v3h4V1h2v3h4v4h3v2h-3v4h3v2h-3v4h-4v3h-2v-3h-4v3H8v-3H4v-4H1v-2h3v-4H1V8h3V4h4z M8 8v8h8V8z"},
    {id:"water", name:"Water", label:"Higher prices", stat:"Value", path:"M12 1C10 5 4 10 4 15a8 8 0 0 0 16 0C20 10 14 5 12 1M7 14h2q0 3 3 3v2q-5 0-5-5"}
  ];
  // Stage 1 at 35% fill. Tap time is in real seconds, including at test speed.
  const base = 68.736, capacity = 6, tap = 1.8;
  const sample = [3.6, 5.4, 2.4];
  const svg = m => '<svg viewBox="0 0 24 24" aria-hidden="true" class="symbol"><path fill-rule="evenodd" d="'+m.path+'"/></svg>';
  const coin = m => '<i class="coin">'+svg(m)+'</i>';
  const rate = '<strong class="gain"></strong>';
  const meter = '<i class="meter"></i>';
  const time = '<small class="seconds"></small>';
  const total = '<strong data-rate></strong>';
  const bill = '<b data-extra></b>';
  const label = m => '<span class="effect">'+m.label+'</span>';
  const svgPath = (path) => '<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+path+'"/></svg>';
  const zoom = svgPath("M3 8V3h5m4 0h5v5m0 4v5h-5m-4 0H3v-5");
  const shrink = svgPath("M3 8h5V3m4 0v5h5m0 4h-5v5m-4 0v-5H3");
  const pads = (fn, order=machines) => order.map(m =>
    '<button type="button" data-pad="'+machines.indexOf(m)+'" class="'+m.id+'" aria-label="Boost '+m.name+'. '+m.label+'.">'+fn(m)+'</button>').join("");
  const designs = [
    ["tags","Machine tags", () => pads(m => '<i class="pin">'+svg(m)+'</i><span class="flag"><span>'+svg(m)+m.label+'</span>'+rate+meter+'</span>')],
    ["split","Under income", () => '<div class="roll"><div class="balance">$21.3K</div><div class="roll-main">'+total+' <span>Printer income</span></div>'+
      pads(m => coin(m)+'<span class="effect">'+(m.id==="chips" ? "Chip" : m.name)+'</span>'+rate+meter, [machines[1], machines[2], machines[0]])+'</div>'],
    ["dials","Charge dials", () => '<div class="dial-set">'+pads(m => '<i class="dial">'+svg(m)+'</i><span>'+m.name+'</span>'+rate)+'</div>'],
    ["receipt","Sales receipt", () => '<div class="slip"><div class="receipt-header">Printer sales <span>02 PCs</span></div><div class="paper-line">Base <i></i><b data-base></b></div>'+
      pads(m => svg(m)+m.stat+'<i></i>'+rate)+'<div class="receipt-total">Total '+total+'</div></div>'],
    ["float","Floating cash", () => pads(m => '<span class="pop">'+rate+'</span><i class="pin">'+svg(m)+'</i>')],
    ["time","Countdowns", () => '<div class="timer-list">'+pads(m => coin(m)+rate+time+meter)+'</div>'],
    ["equalizer","Battery stacks", () => '<div class="towers">'+pads(m => rate+'<i class="tower"><i></i></i><span>'+svg(m)+m.name+'</span>')+'</div>'],
    ["keys","Shop buttons", () => '<div class="keys-box"><div class="key-title">Free boosts '+bill+'</div>'+pads(m => coin(m)+label(m)+rate)+'</div>'],
    ["trace","Live traces", () => '<div class="trace-box">'+pads(m => coin(m)+'<svg class="graph" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 100 42"><path class="wash"/><path class="trace-line"/></svg>'+rate)+'</div>'],
    ["belt","Conveyor strip", () => '<div class="conveyor">'+pads(m => svg(m)+rate+meter)+'</div>']
  ];
  get(".boost-pads").innerHTML=pads(m=>svg(m)+'<span>'+m.name+'</span>'+meter);
  get(".board-grid").innerHTML=designs.map(([key,name,build],i)=>
    '<section class="example '+key+'" aria-label="'+name+'">'+
    '<button class="expand" type="button" aria-expanded="false" data-design="'+i+'"><span>'+String(i+1).padStart(2,"0")+'</span>'+name+'<i>'+zoom+'</i></button>'+
    '<div class="demo">'+build()+'</div></section>').join("");

  const examples=[...root.querySelectorAll(".example")];
  const controls=[...root.querySelectorAll("[data-pad]")].map(el=>({
    el, i:Number(el.dataset.pad), value:el.querySelector(".gain"), timer:el.querySelector(".seconds")
  }));
  const traces=[...root.querySelectorAll(".graph")];
  const totals=[...root.querySelectorAll("[data-rate]")], extras=[...root.querySelectorAll("[data-extra]")];
  root.querySelectorAll("[data-base]").forEach(el=>el.textContent=cash(base));
  let selected=-1, left=sample.slice(), running=false, last=0, frame=0, history=[], elapsed=0;
  const sim=get(".simulate");
  const announce=value=>get(".sr-result").textContent=value;
  function amounts(seconds) {
    // Same split of the shared effect as splitBoostIncome in the game.
    const p=seconds[0]/12, c=seconds[1]/6, w=seconds[2]/12;
    const share=(x,y,z)=>base*x*(1+(y+z)/2+y*z/3);
    return [share(p,c,w),share(c,p,w),share(w,p,c)];
  }
  // The initial snapshot is paused partway through a possible sequence of taps.
  function seedHistory() {
    const events=[[-3.0,2],[-1.8,1],[-1.8,0],[-1.5,1],[-1.2,2],[-.9,0],[-.6,1],[-.3,2],[0,0],[0,1]];
    history=Array.from({length:61},(_,t)=>{
      const moment=t*.1-6;
      return amounts(machines.map((_,k)=>{
        let until=-Infinity;
        for(const [when,i] of events) if(i===k && when<=moment+1e-7) until=Math.min(when+capacity,Math.max(until,when)+tap);
        return Math.max(0,until-moment);
      }));
    });
    history[60]=amounts(left);
  }
  function graph() {
    const max=Math.max(base*.5,...history.flat());
    for(const [k,svg] of traces.entries()){
      const d=history.map((row,i)=>(i?"L":"M")+(i*100/60).toFixed(2)+" "+(39-row[k]*36/max).toFixed(2)).join(" ");
      svg.querySelector(".trace-line").setAttribute("d",d);
      svg.querySelector(".wash").setAttribute("d",d+" L100 42 H0Z");
    }
  }
  function text(node,value){if(node.textContent!==value)node.textContent=value}
  function paint(){
    const rates=amounts(left);
    // Put the last rounding cent on the largest contributor so even the
    // receipt's rounded lines balance to the displayed total.
    const sum=rates.reduce((a,b)=>a+b,0);
    const extra=(Math.round(100*(base+sum))-Math.round(100*base))/100;
    const largest=rates.indexOf(Math.max(...rates));
    rates[largest]=extra-rates.reduce((a,b,i)=>a+(i===largest?0:Math.round(b*100)/100),0);
    for (const el of extras) text(el,"+"+cash(extra));
    for (const el of totals) text(el,cash(base+extra));
    for (const {el,i,value,timer} of controls) {
      const level=left[i]/capacity;
      el.style.setProperty("--level",level);
      el.classList.toggle("spent",!level);
      if(value) text(value,"+"+cash(Math.max(0,rates[i])));
      if(timer) text(timer,(Math.ceil(left[i]*10)/10).toFixed(1)+"s");
    }
    const state=running?"Pause":extra?"Play":"Replay";
    if(sim.dataset.state!==state){
      sim.dataset.state=state;
      get(".simulate span").innerHTML=state==="Pause"?svgPath("M7 4v12m6-12v12"):state==="Play"?svgPath("M5 3l12 7L5 17Z"):svgPath("M2 4v5h5 M2 9A8 8 0 1 1 5 16");
      get(".simulate b").textContent=state;
    }
  }
  function step(now) {
    const dt=Math.max(0,(now-last)/1000);
    if(dt<.045) return;
    last=now;
    elapsed+=dt;
    left=left.map(v=>Math.max(0,v-dt));
    if(elapsed>=.1){
      const steps=Math.min(61,Math.floor(elapsed/.1));
      elapsed%=.1;
      for(let i=0;i<steps;i++){
        history.shift();
        history.push(amounts(left));
      }
      graph();
    }
    if(!Math.max(...left)){
      running=false;
      announce("Boosts ended. Printer income is "+cash(base));
    }
    paint();
  }
  function loop(now){
    frame=0;
    if(running)step(now);
    if(running)frame=requestAnimationFrame(loop);
  }
  function play(){
    running=true;
    last=performance.now();
    if(!frame)frame=requestAnimationFrame(loop);
    paint();
  }
  function choose(index){
    selected=Number.isInteger(index)&&examples[index]?index:-1;
    root.classList.toggle("detail",selected>=0);
    examples.forEach((el,i)=>{
      el.hidden=selected!==-1&&selected!==i;
      const b=el.querySelector(".expand");
      b.setAttribute("aria-expanded",String(i===selected));
      b.querySelector("i").innerHTML=i===selected?shrink:zoom;
    });
  }
  function remember(){
    window.openai?.setWidgetState?.({
      modelContent:{design:selected<0?"All formats":designs[selected][1]},
      privateContent:{selected}
    })?.catch(()=>{});
  }
  function restore(state){
    choose(state?.privateContent?.selected ?? -1);
  }
  root.addEventListener("click",e=>{
    const btn=e.target.closest("button");
    if (!btn)return;
    if(btn.dataset.design!==undefined) {
      choose(selected===-1?+btn.dataset.design:-1);
      remember();
      return;
    }
    if(btn===sim){
      if(running) {step(performance.now());running=false;paint()}
      else {
        if(!Math.max(...left)){ left=sample.slice();seedHistory();graph();elapsed=0 }
        play();
      }
      return;
    }
    if(btn.dataset.pad===undefined)return;
    const i=+btn.dataset.pad;
    if(running) step(performance.now());
    left[i]=Math.min(capacity,left[i]+tap);
    history[60]=amounts(left);
    graph();
    play();
    announce(machines[i].name+" adds "+cash(amounts(left)[i])+". "+machines[i].label+".");
  });
  root.addEventListener("keydown",e=>{
    if(e.key==="Escape" && selected>=0){
      const old=selected;
      choose(-1);
      examples[old].querySelector("button").focus();
      remember();
    }
  });
  seedHistory();graph();paint();
  restore(window.openai?.widgetState);
  window.addEventListener("openai:set_globals",e=>{
    const globals=e.detail?.globals;
    if(globals && "widgetState" in globals)restore(globals.widgetState);
  });
  if(globalThis.Tweak){
    const prefs={power:"#ffc153",chips:"#5bec9d",water:"#68ceff"};
    const tweak=new Tweak({container:root,onChange:()=>{
      for(const [key,color] of Object.entries(prefs))root.style.setProperty("--"+key,color);
    }});
    for(const m of machines)tweak.addColorPicker(prefs,m.id,{label:m.name,reference:"--"+m.id});
  }
})();
