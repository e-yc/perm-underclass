# Datacenter Clicker

An incremental game about feeding everything you can find to a very thirsty AI and selling its terrible copies. It starts as a laptop in your mom's house and ends as the entire planet.

Grandpa said his baseball card would pay for college. The laptop on your desk has a plan.

1. **Feed the laptop.** Tap the glowing card or drag it onto the screen. The laptop learns what to print.
2. **Make your first sale.** Click the laptop once. Select **Sell on eBuy** to accept the $1 offer. The offer stays open if you reload. From then on, each click prints a copy and fills a repeat order. Space also works for these steps.
3. **Use Both Hands** appears after five sales. Spend $10 to double the income from every click.
4. Buy the **$30 PC** in Upgrades. It prints and ships cards down the conveyor for you. The first shipment reveals **Printer speed**. If the shipment animation is unavailable, the shop opens after ten seconds of production.

## Playing on a phone

The world and conveyor share the screen with your balance and earnings. Tap the laptop or a printer to make a copy. The first two purchases appear below the balance. After buying a PC, use **Chips** to speed up printing and **Upgrades** to buy equipment or inspect what you own. Tap **Train** to choose a PC, compare the extra income and confirm the price. You can also drag straight to a PC or tap a source and then tap a PC.

Tap the stage name to check how much you need to take over the next territory. When you can afford it, tap the green price to expand. In landscape the controls move to the right on short screens. Close a panel by tapping outside it, tapping its arrow or swiping the header down.

## Growing the business

**The shredder collects each unlocked source for free.** Starting in the Bedroom, the next object glows briefly where it was found and flies into the shredder. Homework comes from the desk, your diary from under the pillow and Dad’s demo tape from the stereo. The source waits there until you train a model, even if you leave and come back.

1. **Drag the source onto a PC.** Grab the object on the shredder or its green price label. You can also tap the object and then a PC. Each income label shows the extra cash per second, including any match bonus marked with a star. Hover over a PC while dragging to preview the result.
   - In the stacked layout, you can also pick a PC on the source card. Compare the extra cash per second, check the full price and press **Shred** to train it.
   - An empty PC starts a new model. A running PC adds the source to its model and keeps all previous sources.
   - Drop onto the cardboard box to buy a PC and train it in one go. The preview shows the combined price. Click the box without a source to buy just the PC. Each additional PC costs roughly half the price of the current source. The floor holds up to twelve PCs and one can stand empty.
2. **Release to train.** A successful drop charges the listed price once. Training is permanent. Miss the target or press Escape to return the source for free.
   - The chosen PC shows training progress on its screen, then reveals its new print. Reduced motion skips the transfer animation.
   - Each addition raises income by the first source’s base rate divided by the number of sources already in the model. Some matches also add 30% or 60% of the incoming source’s standalone rate. Earlier bonuses stay in place. Chips and revenue upgrades scale the whole gain.
   - The source combines with the item you see on the monitor. The two items orbit each other and collide before the new print loads onto the target PC. All 253 pairs of different original sources produce distinct prints. If the monitor already shows a creation, a successful drop loads its higher-quality result as the featured print.
   - Through Gary’s Voice, every newly arriving source works with any reachable monitor. From the Founder’s Statue through Every Movie Ever Made, every monitor below quality ten can still combine with the new source. At quality ten, open **Combos** to find the other creation you need. You can also start another branch on a different PC. An unmatched source still earns its base gain and leaves the loaded creation in place.
   - For example, Homework on Rookie Card makes **Box Score**, worth an extra $2.20/s before upgrades. A fresh Homework model adds $2/s. Put Diary on Homework to make **Secret Notes**, then add Dad’s Demo Tape to the same machine to make **Audio Diary**.
   - Hiring the **Procurement Intern** in the County unlocks **Auto-train** in the menu. It starts off. After your first manual training, it can pay for training as often as every 4.5 seconds, once the next source has arrived. It saves for a PC when a new model pays more than any blend. Holding a source pauses auto-train. Canceling gives you another 4.5 seconds to try again. Older saves keep credit for prepaid sources.

   When you aren’t holding a source, clicking a PC pays at that model’s value. Clicking the territory uses the fleet’s average value.
3. **Ship online orders.** A click sends a print straight to the shipping station. Automatic prints ride the conveyor. The station packs the prints in a box, seals it with the online shop’s label and sends it offscreen. The register shows the order total and cash flies to your balance.
   Clicks pay immediately and automatic earnings accrue continuously, even while an order is being packed. The register shows automatic sales per second, including chip earnings. The balance panel also includes stock dividends. The belt shows individual prints up to four per second, then groups them into at most seven visible prints per second.
4. **Speed up every printer.** After the first shipment, buy chips under **Printer speed** at the top of **Upgrades**. Each green amount button buys that many chips immediately for the price shown. The larger quantities grow with your territory. **Max** buys as many as you can afford and have room for. Hover or focus an amount to preview the extra income per second and per click. The whole **Upgrades** section scrolls together, with a fade where more cards are out of view. When the intern unlocks, **Menu → Auto-buy chips** lets you spend up to 10% of new printer income automatically.

5. **Upgrade electricity and water.** With at least one chip, Electricity appears below **Printer speed** at Mom’s House. Water cooling joins it in the Neighborhood. Each **Electricity** level adds 10% of the chips’ base automatic output, including chips installed later. **Water cooling** makes every print sell for more, including the ones you make by clicking. Each level adds 5% of the base price. The amber numbers show the chip speed bonus and the blue numbers show the print price bonus. Each compares your current bonus with the next level. Hover or focus **Electricity** to see how chip speed changes total prints per second. **Water cooling** compares average earnings per print and per click. Both comparisons stay visible briefly after a purchase. Each button shows the additional printer income per second and the price of the next level. Levels carry over when you move. Chips always have basic power and cooling.

Watch the amber pulse travel along the charger or power lines and down the cord to each working PC. It keeps moving while chips work and speeds up as you install chips or buy electricity. Both purchases send a brighter spark down the cables. Water flows continuously from each working intake through the hoses to the racks. Each **Water cooling** level speeds up the blue bands and sends an extra bright wave through the mains. On the laptop desk, bubbles rise in the water glass at the same pace. Reduced motion skips the bands, bubbles and pulses. The animation never counts as a click or a sale.

Every territory has its own kind of each, the ones `data.js` names: a tower of daisy-chained power strips and jugs filled by hoses run through the doorway from the sink and the toilet in the bathroom next door, Mom's breaker box and her garden hose, Gary's generator and his pool pump, rooftop solar and sprinklers, a substation and a main into the water tower, a gas plant and a windpump, three reactors and a crib in Lake Erie, pylons and a paddle steamer, dams and a drinking straw, fusion reactors and icebergs under lamps, seafloor vents and a tap on the Pacific, taps into the planet's core and drilling rigs taller than the towers. The models are in `js/kits.js`, each a short list of plain shapes; `Scene3D.look("power", 0, 3, true)` in the console goes and looks at one (`"water"` for the water works, `look()` to come back). When you run out of room, you take over somewhere bigger: the card at the top right names the next place, in the biggest lettering on the page after the money, and it is the one card that is black rather than paper. It says how many times more room there is there, says so when this place is full, and the key on it fills with green as the money comes in. When there is enough the whole card goes green and stands up off the page: rings go out from it, arrows run along its key to the price, a hand points at it, and it goes down like a key when pressed. (On a narrow page the next territory comes after Upgrades.) The world zooms out; the floor stays where it is. Your laptop stays on its desk in the bedroom the whole way: it gets smaller with the bedroom, and goes on talking from wherever that is.

## Combos

Prints turn slowly from side to side on the PC monitors, in Combos and at checkout. Each design starts at a different point in the turn. Drag the large Combos preview to change its angle. The turn resumes from there when you let go. Two copies in the same order turn independently, and each copy stays in sync with its receipt row, including its rolled modifiers.

The conveyor and icons animate each print’s finish. Combo reveals and hover previews add snowflakes, gold glints, electric arcs or prismatic trails according to the finish. Printed extras move with the model, including the steam on a Frosted copy that rolled Burnt. Pinning a conveyor preview stops automatic rotation and keeps the effects running. Reduced motion holds the previews and icons still.

Hover over a conveyor print for its name, printer, rarity or star rating, modifiers and sale value. Click or tap to pin that copy, even as it sells. Drag to rotate, scroll or pinch to zoom, and Shift-drag or move two fingers to pan while zoomed in. The arrow keys and + and − also work on the model. Double-click or select Reset to restore the starting view. Click another print to switch, or press Escape to close.

Reach Gary’s House with at least two trained sources to open **Combos**. Your earlier discoveries are already on its shelves. Hover over the button, tap it, or focus it and press Enter. Pick a print from the shelf. The two ingredients that made it sit above the highlighted print. Use the up arrows to trace either ingredient back to its sources. Select an ingredient to explore its other combinations.

Below the print, each branch shows a partner, its result and the income bonus. Select a branch to combine. You keep both ingredients. **View** opens a known print directly. Turn off **Show results** to keep new prints a surprise. Loading a print onto a PC is a separate step.

For example, combine Homework and Diary to make **Secret Notes**. Combine Photo Album and Painting to make **Family Portrait**. Put these discoveries together to make **Family Vault**. Add Photo Album, Bonsai, Itself and Video Game in that order to reach **Root Access**. The Vault also leads to **Cold Case** if you add Mammoth.

Try a different branch by combining Rookie Card and Diary to make **Private League**. Add Photo Album for **Fan Mail**. Then add Sourdough, Painting and Novel in order to make **Easy as Pie**, **Lunch Break** and **Meals on Wheels**. Add Vase to reach **Bon Voyage** at Mythic rarity.

The 8,193 recipes in `js/recipes.js` lead to 578 creations. Each result has a higher quality than both inputs. Sources start at zero. Each creation has a fixed quality. The game saves the first successful recipe for each creation. A second route to the same item gives no additional reward.

Both ingredients orbit each other, accelerate and collide. The reveal shows the creation's name, rarity, value before extra modifiers and permanent 3D finish. Each rarity has its own timing and effect in Combos and on the floor. Common gives a silver burst, Uncommon releases green gems, Rare sends out blue waves, Epic forms crossing violet orbits, Legendary lights up in gold rays and Mythic unfolds a pair of wings. Skip the animation to reveal immediately. The game also respects reduced motion.

Every copy of a creation keeps its finish. Frosted adds 1%, Gilded 2%, Charged 3% and Prismatic 4%. **Load on PC** sets that model's monitor and output and adds 5% per quality level to the finish bonus. A higher tier always pays more on the same PC. You can reuse a creation on other PCs or replace it with one of equal or greater value. The preview shows the net change from that PC’s current output.

After the clean showcase sample, each new print has a 60% chance of no extra modifiers, 30% of one and 10% of two distinct extras. Both rolls appear on the 3D print and travel with it from the belt into the box. A quill marks a signed copy, a ghost marks a haunted one and a stack of coins marks a gold roll. Each roll multiplies the price. The receipt lists the permanent finish separately. Automatic income uses the expected value of the print mix, including extra modifiers. A manual combo click pays the rolled amount once, even when the conveyor is full.

## Stage events

[Try all 13 events](concepts/stage-events.html) in a disposable game. Select a stage to bring up its model or choose **Replay** for another run.

Each of the 13 territories gets a different moving voxel model. Look for the gold prompt over the visitor, from the USB drive on the desk to the UFO over Earth. Click the model or its prompt within 20 seconds. The first click and every manual click for the next nine seconds pay 10×. Clicking again keeps printing without resetting the timer. Automatic sales stay at their regular rate.

At normal speed, the first visit is due ten seconds after buying a PC or entering a territory. The USB waits until the laptop has all five chips. After a visit ends the next one takes 100–200 seconds, or 50–100 seconds with the Town Paper. Moving to a new territory clears the previous model and lets any active bonus finish.

## News and the stock market

**Buy the Town Paper** in the Town to open the news ticker and halve the wait between events. Headlines run on their own until trading opens. The paper is optional and has no prerequisites.

Hover over **Market** to compare companies and check your portfolio. Select a ticker to see the share price, what moves it and your position. Move across the chart or use the arrow keys to inspect earlier quotes. Follow the sales upgrades through **Go on the Stock Market** in Ohio to unlock trading and list FEED, your own company. The exchange starts then, whether or not you bought the paper. Existing saves keep previously unlocked trading and holdings. CHIP responds to chip installation, GRID to power demand, DRIP to cooling demand, and GARY to competition from copies. Training a match helps FEED.

Quotes move every four game seconds. Existing companies have a simulated minute of premarket history. FEED begins at its IPO. Share prices can fall. Buy with a fraction of available game cash, or sell a fraction of shares held. Dividends accrue continuously on the current value of holdings. The income counter includes them. Selling returns cash and records the realized gain or loss against average cost. Positions and price history persist in the game save.

Visit [perm-underclass.com](https://perm-underclass.com) for the public game. Run this worktree locally to preview the changes.

## Run locally

It is plain HTML, CSS and JavaScript with no build step. Serve the folder with any static server:

```
python3 -m http.server 8137
```

Then open http://127.0.0.1:8137.

Run `node --test tools/test-*.mjs` for the gameplay tests. With Playwright and its browsers available, run `node tools/check-mobile.mjs` for the Chromium touch check or `node tools/check-mobile.mjs http://127.0.0.1:8137 webkit` for WebKit. Both use disposable stage previews.

- `?speed=20` runs twenty times as fast, for testing (the default is normal pace; the menu has a link for it).
- `?stage=1&fill=.3` previews the bedroom without touching your save. The diary flies from the pillow to the shredder. Drag it onto Clowd for Secret Notes. The next find is the tape at the stereo.
- [Compare ten chip upgrades](concepts/chips/) at the same bedroom prices. A purchase updates all ten examples. Each **In game** link opens that design in a disposable stage preview. Set `chipPanel=1` through `chipPanel=10` on any `?stage=` link. Normal play uses design 10, **Printer speed**.
- [Compare ten boost displays](concepts/boosts/) with the same bedroom sales and tap timings. Press Play to see the sample fade, tap any machine to charge it across all ten designs, or select a title for a closer look. The **Shop** comparison uses **02 Under income**. The comparison runs separately from your save.
- `?stage=1&fill=.35&systems=sites&still` opens the optional layout comparison bar. Omit `systems` for one-click chip purchases and utility upgrades. Switch between **Sites**, **Flow**, **Drones**, **Wired**, **Shop**, **Dock** and the existing **Rooms** without resetting your resources. Changing territory or using ↺ starts a fresh preview. Try `?stage=11&fill=.16&systems=flow` for the rotating globe.
  - In **Sites**, tap a marked machine or its tag. In **Flow**, tap one valve or swipe across several. In **Drones**, tap a helper or hold it to repeat the boost. Taps are free. Buying an upgrade uses the same keys and prices as Rooms.
  - In **Wired**, three small pins point to the controls. Follow the amber power cable and blue water pipe to the green rack. The switches show power coverage, the tank marks show remaining water and the rack lights show chip capacity. Larger rack doors also show a count. Tap a pin or its equipment to boost it, see the numbers and buy upgrades. Swipe across the pins for a boost without opening the panel. The white arc around each pin shows its remaining boost.
  - **Shop** shows the old controls below cash and income. **Dock** puts the same purchases below the conveyor. Both keep the wired pins for free boosts. On narrow screens, **More** holds the older layouts.
  - Try `?stage=1&fill=.35&systems=wired&still` for the bedroom, `?stage=5&fill=.35&systems=wired&still` for the water tower or `?stage=11&fill=.16&systems=wired` for ocean intakes. As the globe turns, readings can move to another visible source or a connected rack. A small strip marks a connection if no equipment is in view.
  - For a side-by-side test, install a batch of chips, overclock, refill, then drag the collected object to a PC. Repeat after rotating the globe. Check how easy it is to find each target, follow what changed and get back to printing.
- `?stage=11&fill=.16` previews the Oceans. Spin the globe before tapping the frozen mammoth to test its visibility.
- `?stage=5&fill=.2`, `?stage=6&fill=.2` and `?stage=7&fill=.2` preview Town, County and Ohio without touching your save. Add `&still` to stop the camera orbit.
- `?stage=11&fill=1&expand` plays the transition from Oceans to Entire Planet. `?stage=12&fill=.04` shows the same capacity after arrival.
- `?stage=7&fill=1&autoplay=1` starts in Ohio with test funds. Click the next-place card to fly to the United States. Use Max to fill each territory before the next expansion. Add `&expand` to start the first flight automatically.
- `?stage=8&fill=.06` previews the voxel Earth. Add `&earth=smooth` to compare the satellite version with the same camera and rack layout.
- `?stage=3&fill=.35&event` holds Gary’s pool duck until clicked. Use stages 0–12 to try the other visitors without saving. Replace `&event` with `&surge` to start with the bonus already running.
- `?stage=2&react=mom` plays one of a territory's reactions (the names are in `REACTIONS` in `js/data.js`).
- `?art` shows every thing it can eat next to a row of copies of it.
- `?stage=1&fill=.3` starts with two PCs and enough cash for Diary and Tape. Drop both on Clowd to test a three-source model. Stage links leave the save untouched.
- `?stage=7&fill=.3` lets you buy the IPO. `?stage=8&fill=.3&market` opens trading with FEED listed.
- `?stage=12&fill=.04&alchemy=secret` opens a no-save Combos preview with all 23 sources trained. Choose Family Portrait, Photo Album, Bonsai, Itself and Video Game to reach quality six.
- `?stage=12&recipe=engine` shows how Root Access and Orbital Lab made Pocket Planet. Add Cosmic Radio to make Big Bang Machine.
- `?stage=12&recipe=envelope` opens Private League with Photo Album first in the list. Choose it to make Fan Mail without changing your save.
- `?stage=0&fill=.6&demo` shows clicks alongside one PC and three chips. Try `?stage=5&fill=.3&demo` to watch the shipping station at 45,000 chips. Both run at normal speed without saving.
- `?stage=0&unfed` starts as a new player finds it, with nothing bought and everything still to be shown, without touching your save.

## How it looks

From the laptop through North America, the camera turns gently from side to side around the current territory. The last three stages orbit the whole globe. Press and hold the world to pause, drag to change the view, and release to resume. Reduced motion keeps the camera still between expansions.

Upgrades change the physical scene when bought. Desk fans, memory boards, lights and hoses appear in early territories. The **Installed** rail on the left shows the fan, RAM, processor rack, cooling tank, shipping station, overclock bot, intern and parcels as you buy them. Hover, tab to or tap a piece of equipment to see what it does. A number counts the upgrades on that piece. The tooltip shows their combined effect. A green light means automation is on, and a grey light means it is off.

The first PC starts the conveyor. Watch for the six shop labels on outgoing boxes. Each one carries the name and colours of eBuy, Greg's List, Amazin', Betsy, Tamoo or Facepage Market. A quick double click can put two prints in the same box. The first print from a new match takes priority, followed by clicks and then ordinary automatic prints.

A standard box holds up to three prints. Buy **Large Boxes** at Mom’s House ($10K) to ship up to five. This unlocks **Jumbo Boxes** in The Town ($610M) for up to eight. Each upgrade increases copy prices by 10%, for 21% combined.

The register below the station shows the shop, number of prints, box capacity, order total and sales rate. Where space permits, it also shows the prints. Hover over the station or the order summary to inspect the latest shipment. The receipt holds its shop, order number and contents steady while the belt runs. Click or tap the summary to keep it open without making a copy. Press Escape or tap outside to close it. Each receipt row shows the print, its price, model, quality, finish and any extra modifiers. The footer breaks out the chip bonus.

Above four copies per second, the receipt shows the batch size and any chip multiplier. Each automatic batch covers the printer income earned since the previous batch. The receipt splits that income among its visible prints in proportion to their prices. Clicks keep their original payouts, including their chip boost. Dividends stay separate.

Training a model sends cash to the shredder. Buying a PC sends it to the new monitor. For upgrades, cash lands on the receipt and the upgrade icon moves to **Installed**. Manual chip installs and paid power connections also show the payment. The mix follows the current territory, from loose bills on the laptop to solid gold on the Entire Planet. Spending a larger share of the balance adds more pieces, with a limit of 24 across overlapping purchases. Automatic purchases skip the animation.

Taking over a territory sends three waves of cash from the balance into the expanding map. The first takeover sends 28 loose bills and two stacks into the bedroom. Bags first appear at Gary’s House and gold bars in town. The Entire Planet gets 360 gold bars. Narrow screens show half as many pieces, and stacked layouts bring the world back into view. The game charges the takeover price once.

The camera times the stream, which draws in one batch. Bags and gold bars share a burst of sparks when they land together on visible plots.

Once the box leaves, the register sends a payment to the balance. The mix of bills, stacks, bags and gold bars depends on the territory and the order total relative to printer income. Exceptional combos keep a gold bar even on the laptop. On the Entire Planet, an exceptional sale sends six bars on desktop or four on narrow screens. Each shipment flashes the balance once. A violet highlight marks a misprint.

Each cash animation uses 20 views of a Blender model from a shared WebP sheet. Stacks and gold bars turn in opposite directions. Pixel artwork stands in while the sheet loads.

With reduced motion, the balance changes color briefly. Clicks pay immediately and automatic income accrues continuously. The payment animation has no effect on earnings.

From Mom’s House through the County, the active lots stay in full color while streets, trees and fields continue outside them and fade into the sky. During each pullback the spotlight grows from the old lot’s position and brings the next streets and fields into focus. Each expansion keeps the converted lots inside the next territory. Ohio uses clipped fields, neighboring state borders and a separate Lake Erie shoreline.

From the United States through the Entire Planet, the camera moves around one voxel Earth. The land and racks share a grid, with a two-by-two opening for the completed Ohio diorama. The light spreads from the previous region across the curved surface as the camera pulls back. The surrounding terrain stays at 55% brightness once the camera settles.

On WebGL 2, voxel cloud fronts drift east and cast shadows across the globe. Try `?stage=10&fill=.05` to see the North Atlantic spiral and waves breaking off West Africa. Four moving water blocks share each ocean plot. The swell eases when you reach The Oceans so you can see the grid under the racks, and the clouds disperse as you fill it. On the last expansion, the existing racks form a shallow layer. Each taller core tower replaces the racks beneath it. The taller towers track the fraction of Earth converted, starting on the side facing the arrival camera. See the [Earth maps and shader credits](assets/earth/README.md).

The default game keeps **Printer speed**, **Electricity** and **Water cooling** at the top of **Upgrades**. In the optional **Wired** comparison, power and water connect to the rack and the boost pins stay in reach as the globe turns.

Inside the systems comparison, **Rooms** serves as the fallback when WebGL is unavailable. Its animated workrooms sit below the conveyor. Their displays show power, chip capacity and water.

Each crew moves at its own pace based on powered chips, upgrades, overclock, tank level and taps. With reduced motion enabled the poses hold still and the readings stay live.

- **Type** is set straight on the sky: the money top left, the name of the place top middle.
- **Tags** are paper. Anything with a price is a tag (what to feed it next, the next territory, the upgrades), and a tag turns green the moment you can afford it. The next territory and the upgrades are always in view, down the right. An upgrade's card says what it does; the joke about it comes up beside it while the pointer is on it. A card you cannot afford yet says how far off it is when it is clicked.
- **The pointer** over anything a click makes copies of is a hand, drawn dot by dot (`POINTERS` in `js/data.js`), and so are the hands that join it and the one that points things out.
- **Keys** are on the floor: what you press to buy machines.

Numbers, names and signs are set in Big Shoulders, and sentences in Instrument Sans. Both are in `vendor/fonts/` with their licences (SIL Open Font License). The colours and type are named at the top of `style.css`.

Everything it can be fed is something a person would hate to lose, that is worth money, and that you could run off copies of. The things it eats are pixel art, 64 pixels square, in one style and one 16-colour palette (Sweetie 16). The pictures are in `assets/items/`. A copy is the same picture with its pixels moved about, so the copies are pixel art too.

The [print archive](concepts/discoveries.html) lets you search all 253 combinations and rotate the original and revised models together. The 23 source models and 13 reusable details for the original assemblies live in `assets/miniatures.glb`.

The `DISCOVERIES` table in `js/data.js` links every pair in either order to one name, 3D model and illustration. Box Score, Secret Notes and Audio Diary have individual files. The other 46 bonus prints share `assets/editions/discoveries.glb.gz` and a sheet of 64-pixel PixelLab drawings in `assets/editions/discoveries.png`. The 204 ordinary prints use 13 more sheets named `prints1` through `prints13`. The game fetches ordinary model packs on demand. The model picker and CRTs share a cached portrait per item. Checkout replays each copy’s original roll in a separate rendering slot. The drawings serve as a fallback while models load.

On the belt, misprints stretch or change colour. The shipping station packs the actual 3D print with all its printing errors. For signed, glittery, chewed and other modified items, the game projects the extra ink or cutout onto the mesh. A flipped print turns upside down. Each belt slot reuses one texture, and all slots share the same geometry.

The earlier walk-up checkout is archived in `js/buyers.js`, `js/buyer-line.js`, `js/buyer-cast.js` and `js/shopping-bag.js`. The [PixelLab designs](tools/buyers/shoppers.png) supplied the palette and silhouettes for that Blender kit. The shipping station uses the six original online shops defined in `SITES` in `js/data.js`.

Run the regression tests from the repo root with `node --test tools/test-*.mjs`. To rebuild the Blender 5.2 assets, run each script in a fresh background process.

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/miniatures/build.py -- /tmp/miniatures
cp /tmp/miniatures/miniatures.glb assets/miniatures.glb
blender -b --factory-startup --python-exit-code 1 -P tools/buyers/build.py -- /tmp/buyers
cp /tmp/buyers/buyers.glb.gz assets/
cp /tmp/buyers/buyer-palette.js js/
blender -b --factory-startup --python-exit-code 1 -P tools/buyers/cash.py -- /tmp/buyers
cp /tmp/buyers/cash.glb.gz assets/
cwebp -quiet -q 88 -m 5 -resize 1280 256 /tmp/buyers/cash.png -o assets/cash.webp
blender -b --factory-startup -P tools/editions.py
```

To rebuild the crew animations, render the twelve poses in Blender 5.2, then pack the transparent rows with FFmpeg and cwebp. Append territory numbers such as `1 11` to the Blender command and the corresponding two-digit IDs `01 11` to the pack command to rebuild a subset.

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/crews/crews.py -- /tmp/crew-frames
tools/crews/pack.sh /tmp/crew-frames
```

Each pose is a row of three 576 × 240 cutaways. Each builder calls `panel` once to place the live area on its equipment. Blender projects the face through the orthographic camera and checks that it stays fixed across poses. The pack script writes the coordinates to `js/crew-screens.js` and packs one transparent WebP per territory in `assets/crews/`. Keep the generated files together. To check framing quickly, add `--pilot` to the Blender command for a single pose per territory. Use a separate output folder for these proofs.

The miniature builder also saves an editable Blender scene and renders a PNG of the collection in the output folder. Change that path on Windows. For a partial proof append object names such as `diary vase bonsai` to the command. Only copy the GLB into the game after building the full collection.

The 574 sheet-based prints use the same faceted geometry and vertex paint as the source miniatures. In `tools/discoveries`, `collection.py` builds the original bonus items. The ordinary items use `treasures.py` (sheets 1–4), `workshop.py` (5–8), `legends.py` (9–12) and `horizon.py` (13). Each model follows the corresponding PixelLab drawing. The builders use `finish.py` to transfer details such as family photos and screen graphics onto the solids. Keep the drawings eight across and in the same order as the game table and builders.

Family Vault uses a separate `vault.glb` and `vault.png`. The builder in `tools/discoveries/vault.py` uses the Family Portrait drawing for the photograph inside the safe. To rebuild all 27 packs and the Vault and save an editable `collection.blend`, use a fresh output directory.

```sh
mkdir -p /tmp/discoveries
node tools/discoveries/catalog.mjs /tmp/discoveries/catalog.json --all
cp assets/editions/*.png /tmp/discoveries/
blender -b --factory-startup --python-exit-code 1 -P tools/discoveries/build.py -- /tmp/discoveries
cp /tmp/discoveries/*.glb.gz /tmp/discoveries/vault.glb assets/editions/
```

For a partial build, append sheet names such as `discoveries prints13` to the Blender command and copy only those packs. Use `--middle` in place of `--all` to build the 100 early and midgame prints in `kitchen`, `playroom`, `pets` and `keepsakes2` and save `middle.blend`. Other catalog options include `--branches`, `--collection`, `--rare`, `--regular` for the 204 ordinary prints and no flag for the original 46 bonus prints. The three original editions still use `tools/editions.py`.

There is a little sound (a blip for a click, two notes for something bought, a chime when something can be afforded), made in the page with no files; the menu switches it off.

Narrow windows and touch tablets use the phone controls. On wider screens `?layout=classic` opens the stacked view.

## Files

- `js/data.js`: territories, the kinds of thing it prints and the things of each kind to feed it, the upgrades, the qualities and extras a copy can come out with, the hands, and all the jokes.
- `js/sprites.js`: the pictures of the things it eats, as text. It is made from `assets/items/*.png` by `node tools/sprites.mjs`; run that again after adding or changing a picture.
- `js/art.js`: draws each thing it can eat, freshly mangled copies of it, and the extras on top.
- `js/game.js`: the economy and simulation.
- `js/ui.js`: the page: the money, the upgrades, the sound, what a click does, and what a new player is shown and when.
- `js/scene.js`: the 3D world (three.js, vendored in `vendor/`), including everything a click does to it and how each place reacts.
- `js/hybrids.js` contains the 253 original drawings, generated by `tools/sprites.mjs` from `assets/hybrids/`. The game only requests these if a print sheet fails to load.
- `js/kits.js`: what each territory's power plant and water works look like, as lists of plain shapes that `scene.js` stands in the world.
- `js/line.js` draws the source bay, printers, belt and shipping station on the floor in front of the world.
- `shop.css` styles the repeatable chip upgrade. `js/system-lab/` connects the in-world machines, places their boost controls and loads the alternative layouts only in comparison previews.
- `js/crews.js` selects the Rooms animation sheet and draws the three teams. The timers and production math live in `js/game.js`.
- `js/shipping.js` packs and labels each order and sends the box offscreen. `js/buyer-queue.js` groups prints into orders and releases the models for reuse.
- `js/production.js` schedules representative prints from paid output and distributes them across active models.
- `js/receipt.js` displays the last shipment, automatic sales rate and itemized receipt. `shipping.css` styles the register and receipt.
- `js/equipment.js` shows installed upgrades and their combined effects using the voxel models from `js/upgrade-visuals.js`.
- `style.css` contains the shared page styles and wide layout. `mobile.css` and `js/mobile.js` arrange the same controls around the phone viewport.
- `js/hero.js`: your laptop, and the AI's face on its screen.
