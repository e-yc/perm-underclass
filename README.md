# Intelligence Clicker

An incremental game about feeding everything you can find to a very thirsty AI and selling its terrible copies. It starts as a laptop in your mom's house and ends as the entire planet.

The loop:

1. **Buy** the next thing it wants. It floats over a stone pedestal at the start of the floor, with its price on a tag tied to it; a sign saying what it is comes up over it while the pointer is on it (or when it is tapped); if it is somewhere you do not own yet, only its shadow stands there. Picking it up is buying it, and the money leaves there and then.
   Everything it is fed goes into a **PC**, and PCs are bought too. The next one stands at the end of the row, still in its cardboard box, with its price on it, and a click on that buys it and unpacks it: the first for nothing, and each one after that for half the price of whatever is on offer. A new PC stands empty, with a question mark on its screen, until something is dragged into it, and there is never more than one empty.
2. **Choose** where it goes. While it is in your hand, each place it could go is marked with an arrow and with what it would earn you there:
   - **Put** it in an empty PC, which becomes a **printer** of it: an old desktop computer with the thing up on its monitor. Copies of it come out of a mouth in the case and down a slide onto a conveyor belt. That is training a model, so the printer gets a name (Magna, Solus, Purple, Gary, Possum...) and a version, lettered on a strip of label tape stuck across the front of its case, over the chute and under the monitor.
   - Or **mix** it into any printer you already have, whatever that one was first given: drop it on that printer. A printer keeps everything it has been given, and what it shows and prints is what those things are together. For any two things there is a drawing of the two of them as one (a cassette whose label is the baseball card, a bonsai growing out of the portrait's frame): that is on its screen, and that is what it prints. With more than two, its screen shows them all stuck together in a clump, and each copy is of two of them as one. A mixture sells for more, and the model's version goes up: the old number on its label is struck out and the new one takes its place (each model climbs its own way: 1, 2, 3, 3.5... or 1, 1.1, 1.5, 2...). The more a printer already has, the less one more thing adds.

   Either is permanent, and the floor has room for twelve PCs. The copies come out wrong either way. **Click** the place on screen to make more by hand.
3. The belt carries them to **the internet**: the biggest screen on the floor, a shop window that keeps changing shops (eBuy, Greg's List, Amazin'...). Each copy hops up into the page, a hand clicks the button, and you get **cash**.
   Every copy comes out a little different: it has a name, a quality out of five stars, and now and then something extra (Signed, Gold, Soggy, Haunted...), which is drawn onto it. All of that changes what it sells for, and the shop's page shows it. The most valuable copy it ever sells is kept, picture and all, and shown when the game ends.
4. Cash buys the next thing to feed it, and GPUs, which make every printer print more copies (they earn nothing by themselves, so what it has been fed decides everything): work flies down from the racks out in the world into the printers, and the rack that sent it hops. GPUs need power and water, and both are built in the territory, though about nineteen plots in twenty stay racks. Power is made in one place, a few plots side by side, and goes out along lines on poles that branch between the racks; the plant and its lines only go as far as the power you have bought. Water is got where the water is, by water works that show how much is left. From them water mains run to the racks the way the power lines do, branching along the aisles, but low: blue pipes along the tops of the racks, which go grey when the water runs out. Every territory has its own kind of each, the ones `data.js` names: a tower of daisy-chained power strips and jugs filled by hoses run through the doorway from the sink and the toilet in the bathroom next door, Mom's breaker box and her garden hose, Gary's generator and his pool pump, rooftop solar and sprinklers, a substation and a main into the water tower, a gas plant and a windpump, three reactors and a crib in Lake Erie, pylons and a paddle steamer, dams and a drinking straw, fusion reactors and icebergs under lamps, seafloor vents and a tap on the Pacific, taps into the planet's core and drilling rigs taller than the towers. The models are in `js/kits.js`, each a short list of plain shapes; `Scene3D.look("power", 0, 3, true)` in the console goes and looks at one (`"water"` for the water works, `look()` to come back). When you run out of room, you take over somewhere bigger. The world zooms out; the floor stays where it is. Your laptop stays on its desk in the bedroom the whole way: it gets smaller with the bedroom, and goes on talking from wherever that is.

Play it at [perm-underclass.com](https://perm-underclass.com).

## Run locally

It is plain HTML, CSS and JavaScript with no build step. Serve the folder with any static server:

```
python3 -m http.server 8137
```

Then open http://127.0.0.1:8137.

- `?speed=20` runs twenty times as fast, for testing (the default is normal pace; the menu has a link for it).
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
- `js/hybrids.js`: every pair of things drawn as one object, 253 of them, in the same form as `sprites.js` (made by `tools/sprites.mjs` from `assets/hybrids/`). It is big, so the page loads it last; until it arrives, and for any pair without a drawing, the game sticks the two things together itself.
- `js/kits.js`: what each territory's power plant and water works look like, as lists of plain shapes that `scene.js` stands in the world.
- `js/line.js`: the floor drawn over the world: the bay the food waits in, the printers, the belt and the internet.
- `style.css`: the whole look, written stacked first with the wide arrangement at the end.
- `js/hero.js`: your laptop, and the AI's face on its screen.
