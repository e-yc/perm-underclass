# Intelligence Clicker

An incremental game about escaping the permanent underclass by feeding everything you can find to a very thirsty AI and selling its terrible copies. It starts as a laptop in your mom's house and ends as the entire planet.

The loop:

1. **Feed** it a new thing once (Mom's cookbook, Gary's rare painting). That is permanent.
2. **Click** the place on screen to make a copy of something it has eaten. The copies come out wrong.
3. The copies sell for **cash**.
4. Cash buys the next thing to feed it, and machines (GPUs) that make copies without you. GPUs need power and water. When you run out of room, you take over somewhere bigger.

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

## Layout

- `js/data.js`: territories, things to feed it, research, and all the jokes.
- `js/art.js`: draws each thing it can eat, and a freshly mangled copy of it on every click.
- `js/game.js`: the economy and simulation.
- `js/ui.js`: the page.
- `js/scene.js`: the 3D world (three.js, vendored in `vendor/`), including everything a click does to it, how each place reacts, and the mini-AIs that click for you.
- `js/hero.js`: your laptop on the desk, and the AI's face on its screen.
