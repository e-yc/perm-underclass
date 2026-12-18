# Intelligence Clicker

An incremental game about feeding everything you can find to a very thirsty AI and selling its terrible copies. It starts as a laptop in your mom's house and ends as the entire planet.

It opens with the laptop and nothing else, and a new player is shown one thing at a time: a hand and a few words point at the next thing worth doing, and each part of the page comes on when there is a use for it. The hand's fingertip goes on the thing itself, with the words next to it; on a narrow page, where the thing may be further down, the words wait at that edge with an arrow instead, and pressing them goes there.

1. **Click** the laptop. It already has one thing in it (Grandpa's rookie card), and every click makes a bad copy of that and pays for it on the spot. The money is top left, with what comes in per second and per click under it.
2. The first few dollars buy a **second hand**, from the upgrades down the right of the page: every click pays double, and a second hand joins the pointer. There are six of these through the game (your toes, Gary's hand, a foam finger...), and each makes a copy of its own with every click.
3. The next $30 buys a **PC**: the machine's floor comes up along the bottom of the screen with the PC on it, still in its box. Unpacked, it prints copies of the card by itself. They ride a conveyor belt to the internet, and money starts coming in without you.

From there, the loop:

1. **Pick up a training source** from the scanner at the left of the floor. The five lights fill as you save up and turn green when you can afford it. A silhouette means you need to reach the territory on the ticket. Picking up the source buys it once. Drag it or click to pick it up and click again to place it. Escape returns a paid source to the scanner.
   Everything it is fed goes into a **PC**, and PCs are bought too. The next one stands at the end of the row, still in its cardboard box, with its price on it, and a click on that buys it and unpacks it; so does dropping the thing in your hand on the box. Each costs half the price of whatever is on offer. A new PC stands empty, with a question mark on its screen, until something is put into it (a click on the empty PC does that too), and there is never more than one empty.
2. **Choose** where it goes. While it is in your hand, each place it could go is marked with an arrow and with what it would earn you there:
   - **Put** it in an empty PC, which becomes a **printer** of it: an old desktop computer with the thing up on its monitor. Copies of it come out of a mouth in the case and down a slide onto a conveyor belt. That is training a model, so the printer gets a name (Magna, Solus, Purple, Gary, Possum...) and a version, lettered on a strip of label tape stuck across the front of its case, over the chute and under the monitor.
   - **Blend** it into a running model by dropping it onto the PC. Every source stays in the model. Hover over a PC to see its inputs, income and price per copy. While aiming, compare the projected increase on each PC. Gold stars mark matches and the preview includes the bonus in the total.
   - Each addition raises income by the first source’s base rate divided by the number of sources already in the model. A shared category adds 30% of the incoming source’s standalone rate. A named recipe adds 60% instead. Only one partner scores, with named pairs taking priority. Earlier bonuses stay in place. GPUs and revenue upgrades scale the whole gain.
   - For example, Homework on Rookie Card makes **Box Score**, worth an extra $2.20/s before upgrades. A fresh Homework model adds $2/s. Put Diary on Homework to make **Secret Notes**, then add Dad’s Demo Tape to the same machine to make **Audio Diary**.
   - **Auto-train** in the menu is off by default. After the first manual placement it can spend cash on the next available source every 4.5 seconds. It waits for the additional PC cost when a new model will earn more than every available blend. It pauses for a paid source, an open menu, a hidden tab or while you handle the source.

   Placement is permanent. The floor holds up to twelve PCs. Clicking a PC pays at that model’s value. Clicking the territory uses the fleet’s average value.
3. The belt carries them to **the internet**: the biggest screen on the floor, a shop window that keeps changing shops (eBuy, Greg's List, Amazin'...). Each copy hops up into the page, a hand clicks the button, and it is sold. That is where the printers' **cash** comes from. (A copy made by a click was paid for when it was made; the shop shows what that one went for.)
   The shop displays one example copy with its quality and extras. Automatic printing earns continuously at the expected rate. The floating cash total shows that income since the last update. Hand-made copies show the amount already paid on click.
4. Cash buys the next thing to feed it, and GPUs, which make every printer print more copies (they earn nothing by themselves, so what it has been fed decides everything): work flies down from the racks out in the world into the printers, and the rack that sent it hops. GPUs need power and water, and both are built in the territory, though about nineteen plots in twenty stay racks. Power is made in one place, a few plots side by side, and goes out along lines on poles that branch between the racks; the plant and its lines only go as far as the power you have bought. Water is got where the water is, by water works that show how much is left. From them water mains run to the racks the way the power lines do, branching along the aisles, but low: blue pipes along the tops of the racks, which go grey when the water runs out. Every territory has its own kind of each, the ones `data.js` names: a tower of daisy-chained power strips and jugs filled by hoses run through the doorway from the sink and the toilet in the bathroom next door, Mom's breaker box and her garden hose, Gary's generator and his pool pump, rooftop solar and sprinklers, a substation and a main into the water tower, a gas plant and a windpump, three reactors and a crib in Lake Erie, pylons and a paddle steamer, dams and a drinking straw, fusion reactors and icebergs under lamps, seafloor vents and a tap on the Pacific, taps into the planet's core and drilling rigs taller than the towers. The models are in `js/kits.js`, each a short list of plain shapes; `Scene3D.look("power", 0, 3, true)` in the console goes and looks at one (`"water"` for the water works, `look()` to come back). When you run out of room, you take over somewhere bigger: the card at the top right names the next place, in the biggest lettering on the page after the money, and it is the one card that is black rather than paper. It says how many times more room there is there, says so when this place is full, and the key on it fills with green as the money comes in. When there is enough the whole card goes green and stands up off the page: rings go out from it, arrows run along its key to the price, a hand points at it, and it goes down like a key when pressed. (On a narrow page it comes straight after the money, before the upgrades.) The world zooms out; the floor stays where it is. Your laptop stays on its desk in the bedroom the whole way: it gets smaller with the bedroom, and goes on talking from wherever that is.

## Channel 8 and the stock market

The first PC brings Channel 8 to the floor. Click the TV to see a full broadcast, replay the last few reports or advance to the next story. The three animated anchors use captions. They report on the current territory, upgrades, power outages, model training, surges and market moves. The ticker carries prices from the same simulation.

Open **Models** to compare destinations before paying. Each row shows the resulting model, the matching source, the bonus and the total rate increase. Choose a row, then press **Train**. You can also drag directly from the scanner. A gold bonus ticket flies to the rate counter when training produces a match.

Open **Market** to see what is happening to the local economy. Buy **Sell Essays to Classmates** and then **Launch a Chatbot Startup** in the Bedroom to trade. **Go on the Stock Market** in Ohio lists FEED, your own company. CHIP responds to GPU installation, GRID to load and shortages, DRIP to water scarcity, and GARY to competition from copies. Training a match helps FEED.

Quotes move every four game seconds. Existing companies have a simulated minute of premarket history. FEED begins at its IPO. Share prices can fall. Buy with a fraction of available game cash, or sell a fraction of shares held. Dividends accrue continuously on the current value of holdings. The income counter includes them. Selling returns cash and records the realized gain or loss against average cost. Positions and price history persist in the game save.

Play it at [perm-underclass.com](https://perm-underclass.com).

## Run locally

It is plain HTML, CSS and JavaScript with no build step. Serve the folder with any static server:

```
python3 -m http.server 8137
```

Then open http://127.0.0.1:8137.

- `?speed=20` runs twenty times as fast, for testing (the default is normal pace; the menu has a link for it).
- `?stage=7&fill=0.5` jumps to a territory without touching your save.
- `?stage=7&fill=1&autoplay=1` starts in Ohio with test funds. Click the next-place card to fly to the United States. Use Max to fill each territory before the next expansion. Add `&expand` to start the first flight automatically.
- `?stage=8&fill=.06` previews the voxel Earth. Add `&earth=smooth` to compare the satellite version with the same camera and rack layout.
- `?surge` starts a surge immediately (for a few seconds every click pays ten times as much).
- `?stage=2&react=mom` plays one of a territory's reactions (the names are in `REACTIONS` in `js/data.js`).
- `?art` shows every thing it can eat next to a row of copies of it.
- `?stage=1&fill=.3` starts with two PCs and enough cash for Diary and Tape. Drop both on Solus to test a three-source model. Stage links leave the save untouched.
- `?stage=2&fill=.3` opens with trading enabled. `?stage=8&fill=.3` includes the FEED listing.
- `?stage=0&unfed` starts as a new player finds it, with nothing bought and everything still to be shown, without touching your save.

## How it looks

Upgrades change the physical scene when bought. Desk fans, memory boards, lights and hoses appear in early territories. The service bay beside the conveyor grows processors, cooling equipment and a storefront that changes with the business. The same purchases restore those objects on reload.

From the United States through the Entire Planet, the camera moves around one voxel Earth. The land and racks share a grid, with a two-by-two opening for the completed Ohio diorama. The spotlight keeps the surroundings at 55% brightness.

On WebGL 2, voxel cloud fronts drift east and cast shadows across the globe. Try `?stage=10&fill=.05` to see the North Atlantic spiral and waves breaking off West Africa. Four moving water blocks share each ocean plot. The swell eases when you reach The Oceans so you can see the grid under the racks, and the clouds disperse as you fill it. The last expansion replaces the regional fields with towers matching the displayed fraction of Earth converted. See the [Earth maps and shader credits](assets/earth/README.md).

The bottom of the screen is the machine's floor: rack-black, with the printers, the belt and the internet standing on it, then a row of keys for buying GPUs, power and water, then the news. Above it is the pale world it is eating, which ends up the same black. On those two surfaces:

- **Type** is set straight on the sky: the money top left, the name of the place top middle.
- **Tags** are paper. Anything with a price is a tag (what to feed it next, the next territory, the upgrades), and a tag turns green the moment you can afford it. The next territory and the upgrades are always in view, down the right. An upgrade's card says what it does; the joke about it comes up beside it while the pointer is on it. A card you cannot afford yet says how far off it is when it is clicked.
- **The pointer** over anything a click makes copies of is a hand, drawn dot by dot (`POINTERS` in `js/data.js`), and so are the hands that join it and the one that points things out.
- **Keys** are on the floor: what you press to buy machines.

Numbers, names and signs are set in Big Shoulders, and sentences in Instrument Sans. Both are in `vendor/fonts/` with their licences (SIL Open Font License). The colours and type are named at the top of `style.css`.

Everything it can be fed is something a person would hate to lose, that is worth money, and that you could run off copies of. The things it eats are pixel art, 64 pixels square, in one style and one 16-colour palette (Sweetie 16). The pictures are in `assets/items/`. A copy is the same picture with its pixels moved about, so the copies are pixel art too.

The belt uses solid voxel meshes built from the artwork, including misprints and all 253 two-source amalgams. Three PixelLab editions in `assets/editions/` also have sculpted Blender meshes. The scanner and these three prints use the same single-mesh GLB format. Modified editions fall back to the voxel builder so the extra artwork appears on the actual copy.

Run the economy regression tests from the repo root with `node --test tools/test-*.mjs`. To rebuild the bundled Blender 5.2 assets, use a separate background process for each script.

```sh
blender -b --factory-startup -P tools/scanner.py -- assets/scanner.glb
blender -b --factory-startup -P tools/editions.py
```

There is a little sound (a blip for a click, two notes for something bought, a chime when something can be afforded), made in the page with no files; the menu switches it off.

Windows narrower than 1000 pixels get the same parts stacked in one column (`?layout=classic` forces it).

## Files

- `js/data.js`: territories, the kinds of thing it prints and the things of each kind to feed it, the upgrades, the qualities and extras a copy can come out with, the shops, the hands, and all the jokes.
- `js/sprites.js`: the pictures of the things it eats, as text. It is made from `assets/items/*.png` by `node tools/sprites.mjs`; run that again after adding or changing a picture.
- `js/art.js`: draws each thing it can eat, freshly mangled copies of it, and the extras on top.
- `js/game.js`: the economy and simulation.
- `js/ui.js`: the page: the money, the upgrades, the sound, what a click does, and what a new player is shown and when.
- `js/scene.js`: the 3D world (three.js, vendored in `vendor/`), including everything a click does to it and how each place reacts.
- `js/hybrids.js`: every pair of things drawn as one object, 253 of them, in the same form as `sprites.js` (made by `tools/sprites.mjs` from `assets/hybrids/`). It is big, so the page loads it last; until it arrives, and for any pair without a drawing, the game sticks the two things together itself.
- `js/kits.js`: what each territory's power plant and water works look like, as lists of plain shapes that `scene.js` stands in the world.
- `js/line.js`: the floor drawn over the world: the bay the food waits in, the printers, the belt and the internet.
- `style.css`: the whole look, written stacked first with the wide arrangement at the end.
- `js/hero.js`: your laptop, and the AI's face on its screen.
