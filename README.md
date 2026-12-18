# Intelligence Clicker

An incremental game about feeding everything you can find to a very thirsty AI and selling its terrible copies. It starts as a laptop in your mom's house and ends as the entire planet.

The loop:

1. **Buy** the next thing it wants. It stands in a ring at the start of the floor with its price on it; if it is somewhere you do not own yet, only its shadow stands there. Picking it up is buying it, and the money leaves there and then.
2. **Choose** where it goes. While it is in your hand, each place it could go is marked with an arrow and with what it would earn you there:
   - **Feed** it to your laptop (drag it into its mouth), and it gets a **printer** of its own: an old desktop computer with the thing up on its monitor. Copies of it come out of a mouth in the case and down a slide onto a conveyor belt.
   - Or **give** it to a printer you already have of the same kind (pictures, writing, sound, living things, objects...): drop it on that printer. A printer keeps everything it has been given. Its monitor goes round all of it, one thing after another (each breaks into blocks that turn over into the next), and its copies come out as a mixture of all of it (the painting's face on the ball player, half album and half card), which sells for more.

   Either is permanent. The first thing of a kind can only be fed to the laptop, and the floor has room for twelve printers. The copies come out wrong either way. **Click** the place on screen to make more by hand.
3. The belt carries them to **the internet**: the biggest screen on the floor, a shop window that keeps changing shops (eBuy, Greg's List, Amazin'...). Each copy hops up into the page, a hand clicks the button, and you get **cash**.
   Every copy comes out a little different: it has a name, a quality out of five stars, and now and then something extra (Signed, Gold, Soggy, Haunted...), which is drawn onto it. All of that changes what it sells for, and the shop's page shows it.
4. Cash buys the next thing to feed it, and GPUs, which make every printer print more copies (they earn nothing by themselves, so what it has been fed decides everything): work flies down from the racks out in the world into the printers, and the rack that sent it hops. GPUs need power and water, and both are built in the territory, though about nineteen plots in twenty stay racks. Power is made in one place, a few plots side by side (generators indoors and in the yard; from the town outward, wind turbines), and goes out along lines on poles that branch between the racks; the plant and its lines only go as far as the power you have bought. Water is pumped where the water is (the bathroom sink, Mom's tub, Gary's pool, a pond, the water tower, the river, Lake Erie, the sea): each pump has its intake in the water, a glass tank that shows how much is left, and a pipe to the racks. When you run out of room, you take over somewhere bigger. The world zooms out; the floor stays where it is. Your laptop starts on its desk and jumps down onto the floor at the first expansion, so it comes with you.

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
- `?stage=0&unfed` starts at the very first step, before it has eaten anything.

## How it looks

The bottom of the screen is the machine's floor: rack-black, with the printers, the belt and the internet standing on it, then a row of keys for buying GPUs, power and water, then the news. Above it is the pale world it is eating, which ends up the same black. On those two surfaces:

- **Type** is set straight on the sky: the money top left, the name of the place top middle.
- **Tags** are paper. Anything with a price is a tag (what to feed it next, the next territory, research), and a tag turns green the moment you can afford it.
- **Keys** are on the floor: what you press to buy machines.

Numbers, names and signs are set in Big Shoulders, and sentences in Instrument Sans. Both are in `vendor/fonts/` with their licences (SIL Open Font License). The colours and type are named at the top of `style.css`.

Everything it can be fed is something a person would hate to lose, that is worth money, and that you could run off copies of. The things it eats are pixel art, 64 pixels square, in one style and one 16-colour palette (Sweetie 16). The pictures are in `assets/items/`. A copy is the same picture with its pixels moved about, so the copies are pixel art too.

Windows narrower than 1000 pixels get the same parts stacked in one column (`?layout=classic` forces it).

## Files

- `js/data.js`: territories, the kinds of thing it prints and the things of each kind to feed it, research, the qualities and extras a copy can come out with, the shops, and all the jokes.
- `js/sprites.js`: the pictures of the things it eats, as text. It is made from `assets/items/*.png` by `node tools/sprites.mjs`; run that again after adding or changing a picture.
- `js/art.js`: draws each thing it can eat, freshly mangled copies of it, and the extras on top.
- `js/game.js`: the economy and simulation.
- `js/ui.js`: the page.
- `js/scene.js`: the 3D world (three.js, vendored in `vendor/`), including everything a click does to it and how each place reacts.
- `js/line.js`: the floor drawn over the world: the bay the food waits in, the printers, the belt and the internet.
- `style.css`: the whole look, written stacked first with the wide arrangement at the end.
- `js/hero.js`: your laptop, and the AI's face on its screen.
