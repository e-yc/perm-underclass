# Intelligence Clicker

An incremental game about escaping the permanent underclass by turning your laptop, your mom's house, and eventually the entire planet into a data center for a very thirsty AI.

Play it at [perm-underclass.com](https://perm-underclass.com).

## Run locally

It is plain HTML, CSS and JavaScript with no build step. Serve the folder with any static server:

```
python3 -m http.server 8137
```

Then open http://127.0.0.1:8137.

- `?speed=1` runs at normal pace (the default is a 20x test speed).
- `?stage=7&fill=0.5` jumps to a territory without touching your save.
- `?surge` triggers a x100 prompt surge immediately.

## Layout

- `js/data.js`: territories, research, and all the jokes.
- `js/game.js`: the economy and simulation.
- `js/ui.js`: the page.
- `js/scene.js`: the 3D world (three.js, vendored in `vendor/`).
- `js/brain.js`: the forward-pass visualization.
