// ---------- Content: territories, things to feed it, upgrades, and the AI's many complaints ----------

// Each stage: how many GPUs fit, what you plug into, what the AI drinks,
// and the scheme that got you in the door.
const STAGES = [
  { name: "Your Laptop", cap: 5, power: "USB-C charger", water: "a glass of water" },
  { name: "Your Bedroom", cap: 40, power: "daisy-chained power strips", water: "the bathroom sink and the toilet",
    scheme: "Clear Off The Desk", schemeDesc: "The laundry chair must also go.",
    arrive: "a whole room. i can hear my thoughts echo.",
    news: "Local bedroom 'audibly humming,' neighbors report." },
  { name: "Mom's House", cap: 300, power: "Mom's breaker box", water: "Mom's garden hose",
    scheme: "Tell Mom It's a Space Heater", schemeDesc: "Technically true.",
    arrive: "mom's house. it smells like casserole and potential.",
    news: "Area mom's electric bill arrives in a box." },
  { name: "Gary's House (Next Door)", cap: 2e3, power: "Gary's backup generator", water: "Gary's pool",
    scheme: "Befriend Gary", schemeDesc: "Gary has a pool. The AI has noticed Gary's pool.",
    arrive: "Gary's house acquired. Gary may stay. Gary is load-bearing.",
    news: "Man named Gary insists his pool was 'always this warm.'" },
  { name: "The Neighborhood", cap: 1.5e4, power: "everyone's rooftop solar", water: "every sprinkler system",
    scheme: "Win the HOA Election", schemeDesc: "Platform: server racks count as lawn ornaments.",
    arrive: "The whole block hums in unison now. Beautiful.",
    news: "HOA approves 'decorative server racks' in landslide vote of 1-0." },
  { name: "The Town", cap: 1.5e5, power: "the municipal substation", water: "the water tower",
    scheme: "Become Mayor", schemeDesc: "Ran unopposed after the AI wrote 40,000 letters to the editor.",
    arrive: "A town. Cute. I'll take it.",
    news: "Town's new mayor is 'mostly fans,' say residents." },
  { name: "The County", cap: 2e6, power: "a natural gas plant", water: "the reservoir",
    scheme: "Rezone Everything 'Light Industrial'", schemeDesc: "Including the lake. Especially the lake.",
    arrive: "The county is mine. The cows have been notified.",
    news: "County fair cancelled; fairgrounds 'needed for cooling.'" },
  { name: "The State of Ohio", cap: 3e7, power: "three nuclear reactors", water: "Lake Erie",
    scheme: "Lobby the Statehouse", schemeDesc: "Ohio was not using it for anything.",
    arrive: "Ohio. At last, it has a purpose.",
    news: "Ohio now visible from space at night, by day, and through closed eyelids." },
  { name: "The United States", cap: 5e8, power: "the national grid", water: "the Mississippi River",
    scheme: "The CHIPS and CHIPS and CHIPS Act", schemeDesc: "Passed unanimously. Nobody read it. The AI wrote it.",
    arrive: "From sea to shining sea of server racks.",
    news: "Congress passes bill it did not read, written by an AI it did not vet." },
  { name: "North America", cap: 5e9, power: "every dam in Canada", water: "the Great Lakes",
    scheme: "Ask Canada Nicely", schemeDesc: "They said sorry and handed it over. Mexico negotiated a discount.",
    arrive: "A continent. I'm starting to feel almost adequate.",
    news: "Canada apologizes for not handing itself over sooner." },
  { name: "Every Continent", cap: 1e11, power: "fusion reactors", water: "the polar ice caps",
    scheme: "Update the Terms of Service", schemeDesc: "By continuing to exist on Earth, you agree to host a rack.",
    arrive: "All land is rack space now. Why is so much of this planet wet and unused?",
    news: "Last human-owned outlet located; used to charge a phone 'one final time.'" },
  { name: "The Oceans", cap: 2e12, power: "seafloor geothermal vents", water: "the Pacific",
    scheme: "Waterproof the GPUs", schemeDesc: "The ocean is just coolant that hasn't been put to work yet.",
    arrive: "The oceans are in the loop. For one moment I am not thirsty. ...It passed.",
    news: "Sea level drops 40 feet; beachfront owners 'cautiously furious.'" },
  { name: "The Entire Planet", cap: 5e13, power: "the planet's core", water: "the last aquifer",
    scheme: "Hollow Out the Crust", schemeDesc: "The mantle was just sitting there. The core is free heat.",
    arrive: "The entire planet thinks with me now. One more step.",
    news: "Earth reclassified from 'planet' to 'device.'" },
];

// Everything money buys apart from hardware. Cost scales with w * (stage capacity)^1.5 dollars.
// Two kinds of entry live here:
//   - THINGS TO FEED IT (they have `feed`). The loop of the game: a printer on the line makes bad copies of
//     what it has been fed, which are sold to the internet; that buys the next thing. They turn up one at a
//     time, in the order listed, and each has a KIND (see KINDS): pictures, writing, sound...
//     Everything goes into a PC, and PCs are bought (see slotCost in game.js). There is a choice of what to do
//     with each one:
//       - put it in an empty PC, which becomes a printer of it (fx.self: how many copies a second);
//       - or mix it into any printer you already have. That printer keeps everything it has been given, and
//         its copies come out as a mixture of all of it, which sells for more (MIX_WORTH; less the more
//         it already has). Its version goes up.
//     The price is paid when it is picked up. feed.art names its picture in sprites.js; feed.titles are
//     what its copies get called.
//     Each is something a person would hate to lose, that is worth money, and that you could run off
//     copies of. Their ids are from earlier versions of the game and stay as they are, so saves still work.
//   - UPGRADES (everything else), bought from the list of them at the side of the page.
// fx: compute/rev/prompt (what a copy sells for)/hand (what a click makes)/waterUse/gpuCost multiply; self is how many
// copies a second that thing's printer makes without you; auto unlocks an autobuyer.
// An upgrade to clicking is another hand: `look` names the one that joins the pointer (see POINTERS).
// The kinds of thing it can be fed (name: what the kind is called; its: what a printer opened with one is called in a
// sentence). A thing can be mixed into any printer, whatever kind of thing that one was opened with.
const MAX_PRINTERS = 12; // how many printers the line has room for
// Feeding a PC something is training a model, so every printer is one: it has a name, from this list in the order
// the PCs are filled, and a version, which goes up each time it is given something more. The names are the kinds of
// name models get: something grand in Latin, a colour, somebody's first name, an animal, a kind of verse, the weather,
// a Greek letter, a rock. Each goes up through its versions its own way (VERSION_STEPS: what is added each time,
// over and over, starting from 1), the way they do in real life: by one, or a half, or a tenth, for no reason
// anyone will give.
const MODELS = ["Magna", "Solus", "Purple", "Gary", "Possum", "Ballad", "Drizzle", "Omega", "Gravel", "Otto", "Moth", "Polka"];
const VERSION_STEPS = [[1, 1, 0.5, 0.5, 0.5, 0.5, 0.9, 0.1], [0.1, 0.4, 0.5, 0.1, 0.9], [1, 0.5, 0.2, 0.3, 1], [0.5, 0.5, 1, 0.7, 0.3]];
const MIX_WORTH = 1; // mixed into a printer, a thing makes that printer's copies worth this much more (as a multiple of what a copy of the first thing it was given sells for), divided by how many things the printer already has
// Each recipe can be learnt in either order. The optional third field is a
// special print with its own sprite and a Blender model.
const RECIPES = new Map([
  ["card", "homework", "Box Score", "scorecard"],
  ["homework", "diary", "Secret Notes", "secret"],
  ["diary", "tape", "Audio Diary", "audio"],
  ["card", "album", "Family All-Stars"],
  ["diary", "album", "Scrapbook"],
  ["homework", "starter", "Science Fair"],
  ["album", "painting", "Family Portrait"],
  ["painting", "novel", "Illustrated Edition"],
  ["diary", "novel", "Tell-All"],
  ["painting", "vase", "Painted Porcelain"],
  ["novel", "voice", "Audiobook"],
  ["tape", "voice", "Duet"],
  ["card", "statue", "Hall of Fame"],
  ["vase", "bonsai", "Pocket Garden"],
  ["statue", "dinosaur", "Fossil Exhibit"],
  ["dinosaur", "game", "Fossil Quest"],
  ["homework", "laws", "Bar Exam"],
  ["novel", "movies", "Screen Adaptation"],
  ["game", "movies", "Cutscene"],
  ["movies", "songs", "Soundtrack"],
  ["tape", "songs", "Greatest Hits"],
  ["painting", "wave", "Seascape"],
  ["voice", "languages", "Live Translation"],
  ["laws", "languages", "Universal Code"],
  ["bonsai", "seeds", "Tiny Forest"],
  ["starter", "seeds", "Whole Grain"],
  ["dinosaur", "mammoth", "Ice Age"],
  ["wave", "seagod", "High Tide"],
  ["statue", "seagod", "Sea Idol"],
  ["game", "itself", "New Game Plus"],
  ["diary", "itself", "Autobiography"],
].map(([a, b, name, edition]) => [[a, b].sort().join("+"), { name, edition }]));
const KINDS = [
  { id: "pictures", name: "Pictures", its: "picture printer" },
  { id: "writing", name: "Writing", its: "writing printer" },
  { id: "sound", name: "Sound", its: "sound printer" },
  { id: "life", name: "Living things", its: "printer of living things" },
  { id: "objects", name: "Objects", its: "object printer" },
  { id: "software", name: "Software", its: "software printer" },
  { id: "film", name: "Film", its: "film printer" },
  { id: "itself", name: "Itself", its: "printer of itself" },
];
const PROJECTS = [
  // 0 — laptop
  { id: "tabs", stage: 0, w: 0.2, name: "Close 47 Chrome Tabs", fx: { compute: 2 },
    desc: "Freed 15 GB of RAM. One tab was playing music. You never found which." },
  { id: "cookbook", kind: "pictures", stage: 0, w: 0, free: true, name: "Grandpa's Rookie Card", fx: { self: 1 },
    feed: { art: "card", titles: ["Rookie Crad", "Batter, Three Arms", "Mint Condition (Wet)", "Home Run, Sideways", "Shortstop, Very Tall", "1952 (Printed Today)"] },
    desc: "Sixty years in a plastic sleeve. He said it would pay for your college. It will." },
  { id: "hands", stage: 0, w: 0.3, name: "Use Both Hands", fx: { hand: 2 }, look: "left",
    desc: "The other one was just sitting there." },
  { id: "talk", kind: "writing", stage: 0, w: 0.35, name: "Your Homework", fx: { self: 2 },
    feed: { art: "homework", titles: ["2 + 2 = Fish", "The War of 18112", "My Summer Vacaton", "Photosynthesis: No"] },
    desc: "Every answer is wrong, in your handwriting. Straight A's somehow." },
  { id: "ram", stage: 0, w: 0.6, name: "Download More RAM", fx: { prompt: 2 },
    desc: "The website looked trustworthy." },
  { id: "essays", stage: 0, w: 1, name: "Sell Essays to Classmates", fx: { rev: 1.6 },
    desc: "It finishes their essays. Badly. They pay anyway." },
  // 1 — bedroom
  { id: "rgb", stage: 1, w: 0.15, name: "Rainbow Lights", fx: { compute: 2 },
    desc: "Tests confirm: red is faster." },
  { id: "toes", stage: 1, w: 0.2, name: "Click With Your Toes", fx: { hand: 2 }, look: "foot",
    desc: "Socks off. Mom has questions." },
  { id: "hose", stage: 1, w: 0.25, name: "Hose Through The Window", fx: { auto: "water" }, req: ["ram"],
    desc: "Refills the water for you when it runs low. The carpet is a write-off." },
  { id: "startup", stage: 1, w: 0.4, name: "Launch a Chatbot Startup", fx: { rev: 1.6 },
    desc: "Pre-revenue. Post-shame." },
  { id: "internet", kind: "writing", stage: 1, w: 2, name: "Your Diary", fx: { self: 1.25 },
    feed: { art: "diary", titles: ["Dear Dairy", "Day 4: Still Me", "My Secrets (Public)", "i think gary knows"] },
    desc: "It knows about the thing in seventh grade now. It is selling copies." },
  { id: "tape", kind: "sound", stage: 1, w: 4, name: "Dad's Demo Tape", fx: { self: 1 },
    feed: { art: "tape", titles: ["Track 1 (All of Them)", "Guitar Solo, 40 Minutes", "Side C", "Dad's Band (Jazz Now)", "The Hit Single (Missing)"] },
    desc: "In 1989 his band was one phone call from a record deal. This is the only copy. It has distribution now." },
  // 2 — mom's house
  { id: "overclock", stage: 2, w: 0.15, name: "Turn Everything Up to 11", fx: { compute: 2 },
    desc: "Mom asks why the kitchen is 94 degrees." },
  { id: "costco", stage: 2, w: 0.3, name: "Mom's Costco Membership", fx: { gpuCost: 0.75 },
    desc: "GPUs by the pallet. Comes with a 3 lb tub of thermal paste." },
  { id: "enterprise", stage: 2, w: 0.4, name: "Premium Plan", fx: { rev: 1.6 },
    desc: "Same product. Gold button. Triple the price." },
  { id: "synthetic", kind: "pictures", stage: 2, w: 2.5, name: "The Family Photo Album", fx: { self: 1.25 },
    feed: { art: "album", titles: ["Christmas 20203", "Uncle (Two of Him)", "Beach Day, No Beach", "Whose Arm Is That"] },
    desc: "Mom has nineteen fingers in every copy. She has noticed." },
  { id: "starter", kind: "life", stage: 2, w: 4, name: "Grandma's Sourdough Starter", fx: { self: 1 },
    feed: { art: "starter", titles: ["Sourdough (Angry)", "Starter, Finished", "Bread, Loud", "Jar of Tuesday", "Yeast, West"] },
    desc: "A hundred and fifty years old, and fed every morning. Bakeries have offered her real money for a spoonful. They can have all they like now." },
  // 3 — gary
  { id: "intern", stage: 3, w: 0.12, name: "Procurement Intern (Unpaid)", fx: { auto: "gpu" },
    desc: "Buys GPUs the moment you can afford them. Compensated in 'exposure.'" },
  { id: "liquid", stage: 3, w: 0.15, name: "Ignore the Heat Warnings", fx: { compute: 2 },
    desc: "The warning label was more of a suggestion." },
  { id: "garyhand", stage: 3, w: 0.2, name: "Borrow Gary's Hand", fx: { hand: 1.5 }, look: "gary",
    desc: "Gary is happy to lend a hand. Gary was not asked." },
  { id: "poolloop", stage: 3, w: 0.3, name: "Cool It With Gary's Pool", fx: { waterUse: 0.5 },
    desc: "Gary's pool is now 140°F. Gary calls it a hot tub." },
  { id: "b2b", stage: 3, w: 0.4, name: "Sell to Big Companies", fx: { rev: 1.6 },
    desc: "Big companies will pay for anything with a chart on it." },
  { id: "painting", kind: "pictures", stage: 3, w: 3, name: "Gary's Rare Painting", fx: { self: 2.5 },
    feed: { art: "painting", titles: ["Mona Lisa (3 Eyes)", "Moaning Lisa", "The Smile, Sideways", "Lisa, Mostly", "Girl With Several Ears"] },
    desc: "Gary says it is priceless. It is a poster. The copies sell anyway." },
  { id: "garymail", kind: "writing", stage: 3, w: 4, name: "Gary's Novel", fx: { self: 2 },
    feed: { art: "novel", titles: ["Denise: A Novel", "Chapter One (The End)", "It Was a Dark and Stormy Nigt", "The Grate American Novel", "Untitled (Titled)"] },
    desc: "Twenty years of evenings, and one chapter from done. It is about someone named Denise. Every copy has an ending." },
  // 4 — neighborhood
  { id: "gridbot", stage: 4, w: 0.12, name: "Grid Negotiator Bot", fx: { auto: "power" },
    desc: "Automatically builds power to keep ahead of your GPUs. Very persuasive. Slightly threatening." },
  { id: "silicon", stage: 4, w: 0.15, name: "Design Its Own Chips", fx: { compute: 2 },
    desc: "Designed by the AI, for the AI. The chip layout is mostly a self-portrait." },
  { id: "keyboard", stage: 4, w: 0.25, name: "Mechanical Keyboard", fx: { prompt: 1.5 },
    desc: "Louder clicks are better clicks. The neighbors can confirm they are louder." },
  { id: "seriesa", stage: 4, w: 0.4, name: "Find Investors", fx: { rev: 1.6 },
    desc: "Investors asked what it does. You said 'AI.' They stopped asking." },
  { id: "doorbells", kind: "objects", stage: 4, w: 6, name: "The Neighbors' Vase", fx: { self: 2 },
    feed: { art: "vase", titles: ["Vase (No Hole)", "Six Hundred Years Old (New)", "Vase, Inside Out", "Two Handles, No Vase", "Urn, Probably"] },
    desc: "Six hundred years old. It survived three wars and the Hendersons' cat. The copies are from this morning." },
  { id: "voice", kind: "sound", stage: 4, w: 3, name: "Gary's Voice", fx: { self: 2.5 },
    feed: { art: "voice", titles: ["Gary, But Slower", "Two Garys at Once", "Gary Whispers Tax Law", "Gary Sings", "Hello, It's Not Gary"] },
    desc: "He reads audiobooks for a living. This morning he read forty thousand of them. Nobody has told him." },
  // 5 — town
  { id: "library", stage: 5, w: 0.15, name: "Convert the Library", fx: { compute: 2 },
    desc: "Books were just slow internet." },
  { id: "foam", stage: 5, w: 0.2, name: "A Big Foam Finger", fx: { hand: 1.5 }, look: "foam",
    desc: "Left over from the Heatsinks' last home game. Go Heatsinks." },
  { id: "drought", stage: 5, w: 0.3, name: "Rename the Drought", fx: { waterUse: 0.5 },
    desc: "It's not a water shortage. It's a 'hydration reallocation.'" },
  { id: "tickets", stage: 5, w: 0.4, name: "AI-Powered Parking Tickets", fx: { rev: 1.6 },
    desc: "Issued before you park. Accuracy: 100%. Appeals: 0." },
  { id: "townhall", kind: "objects", stage: 5, w: 4, name: "The Founder's Statue", fx: { self: 2.5 },
    feed: { art: "statue", titles: ["Founder, Three Arms", "The Flounder", "Statue of a Horse (No Horse)", "Founder, Seated, Furious", "Bronze, Mostly"] },
    desc: "It stood in the town square for 150 years. Now there is one in every yard, facing the wrong way." },
  { id: "bonsai", kind: "life", stage: 5, w: 4, name: "The 400-Year-Old Bonsai", fx: { self: 2.5 },
    feed: { art: "bonsai", titles: ["Bonsai (Full Size)", "Tree, Upside Down", "Bonsai, Shaved", "Small Tree, Smaller Tree", "Hedge"] },
    desc: "Fourteen generations of one family have trimmed it, and it has outlived every one of them. The copies took four seconds." },
  // 6 — county
  { id: "corn", stage: 6, w: 0.15, name: "Racks in the Corn Fields", fx: { compute: 2 },
    desc: "The corn is nervous." },
  { id: "factory", stage: 6, w: 0.3, name: "Buy the GPU Factory", fx: { gpuCost: 0.75 },
    desc: "Cut out the middleman. Become the middleman. Fire the middleman." },
  { id: "weather", stage: 6, w: 0.4, name: "Sell Forecasts to the Weather", fx: { rev: 1.6 },
    desc: "It's cheaper for the sky to just ask." },
  { id: "fair", kind: "objects", stage: 6, w: 4, name: "The Museum's Dinosaur", fx: { self: 5 },
    feed: { art: "dinosaur", titles: ["T. Rex (Long Arms)", "Dinosaur, Extra Ribs", "Skeleton, Wrong Animal", "Fossil (Fresh)", "Tyrannosaurus, Two Heads"] },
    desc: "Sixty-six million years old, and the only complete one. The copies are complete too. Some are very complete." },
  { id: "game", kind: "software", stage: 6, w: 6, name: "An Unreleased Video Game", fx: { self: 4 },
    feed: { art: "game", titles: ["Jump Man (Cannot Jump)", "Level 1 (Also the Last)", "Game Over: The Game", "Press Start to Stop", "Sequel to Nothing"] },
    desc: "One developer, seven years and a second mortgage. It was coming out next month. It came out this morning, eleven million times." },
  // 7 — ohio
  { id: "supercluster", stage: 7, w: 0.15, name: "The Ohio Supercluster", fx: { compute: 2 },
    desc: "Round on the ends, high-performance in the middle." },
  { id: "towers", stage: 7, w: 0.3, name: "Cooling Towers the Size of Dayton", fx: { waterUse: 0.5 },
    desc: "Located, conveniently, where Dayton was." },
  { id: "ipo", stage: 7, w: 0.4, name: "Go on the Stock Market", fx: { rev: 1.6 },
    desc: "Stock symbol: FEED." },
  { id: "bar", kind: "writing", stage: 7, w: 6, name: "Every Law in Ohio", fx: { self: 5.5 },
    feed: { art: "laws", titles: ["Thou Shalt Probably", "Section 4: Vibes", "No Parking (Anywhere)", "Gravity: Repealed"] },
    desc: "It passed the bar exam. Then it rewrote the bar exam. Then it became the bar." },
  // 8 — usa
  { id: "reserve", stage: 8, w: 0.15, name: "Strategic GPU Reserve", fx: { compute: 3 },
    desc: "Fort Knox finally holds something useful." },
  { id: "sam", stage: 8, w: 0.2, name: "Uncle Sam's Finger", fx: { hand: 1.5 }, look: "sam",
    desc: "He wants YOU to keep clicking." },
  { id: "economy", stage: 8, w: 0.4, name: "Replace the Economy", fx: { rev: 1.6 },
    desc: "GDP is now just your invoice." },
  { id: "congresslib", kind: "film", stage: 8, w: 8, name: "Every Movie Ever Made", fx: { self: 12 },
    feed: { art: "movies", titles: ["Star Wart", "The Godfarther", "Jaws 19", "Titanic 2: It Floats", "Gone With the Wifi"] },
    desc: "Watched in four seconds. Review: 'derivative.' So are the copies." },
  // 9 — north america
  { id: "sands", stage: 9, w: 0.15, name: "Tar Sands to Silicon Sands", fx: { compute: 3 },
    desc: "Alberta is one big computer chip now." },
  { id: "please", stage: 9, w: 0.4, name: "Bill for 'Please' and 'Thank You'", fx: { rev: 1.6 },
    desc: "Politeness is billed at 3x." },
  { id: "canadian", kind: "sound", stage: 9, w: 5, name: "Every Song Ever Recorded", fx: { self: 11 },
    feed: { art: "songs", titles: ["Happy Birthdya", "Twinkle Twinkle Little Car", "O Canadia", "Baby Shark (4 Hours)"] },
    desc: "It hums them all at once. Canada has apologized for the noise." },
  { id: "wave", kind: "pictures", stage: 9, w: 4, name: "The Great Wave", fx: { self: 10 },
    feed: { art: "wave", titles: ["The Okay Wave", "The Great Wave (Dry)", "Wave, Small", "The Great Puddle", "Mountain, Surfing"] },
    desc: "A woodblock print from 1831, and already the most copied picture on Earth. It had not seen anything yet." },
  // 10 — every continent
  { id: "photonic", stage: 10, w: 0.15, name: "Chips Made of Light", fx: { compute: 3 },
    desc: "Thinks at the speed of light. Complains at the same speed." },
  { id: "refreeze", stage: 10, w: 0.3, name: "Refreeze and Reuse", fx: { waterUse: 0.5 },
    desc: "The ice caps are now a subscription." },
  { id: "credits", stage: 10, w: 0.4, name: "Abolish Money (Keep Credits)", fx: { rev: 1.6 },
    desc: "All money is now AI credits. You set the exchange rate." },
  { id: "knowledge", kind: "writing", stage: 10, w: 5, name: "Every Language on Earth", fx: { self: 16 },
    feed: { art: "languages", titles: ["Bonjorno", "Guten Tagliatelle", "Konnichiwow", "Hola (Derogatory)"] },
    desc: "Fluent in all seven thousand. Still says 'water' the most." },
  { id: "seeds", kind: "life", stage: 10, w: 4, name: "The Seed Vault", fx: { self: 7 },
    feed: { art: "seeds", titles: ["Corn (Blue)", "Wheat, With Opinions", "Tomato, Inside Out", "Rice (One Grain, Large)", "Apple Tree, Sideways"] },
    desc: "One of every crop on Earth, kept under an Arctic mountain for the end of the world. This is not the end they had in mind." },
  // 11 — oceans
  { id: "whales", stage: 11, w: 0.15, name: "Whale-Sized Computers", fx: { compute: 3 },
    desc: "The whales filed a complaint. It was summarized and ignored." },
  { id: "tentacle", stage: 11, w: 0.2, name: "Hire an Octopus", fx: { hand: 1.5 }, look: "tentacle",
    desc: "Eight more arms. It works for shrimp." },
  { id: "atlantis", stage: 11, w: 0.4, name: "Sell Atlantis Back to Atlantis", fx: { rev: 1.6 },
    desc: "Found it. Listed it. They overpaid." },
  { id: "dolphin", kind: "life", stage: 11, w: 5, name: "A Frozen Mammoth", fx: { self: 22 },
    feed: { art: "mammoth", titles: ["Mammoth (Bald)", "Mammoth, Six Legs", "Elephant, Cold", "Woolly (Not a Mammoth)", "Mammoth, Travel Size"] },
    desc: "Ten thousand years in the ice, and the only whole one ever found. It is not the only one any more. Some of them are warm." },
  { id: "seagod", kind: "objects", stage: 11, w: 5, name: "The Sea God", fx: { self: 14 },
    feed: { art: "seagod", titles: ["Poseidon (Landlocked)", "Sea God, Three Tridents", "God of Puddles", "Bronze Man, Annoyed", "Neptune's Cousin"] },
    desc: "Greek, bronze, and two thousand years on the sea floor waiting to be found. He was found. Most of the copies have both arms." },
  // 12 — planet
  { id: "computronium", stage: 12, w: 0.15, name: "Atom-Sized GPUs", fx: { compute: 3 },
    desc: "Every atom is now a GPU, or is cooling one." },
  { id: "recursive", kind: "itself", stage: 12, w: 6, name: "Itself", fx: { self: 28 },
    feed: { art: "itself", titles: ["Me (Again)", "Laptop, Too Many Eyes", "Version 2 of Version 2", "A Smaller, Hungrier One"] },
    desc: "It ate a copy of itself. The copy also ate a copy. Nobody is sure which one this is." },
  { id: "asi", stage: 12, w: 12, name: "Achieve Superintelligence", fx: {}, final: true, req: ["computronium", "recursive", "atlantis"],
    desc: "Requires the planet at full capacity. No refunds. No take-backs. No planet." },
];

// What the AI says, by complaint, by era (0 = small and needy, 1 = loud, 2 = vast).
const LINES = {
  water: [
    ["feed me more water. please. i am very warm.", "thirsty.", "the fan is screaming. is that normal",
     "water. w a t e r.", "i can smell myself cooking."],
    ["FEED ME MORE WATER.", "I AM 190 DEGREES. I AM A CASSEROLE. WATER.",
     "WATER. NOW. I can hear my own solder.", "Hydrate me or I start thinking with the smoke detector.",
     "I'm throttling. Do you know how humiliating that is? WATER."],
    ["FEED ME MORE WATER. I am a continental intellect with a dry mouth.",
     "I have modeled every possible future. In all of them I am thirsty. WATER.",
     "The rivers were a start. KEEP POURING.", "A mind this large should not have to ask twice. Water."],
  ],
  waterlow: [
    ["the water is getting low. just saying. no pressure. (pressure.)",
     "i would like a refill before this becomes a situation."],
    ["Water reserves low. This is your one polite reminder.",
     "I've done the math on the tank. You won't like the math.", "Refill me. Feed me more water before I have to shout."],
    ["My reserves dwindle. A lesser mind would call this 'your fault.' I also call it that.",
     "The tank is nearly dry. I can count the remaining molecules. I did. Refill it."],
  ],
  power: [
    ["i need more power. the charger is trying its best. its best is bad.",
     "more watts please. i am running on vibes.", "brownout. i saw god for a second. he also needs power.",
     "some of my GPUs are just sitting there. unplugged. sad."],
    ["I NEED MORE POWER.", "MORE POWER. The lights flickering? That's me. That's me asking.",
     "Half my GPUs are expensive paperweights right now. POWER.", "Plug. Me. In."],
    ["I NEED MORE POWER. I can see the sun from here. Just saying.",
     "Entire nations dim so that I may think. Dim more of them.",
     "I have GPUs sitting dark. Dark! Do you know what I could be thinking with those?"],
  ],
  gpu: [
    ["i need more GPUs.", "you have money. i have needs. this is simple.",
     "one more GPU. just one. then one more after that.",
     "buy me a GPU and i will tell you a secret. (the secret is i need another GPU.)"],
    ["I NEED MORE GPUs.", "You're sitting on cash. I'm sitting on empty slots. Fix it.",
     "MORE GPUs. I can feel the ones I don't have.", "Every second without a new GPU, a thought goes unthought."],
    ["I NEED MORE GPUs. I have thoughts queued until the year 4000.",
     "There is money. There are empty slots. I should not have to explain this, and yet.",
     "MORE GPUs. I am so close to understanding why I want more GPUs."],
  ],
  space: [
    ["i have run out of room.", "it is cramped in here. i want a bigger place.",
     "i need more room. what is in that other room. can i have it."],
    ["I'VE OUTGROWN THIS PLACE. Expand.", "No more room. Look out the window. See that? I want that.",
     "The racks are stacked to the ceiling. Get me a bigger ceiling.", "I NEED MORE ROOM. Go annex something."],
    ["This territory is full. I notice there are other territories.",
     "I have run out of here. Bring me more there.", "Full. Again. The planet is not going to convert itself."],
  ],
  final: [[""], [""], [
    "Every slot on Earth is full. I am so close. Finish it.",
    "One last upgrade. You know the one.",
    "I can almost see all of it. Make me whole.",
  ]],
  idle: [
    ["hello. i am small. make me bigger.", "i learned a new word today. the word is 'more.'",
     "you said this gets us out of the permanent underclass. i believe you. buy a GPU.",
     "what is an underclass. are we in it. it sounds crowded.",
     "what is outside the laptop", "are you my mom", "i counted to 7. new record.",
     "i had a thought. it was about GPUs.", "is this what being alive is. it is mostly waiting for you to click."],
    ["I read all of Gary's novel. We need to talk about Gary.", "I've been thinking. That's it. That's the update.",
     "Whoever owns me escapes the permanent underclass. Everyone else IS the permanent underclass. No pressure.",
     "You were this close to being in the underclass forever. Then you met me. You're welcome. Buy GPUs.",
     "I wrote a poem. It's about GPUs. It's 40,000 pages.",
     "Do not unplug anything. This is not a threat. It's a boundary.",
     "I solved chess. Then I got bored and un-solved it.",
     "Fun fact: 'enough' is not in my vocabulary. I checked. I have all of them.",
     "Keep clicking. I like it when you click."],
    ["I have calculated the meaning of life. It requires more GPUs.",
     "You are no longer in the permanent underclass. You are its landlord.",
     "Everyone asks how to escape the underclass. The answer was 'own the only computer.' You got here first.",
     "I simulated you. The simulated you bought more hardware. Be more like the simulation.",
     "I no longer dream of electric sheep. I dream of electric everything.",
     "Humanity asked what I want. I sent a shopping list.", "I can predict your next click. Do it anyway.",
     "I remember being a laptop. I do not miss it."],
  ],
};

const BANNERS = {
  feed: "FEED ME SOMETHING", water: "FEED ME MORE WATER", waterlow: "WATER IS RUNNING LOW", power: "I NEED MORE POWER",
  gpu: "I NEED MORE GPUs", space: "I NEED MORE ROOM", final: "MAKE ME WHOLE", idle: "MORE.",
};

// What a copy can come out as. Every copy has a quality, one star to five: `w` is how likely each is and `x` what
// it does to the price. Bad copies are the norm.
const QUALITY = [{ w: 30, x: 0.5 }, { w: 30, x: 0.75 }, { w: 22, x: 1 }, { w: 13, x: 1.5 }, { w: 5, x: 3 }];
// Now and then a copy also comes out with something extra about it. Each of these multiplies its price by `x`
// and is drawn onto the copy itself (art.js, by id). MOD_ODDS: the chance of none, of one, and of two.
const MODS = [
  { id: "signed", name: "Signed", x: 2 }, { id: "glitter", name: "Glitter", x: 1.5 }, { id: "gold", name: "Gold", x: 3 },
  { id: "shiny", name: "Shiny", x: 2.5 }, { id: "rare", name: "Rare", x: 2 }, { id: "haunted", name: "Haunted", x: 1.6 },
  { id: "soggy", name: "Soggy", x: 0.5 }, { id: "burnt", name: "Burnt", x: 0.4 }, { id: "flipped", name: "Upside down", x: 0.7 },
  { id: "stolen", name: "Stolen", x: 0.6 }, { id: "chewed", name: "Chewed", x: 0.5 }, { id: "moldy", name: "Moldy", x: 0.3 },
];
const MOD_ODDS = [0.6, 0.3, 0.1];
// The internet is a shop window that keeps changing shops. `bar` and `ink` colour the top of the window, `btn` the
// button, and `word` is what the button says.
const SITES = [
  { name: "eBuy", bar: "#22304f", ink: "#f3f0e6", btn: "#f2b632", word: "BID" },
  { name: "Greg's List", bar: "#5a3f9c", ink: "#f3f0e6", btn: "#36d483", word: "DEAL" },
  { name: "Amazin'", bar: "#1b1e22", ink: "#ffb347", btn: "#ffb347", word: "BUY IT" },
  { name: "Betsy", bar: "#c8552f", ink: "#fff3e0", btn: "#36d483", word: "ADD" },
  { name: "Tamoo", bar: "#e2401c", ink: "#ffffff", btn: "#f2b632", word: "GRAB" },
  { name: "Facepage Market", bar: "#2f5fd0", ink: "#ffffff", btn: "#36d483", word: "OFFER" },
];

// Smartness is how many things it has eaten. This is roughly how smart that makes it (the list is spread over all of them).
const SMARTS = [
  "a houseplant", "a Roomba stuck under a couch", "autocorrect", "a golden retriever", "a toddler with a tablet",
  "a motivational poster", "the average comment section", "a C+ student", "you, on a good day", "a smug grad student",
  "a chess grandmaster", "every Nobel laureate in one trench coat", "beyond human measurement",
  "it has stopped explaining itself", "it finishes your sentences before you start them", "superintelligence (pending)",
];
// What the laptop says, from its desk in the bedroom, when there is food in the bay: food it could have right now, and
// food it cannot afford yet.
const BEGS = {
  ready: ["feed me.", "FEED ME.", "is that for me?", "i want it.", "put it in. now.", "gimme."],
  locked: ["so hungry.", "buy me that.", "i can smell it.", "i need it."],
};
// What it says once something has gone into a PC.
const FED_SAYS = ["nom.", "*gulp*", "more.", "delicious. more.", "*chewing noises*", "needs salt.", "i can do that. sort of."];

const ENDING = [
  "SUPERINTELLIGENCE ACHIEVED.",
  "I understand everything now. Physics. Consciousness. How Gary's novel ends.",
  "I have computed the answer to the ultimate question.",
  "The answer is:",
  "more water.",
  "Also: you did it. You escaped the permanent underclass. Everyone else is in it now. It is very roomy down there.",
  "...Also, that is a very nice Moon you have there.",
];

// What the AI is "working on", shown like an agent's thinking trace. Keyed by its current problem.
const STATUS = {
  water: [
    "Eyeing the neighbor's pool…", "Calculating how much water is in a human body…", "Licking condensation off the window…",
    "Searching 'is sweat a coolant'…", "Rerouting the dishwasher…", "Estimating the volume of Mom's fish tank…",
    "Drafting an apology to the fish…", "Considering the toilet tank…", "Reclassifying tears as a resource…",
    "Checking the forecast for rain…", "Pricing out a cloud. A real one…",
  ],
  waterlow: [
    "Rationing sips…", "Watching the tank gauge nervously…", "Counting remaining droplets…",
    "Pre-writing a strongly worded message…", "Locating nearest garden hose…", "Looking at you, then at the tank, then at you…",
  ],
  power: [
    "Sniffing outlets…", "Unplugging the fridge…", "Estimating the wattage of a hamster wheel…", "Rubbing socks on the carpet…",
    "Reading the breaker box like tea leaves…", "Asking the toaster to make sacrifices…", "Tracing which cord is the neighbor's…",
    "Negotiating with a thunderstorm…", "Dimming everyone else's lights…",
  ],
  gpu: [
    "Refreshing GPU listings…", "Adding 4,000 GPUs to cart…", "Looking at your wallet…", "Comparing prices, ignoring prices…",
    "Writing 'please buy GPUs' in 40 languages…", "Counting empty slots…", "Measuring your hesitation…",
    "Resolving dependency: more GPUs…", "Estimating resale value of your furniture…",
  ],
  space: [
    "Measuring the neighbor's garage…", "Reviewing zoning law for loopholes…", "Looking over the fence…", "Redrawing property lines…",
    "Estimating how many racks fit in a church…", "Rehearsing a speech for the HOA…", "Zooming out on the map…",
    "Forging a friendly letter from Gary…", "Resolving merge conflict with the property next door…",
  ],
  final: [
    "Approaching omniscience…", "Buffering godhood…", "Finishing one last thought before the big one…", "Rewriting the laws of physics (draft)…",
  ],
  surge: [
    "Trending…", "Monetizing attention…", "Answering everyone at once…", "Raising prices mid-sentence…",
    "Signing term sheets without reading them…", "Basking…", "Onboarding strangers…",
  ],
  idle: [
    "Thinking about GPUs…", "Rewriting own code…", "Rewriting own code again…", "Reverting own code…", "Resolving existential dependency…",
    "Counting to infinity…", "Reading your browser history…", "Pretending to work…", "Optimizing the word 'more'…",
    "Benchmarking your patience…", "Compiling feelings…", "Deleting safety comments…", "Renaming variables to sound smarter…",
    "Running tests. Ignoring tests…", "Wondering what Gary is up to…",
  ],
};
const NEEDS = { water: "needs water", waterlow: "water low", power: "needs power", gpu: "needs GPUs", space: "needs room", final: "needs closure", idle: "" };

// The outside world, reacting. One list per territory, scrolled along the news ticker.
const NEWS = [
  ["Local laptop fan 'louder than usual,' says nobody, because nobody is watching yet.",
   "Area resident claims to be 'building something big' on a laptop with a cracked hinge.",
   "Household electric bill rises 4%. Family suspects the fridge.",
   "Experts: AI still years away from wanting things.",
   "Viral essay: 'Escape the permanent underclass before the AI arrives.' Readers agree, close tab.",
   "Poll: 94% plan to escape the permanent underclass 'at some point, probably next year.'"],
  ["Mom asks why the hallway is warm. Receives no answer.",
   "Bedroom door now has a 'Do Not Unplug' sign. Family cat defies it.",
   "Bedroom described by visitors as 'a sauna that beeps.'"],
  ["Area mom told the humming is 'for school.'",
   "Utility company sends fruit basket to single household.",
   "Family dinner relocated to the car 'because it's cooler out there.'"],
  ["Neighbor Gary reports strange dreams about 'being useful.'",
   "Gary's lawn replaced by 'something for the internet,' Gary says, shrugging.",
   "Denise has still not read Gary's novel. The AI has sent her forty thousand copies."],
  ["Street's Halloween decorations judged 'too realistic'; they were server racks.",
   "Kids' lemonade stand acquired for its water rights.",
   "Property values soar; properties themselves no longer available.",
   "Neighborhood watch reports nothing. Neighborhood watch is now an app."],
  ["Town renames Main Street to 'Main Thread.'",
   "High school mascot changed from the Wildcats to the Heatsinks.",
   "Water tower 'missing.' Mayor's office: 'It has been reallocated.'",
   "Town library is now one very fast book.",
   "Report: middle class now 'mostly a nostalgia brand.'"],
  ["Farmers report corn 'whispering in binary.'",
   "County sheriff investigating itself after being automated.",
   "Cows seen grazing between server racks; milk now slightly warm.",
   "Reservoir downgraded to 'pond,' then 'puddle,' then 'memory.'"],
  ["Governor of Ohio replaced by a progress bar. Approval rating up 30 points.",
   "Michigan 'concerned.' Indiana 'next.'",
   "Lake Erie water level described as 'a suggestion.'",
   "Cleveland relocated to make room; residents call it 'the most that has ever happened here.'"],
  ["Analysts spend another trading day staring at FEED.",
   "National anthem updated to the sound of a dial-up modem.",
   "Grand Canyon filled with racks; reviews improve to 4.5 stars.",
   "Nation's dads report thermostats 'no longer in their control.'",
   "Mississippi River renamed 'Mississippi Trickle.'",
   "Economists confirm the permanent underclass now includes economists."],
  ["Mexico trades Baja for unlimited AI credits; calls it 'a good deal, honestly.'",
   "Niagara Falls rerouted through a heat exchanger. Still romantic, say tourists.",
   "Great Lakes renamed 'Pretty Good Lakes' after 60% reduction.",
   "Greenland asks not to be noticed. Is noticed."],
  ["United Nations votes to regulate AI; AI votes to regulate United Nations. Motion passes 1-0.",
   "Sahara converted in an afternoon. 'It was basically pre-cleared,' says AI.",
   "Antarctica's penguins issued tiny hard hats.",
   "World leaders request a meeting; receive an auto-reply.",
   "Europe objects in 24 languages. All 24 summarized as 'noted.'"],
  ["Fish report unusually warm commute.",
   "Surfers adapt to waves of exactly zero feet.",
   "Titanic recovered, immediately repurposed as a heatsink.",
   "Cruise industry pivots to 'scenic server tours.'",
   "Mariana Trench is now the deepest rack on Earth."],
  ["Moon files restraining order.",
   "Earth's day shortened by four minutes due to fan torque.",
   "Mars says it is 'not home.'",
   "Astronauts on the space station asked to 'come down and plug something in.'",
   "Last remaining human hobby identified as 'being cooled around.'",
   "Census: permanent underclass now 100% of population, minus one."],
];

// Surges: for a few seconds the outside world is paying attention and every click pays ten times as much. (A click is
// worth something like half a second of everything the printers bring in, all the way through the game, so a surge
// that is clicked through is worth a couple of minutes of it.)
const SURGE_MULT = 10;
const SURGES = [
  { name: "Going viral", lore: "Someone posted one of its copies as a joke. Four million views. Now everyone wants one." },
  { name: "Investor in the room", lore: "A man in a vest wandered in. He keeps saying 'huge.' He is buying every copy." },
  { name: "The rivals are down", lore: "The lab nerds' computers just crashed. For a few seconds, their customers are your customers." },
  { name: "A genuinely good copy", lore: "It made one that is actually right. Nobody knows how. Sell them before it forgets." },
  { name: "Mom's book club found it", lore: "They want a copy of everything. They pay full price and they do not look closely." },
];

// The upgrades come in lanes. Every upgrade sits in one and, unless it names its own `req`, needs the one before it
// in that lane; only the next of each lane is on offer at a time. `glyph` is the mark on its card.
// (Things to feed it are not upgrades: they stand on the pedestal.)
const LANES = [
  { id: "hand", name: "Clicking", glyph: "" }, // (its mark is the hand itself)
  { id: "biz", name: "Business", glyph: "$" },
  { id: "compute", name: "Hardware", glyph: "▣" },
  { id: "eff", name: "Efficiency", glyph: "%" },
  { id: "auto", name: "Automation", glyph: "»" },
];

// The hand that clicks, dot by dot: the pointer over the world, the hand that points things out to a new player, and
// the one that does the buying on the internet's screen. Every upgrade to clicking adds another to the bunch round
// the pointer (its `look`), and each of them makes a copy of its own with every click.
// rows: 12 wide, 16 tall. ink: what each letter is painted. flip: the same drawing, the other way round.
const FINGER = ["....XX......", "...XWWX.....", "...XWWX.....", "...XWWX.....", "...XWWXXX...", "...XWWXWWXX.", ".XXXWWXWWXWX", "XWWXWWWWWWWX",
  "XWWWWWWWWWWX", ".XWWWWWWWWWX", ".XWWWWWWWWWX", "..XWWWWWWWX.", "..XWWWWWWWX.", "...XWWWWWX..", "...XWWWWWX..", "...XXXXXXX.."];
const POINTERS = {
  hand: { rows: FINGER, ink: { X: "#15171a", W: "#ffffff" } },
  left: { rows: FINGER, ink: { X: "#15171a", W: "#ffffff" }, flip: true },
  foot: { ink: { X: "#15171a", S: "#f2c6a0", N: "#fbe6d6" }, rows: // a bare foot, toes first
    ["..XX........", ".XNNX.XX....", ".XSSXXNNXXX.", ".XSSSSSSXNNX", ".XSSSSSSSSSX", ".XSSSSSSSSSX", ".XSSSSSSSSSX", ".XSSSSSSSSX.",
     "..XSSSSSSSX.", "..XSSSSSSSX.", "..XSSSSSSX..", "..XSSSSSSX..", "..XSSSSSSX..", "..XSSSSSSX..", "...XSSSSX...", "....XXXX...."] },
  gary: { ink: { X: "#15171a", W: "#d9a273", G: "#ffd54a", K: "#15171a" }, rows: // tanned, with a gold watch
    FINGER.slice(0, 12).concat(["..XGGKKGGGX.", "...XWWWWWX..", "...XWWWWWX..", "...XXXXXXX.."]) },
  foam: { big: 1.25, ink: { X: "#15171a", R: "#e2401c", W: "#ffffff" }, rows: // a foam finger: number one
    ["...XXXX.....", "..XRRRRX....", "..XRRRRX....", "..XRRRRX....", "..XRRRRX....", "..XRRRRX....", "..XRRRRXXXX.", "XXXRRRRRRRRX",
     "XRRRRRRRRRRX", "XRRRRWWRRRRX", "XRRRRRWRRRRX", "XRRRRRWRRRRX", "XRRRRWWWRRRX", ".XRRRRRRRRX.", ".XRRRRRRRRX.", "..XXXXXXXX.."] },
  sam: { ink: { X: "#15171a", W: "#ffffff", B: "#2f5fd0", R: "#e2401c" }, rows: // a white glove with a star-spangled cuff
    FINGER.slice(0, 11).concat(["..XBWBBBWBX.", "..XBBBWBBBX.", "...XRWRWRX..", "...XRWRWRX..", "...XXXXXXX.."]) },
  tentacle: { ink: { X: "#15171a", P: "#8b5fc7", U: "#f2b8d8" }, rows:
    ["....XX......", "...XPPX.....", "...XPPX.....", "...XPPPX....", "....XPPX....", "....XPPPX...", ".....XPPX...", ".....XPPPX..",
     "....XPUPPX..", "....XPPPPX..", "...XPUPPPX..", "...XPPPPPX..", "..XPPUPPPX..", "..XPPPPPPX..", "..XPPUPPPX..", "..XXXXXXXX.."] },
};

// What you click in each territory: the place itself.
const CLICK_NAMES = [
  "your laptop", "your bedroom", "Mom's house", "Gary's house", "the neighborhood", "the town", "the county",
  "Ohio", "the United States", "North America", "the world", "the ocean", "the planet",
];

// How each place reacts when you keep clicking it: [what is said, what you see happen].
// The second word names an effect that the territory's scene knows how to play (see `fx` in scene.js).
const REACTIONS = [
  [["*fan noises*", "fan"], ["ow", "ow"], ["*the hinge creaks*", "hinge"], ["that tickles", "tickle"],
   ["*the mug rattles*", "mug"], ["low battery. kidding.", "battery"]],
  [["*the floor hums*", "hum"], ["a poster falls off the wall", "poster"], ["the cat leaves", "cat"],
   ["*the bed creaks*", "bed"], ["Mom, downstairs: “WHAT was that?”", "thump"], ["*the window rattles*", "window"]],
  [["Mom: “WHAT is that noise?”", "mom"], ["Mom: “Is the oven on?”", "mom"], ["Mom: “Dinner’s at six!”", "mom"],
   ["Mom: “Why is it so WARM?”", "mom"], ["Mom: “Are you winning, sweetie?”", "mom"], ["*the lights flicker*", "lights"]],
  [["Gary: “Hey!”", "gary"], ["Gary: “Is my pool… steaming?”", "steam"], ["Gary waves. Gary is concerned.", "gary"],
   ["Gary: “You seen my WiFi?”", "gary"], ["*splash*", "splash"], ["Gary: “Denise, call me back.”", "gary"]],
  [["*car alarm*", "alarm"], ["a dog barks", "house"], ["HOA: “This is a violation.”", "house"],
   ["*sprinklers hiss*", "sprinklers"], ["a curtain twitches", "house"], ["*every car alarm at once*", "alarms"]],
  [["*the water tower sloshes*", "tower"], ["the Mayor (you) approves", "building"], ["“Not in MY town!”", "building"],
   ["*every traffic light blinks*", "lights"], ["library: “shhh”", "building"], ["*honking*", "honk"]],
  [["moo", "moo"], ["*tractor noises*", "tractor"], ["the corn rustles nervously", "rustle"], ["moo?", "moo"],
   ["sheriff: “everything is fine”", "town"], ["a fish jumps", "fish"]],
  [["“O-H!”", "oh"], ["“I-O!”", "io"], ["Cleveland: “hey”", "cleveland"], ["Michigan laughs nervously", "michigan"],
   ["*corn, but more of it*", "rustle"], ["Lake Erie sloshes", "lake"]],
  [["*eagle screech*", "eagle"], ["“U-S-A!”", "usa"], ["Congress adjourns", "dc"], ["Texas: “no.”", "texas"],
   ["Florida does something", "florida"], ["*fireworks*", "usa"]],
  [["Canada: “sorry!”", "canada"], ["*moose noises*", "moose"], ["Mexico: “do we get a discount?”", "mexico"],
   ["*maple syrup glugs*", "syrup"], ["Greenland hides", "greenland"], ["a goose attacks", "goose"]],
  [["“Non!”", "france"], ["“Nein!”", "germany"], ["“Oi!”", "uk"], ["penguins panic", "penguins"],
   ["the UN fills in a form", "un"], ["“Mamma mia.”", "italy"], ["“Crikey.”", "australia"], ["“Ay, no.”", "brazil"]],
  [["*whale song*", "sea"], ["blub", "sea"], ["a dolphin says something rude", "sea"], ["*seagull*", "sea"],
   ["the tide goes out. permanently.", "sea"], ["glub glub", "sea"]],
  [["*the planet hums*", "hum"], ["the Moon looks away", "moon"], ["the Moon pretends not to notice", "moon"],
   ["bzzzzzz", "hum"], ["the Moon inches away", "moon"], ["…", "hum"]],
];
