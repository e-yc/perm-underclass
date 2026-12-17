# Intelligence Clicker

An incremental game about escaping the permanent underclass by feeding everything you can find to a very thirsty AI and selling its terrible copies. It starts as a laptop in your mom's house and ends as the entire planet.

The loop:

1. **Feed** it a new thing once (Mom's cookbook, Gary's rare painting): drag it into the laptop's mouth. That is permanent.
2. A **printer** for that thing joins the floor along the bottom of the screen: an old desktop computer with the thing up on its monitor. Copies of it come out of a mouth in the case and down a slide onto a conveyor belt. The copies come out wrong. **Click** the place on screen to make more by hand.
3. The belt carries them into **the internet**, which pays **cash** for each one.
4. Cash buys the next thing to feed it, and machines (GPUs) that ship copies by the box on a second belt. GPUs need power and water. When you run out of room, you take over somewhere bigger. The world zooms out; the floor stays where it is.

Play it at [perm-underclass.com](https://perm-underclass.com).

## Run locally

It is plain HTML, CSS and JavaScript with no build step. Serve the folder with any static server:

```
python3 -m http.server 8137
```

Then open http://127.0.0.1:8137.

- `?speed=1` runs at normal pace (the default is a 20x test speed).
- `?stage=7&fill=0.5` jumps to a territory without touching your save.
- `?surge` starts a x100 click surge immediately.
- `?stage=2&react=mom` plays one of a territory's reactions (the names are in `REACTIONS` in `js/data.js`).
- `?art` shows every thing it can eat next to a row of copies of it.
- `?stage=0&unfed` starts at the very first step, before it has eaten the cookbook.

## How it looks

The bottom of the screen is the machine's floor: rack-black, with the belts, the printers and the internet standing on it, then a row of keys for buying GPUs, power and water, then the news. Above it is the pale world it is eating, which ends up the same black. On those two surfaces:

- **Type** is set straight on the sky: the money top left, the name of the place top middle.
- **Tags** are paper. Anything with a price is a tag (what to feed it next, the next territory, research), and a tag turns green the moment you can afford it.
- **Keys** are on the floor: what you press to buy machines.

Numbers and names are set in Big Shoulders, the signs painted in the 3D world in its stencil cut, and sentences in Instrument Sans. All three are in `vendor/fonts/` with their licences (SIL Open Font License). The colours and type are named at the top of `style.css`.

Windows narrower than 1000 pixels get the same parts stacked in one column (`?layout=classic` forces it).

## Files

- `js/data.js`: territories, things to feed it, research, and all the jokes.
- `js/art.js`: draws each thing it can eat, and freshly mangled copies of it.
- `js/game.js`: the economy and simulation.
- `js/ui.js`: the page.
- `js/scene.js`: the 3D world (three.js, vendored in `vendor/`), including everything a click does to it and how each place reacts.
- `js/line.js`: the floor drawn over the world: the bay the food waits in, the printers, the two belts and the internet.
- `style.css`: the whole look, written stacked first with the wide arrangement at the end.
- `js/hero.js`: your laptop, and the AI's face on its screen.
