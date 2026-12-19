// Training Combos stores item identity separately from the recipe that found it.
// Quality is intrinsic to a print, so an alternate route cannot upgrade
// the same item over and over. Originals are 0 and common prints start at 1.
const Recipes = (() => {
  const qualityByArt = new Map([...PRINT_BY_ART.values()].map(p => [p.art, p.quality || 1]));
  const quality = art => qualityByArt.get(art) || 0;
  const tables = new Map(), next = new Map(), direct = new Map();
  const get = (a, b) => tables.get(pairKey(a, b));
  const sources = new Set(PROJECTS.filter(p => p.feed).map(p => p.feed.art));
  const tiers = {
    2: ["vault", "audio", "mix_painting_wave", "mix_homework_languages", "mix_homework_novel", "mix_seagod_vase", "mix_bonsai_seeds", "mix_homework_itself", "mix_itself_seeds", "mix_dinosaur_game", "mix_dinosaur_mammoth", "mix_diary_voice"],
    3: ["mix_album_laws", "mix_diary_mammoth", "mix_album_voice", "mix_seagod_wave", "mix_painting_vase", "mix_diary_novel", "mix_movies_novel", "mix_bonsai_mammoth", "mix_bonsai_vase", "mix_languages_voice", "mix_diary_laws", "mix_itself_mammoth", "mix_seagod_tape"],
    4: ["mix_album_statue", "mix_laws_tape", "mix_diary_movies", "mix_languages_movies", "mix_bonsai_wave", "mix_mammoth_seeds", "mix_itself_languages", "mix_languages_songs", "mix_movies_songs", "mix_bonsai_tape", "mix_game_movies", "mix_itself_wave", "mix_laws_novel", "mix_novel_voice", "mix_album_diary"],
    5: ["mix_bonsai_itself", "mix_bonsai_diary", "mix_laws_movies", "mix_seeds_songs", "mix_bonsai_seagod", "mix_game_songs", "mix_album_movies", "mix_album_wave", "mix_novel_tape", "mix_songs_voice", "mix_game_itself"],
    6: ["mix_bonsai_game", "mix_itself_songs"],
  };
  for (const [rank, items] of Object.entries(tiers)) {
    for (const art of items) {
      if (!PRINT_BY_ART.has(art)) throw Error("Unknown creation " + art);
      qualityByArt.set(art, +rank);
    }
  }

  // A finish belongs to the creation, even on an alternate route or a save
  // from before finishes existed. Its premium always fits inside one tier.
  const finishes = [
    { id: "frosted", name: "Frosted", points: 1, color: "#9de8ff" },
    { id: "gilded", name: "Gilded", points: 2, color: "#ffd477" },
    { id: "charged", name: "Charged", points: 3, color: "#74f6d9" },
    { id: "prismatic", name: "Prismatic", points: 4, color: "#edabff" },
  ];
  const rarities = [null, ["Common", "#d0dae3"], ["Uncommon", "#7de7a4"], ["Rare", "#87cbff"],
    ["Epic", "#ca9dff"], ["Legendary", "#ffc453"], ["Mythic", "#ff89ad"],
    ["Celestial", "#79ebff"], ["Cosmic", "#ffe994"], ["Eternal", "#c4ffb1"],
    ["Ascendant", "#ffab82"], ["Transcendent", "#ffa2fa"], ["Infinite", "#aafaff"]];
  const signatures = {
    secret: "charged", scorecard: "gilded", audio: "prismatic", vault: "gilded",
    mix_album_painting: "prismatic", mix_diary_mammoth: "frosted", mix_album_laws: "frosted",
    mix_album_statue: "gilded", mix_bonsai_itself: "charged", mix_bonsai_game: "prismatic",
    mix_itself_songs: "charged",
    scout: "gilded", replay: "charged", highlights: "gilded", cinema: "prismatic", arcade: "charged",
    greenhouse: "frosted", amber: "gilded", hatch: "charged", beacon: "frosted", sonar: "charged",
    sub: "gilded", rocket: "prismatic", station: "frosted", world: "charged", radio: "gilded", engine: "prismatic",
    recipebook: "gilded", mixer: "charged", cake: "frosted", cottage: "frosted",
    castle: "prismatic", popcorn: "gilded", pinball: "charged", timepiece: "gilded",
    mirrorball: "prismatic", carousel: "gilded", lantern: "charged", chopper: "frosted",
    honey: "gilded", dragon: "charged", penguin: "frosted", jelly: "prismatic",
    blackhole: "frosted", portal: "charged", orrery: "prismatic",
    crown: "gilded", chalice: "gilded", buckler: "gilded", scepter: "gilded", flail: "charged",
    wand: "prismatic", forge: "charged", mirror: "prismatic", astrolabe: "gilded", halo: "gilded",
    clocktower: "gilded", fountain: "frosted", milldam: "charged", cathedral: "prismatic",
    fortress: "frosted", worldtree: "gilded", infinitecity: "prismatic", sphinx: "gilded",
    yeti: "frosted", phoenix: "charged", unicorn: "prismatic", pegasus: "frosted",
    thunderbird: "charged", scarab: "gilded", sunlion: "gilded", starwhale: "prismatic",
    plasmaball: "charged", stasis: "frosted", prism: "prismatic", gauntlet: "charged",
    dyson: "gilded", sundial: "gilded", vortex: "prismatic", angel: "gilded",
    lotusgem: "prismatic", cosmicegg: "charged", infinity: "prismatic",
  };
  const profiles = new Map();
  for (const [art, level] of qualityByArt) {
    let seed = 2166136261;
    for (const ch of art) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
    const finish = finishes.find(f => f.id === signatures[art]) || finishes[seed >>> 30];
    const [rarity, color] = rarities[level];
    profiles.set(art, { quality: level, rarity, color, finish, bonus: (level * 5 + finish.points) / 100 });
  }

  // Milestone recipes have no direct two-source shortcut.
  const milestones = [
    ["secret", "mix_album_painting", "vault"], // Family Vault
    ["vault", "mammoth", "mix_diary_mammoth"], // Cold Case
    ["mix_diary_mammoth", "tape", "mix_laws_tape"], // Exhibit A
    ["mix_laws_tape", "movies", "mix_laws_movies"], // Final Ruling
    ["vault", "album", "mix_album_laws"], // Family Records
    ["mix_album_laws", "bonsai", "mix_album_statue"], // Family Tree
    ["mix_album_statue", "itself", "mix_bonsai_itself"], // Decision Tree
    ["mix_bonsai_itself", "game", "mix_bonsai_game"], // Root Access
    ["mix_album_statue", "secret", "mix_bonsai_diary"], // Tree of Secrets
    ["mix_bonsai_tape", "seeds", "mix_seeds_songs"], // Vinyl Bloom
    ["mix_bonsai_vase", "mix_seagod_wave", "mix_bonsai_wave"], // Tidal Twist
    ["mix_bonsai_wave", "mix_seagod_statue", "mix_bonsai_seagod"], // Reef Keeper
    ["mix_game_movies", "mix_movies_songs", "mix_game_songs"], // Rhythm Pad
    ["mix_game_songs", "itself", "mix_itself_songs"], // Bass Processor
    ["mix_album_painting", "audio", "mix_album_voice"], // Talking Picture
    ["mix_album_voice", "movies", "mix_diary_movies"], // Home Movies
    ["mix_diary_movies", "album", "mix_album_movies"], // Family Matinee
    ["mix_movies_novel", "mix_languages_laws", "mix_languages_movies"], // Dub Club
  ];
  const reserved = new Set(milestones.map(r => r[2]));
  const paths = new Map(milestones.map(([a, b, out]) => [out, [a, b]]));

  // All three recipe sources use the same strict ordering. A directed
  // cycle would require at least one flat or decreasing edge.
  function add(a, b, art) {
    if (a === b || get(a, b) || quality(art) <= Math.max(quality(a), quality(b))) return;
    const product = PRINT_BY_ART.get(art);
    tables.set(pairKey(a, b), product);
    for (const [from, partner] of [[a, b], [b, a]]) {
      if (!next.has(from)) next.set(from, []);
      next.get(from).push({ partner, product });
    }
  }
  for (const [a, b, out] of milestones) add(a, b, out);
  for (const [key, product] of DISCOVERIES) {
    if (reserved.has(product.art)) {
      TRAINING_PRINTS.delete(key);
      continue;
    }
    const [a, b] = key.split("+");
    direct.set(product.art, [a, b]);
    add(a, b, product.art);
  }

  // Specific combinations take priority over the broader rules below.
  add("secret", "album", "mix_album_diary");
  add("vault", "novel", "mix_diary_novel");
  add("mix_novel_voice", "mix_movies_songs", "mix_novel_tape");
  add("mix_bonsai_vase", "mix_dinosaur_mammoth", "mix_mammoth_seeds");
  add("mix_bonsai_vase", "mix_diary_songs", "mix_bonsai_tape");
  add("mix_diary_novel", "mix_homework_laws", "mix_laws_novel");
  add("mix_homework_laws", "mix_movies_novel", "mix_laws_novel");

  const traits = {
    paper: "homework secret mix_homework_novel mix_diary_laws mix_homework_languages mix_diary_languages mix_languages_novel mix_diary_itself mix_album_homework mix_homework_statue mix_homework_songs mix_diary_starter mix_diary_dinosaur mix_diary_wave mix_album_laws mix_novel_vase".split(" "),
    learning: "homework mix_homework_starter mix_homework_novel mix_homework_laws mix_homework_languages mix_languages_novel mix_album_homework mix_homework_painting mix_homework_voice mix_bonsai_homework mix_dinosaur_homework mix_game_homework mix_homework_itself mix_languages_tape mix_album_languages".split(" "),
    secret: "diary secret mix_diary_laws mix_diary_starter mix_diary_voice mix_diary_wave vault".split(" "),
    personal: "diary secret mix_album_painting mix_diary_languages mix_diary_itself mix_diary_painting mix_diary_wave".split(" "),
    tape: "tape mix_homework_tape mix_painting_tape mix_seeds_tape mix_mammoth_tape mix_itself_tape".split(" "),
    audio: "tape voice audio mix_tape_voice mix_songs_tape mix_songs_voice mix_movies_songs mix_card_tape mix_homework_tape mix_diary_songs mix_painting_tape mix_bonsai_tape mix_seagod_tape mix_album_songs mix_songs_starter mix_songs_vase mix_dinosaur_voice mix_itself_voice mix_dinosaur_songs mix_songs_wave mix_seagod_songs".split(" "),
    family: "album mix_album_card mix_album_diary mix_album_homework mix_album_statue mix_album_bonsai mix_album_seagod".split(" "),
    picture: "album mix_album_diary mix_album_painting mix_album_wave mix_album_homework mix_diary_painting mix_album_dinosaur mix_album_mammoth mix_album_itself".split(" "),
    paint: "painting mix_card_painting mix_album_painting mix_painting_wave mix_homework_painting mix_diary_painting mix_dinosaur_painting mix_mammoth_painting mix_itself_painting".split(" "),
    book: "novel mix_novel_painting mix_diary_laws mix_languages_novel mix_album_novel mix_novel_starter mix_dinosaur_novel mix_mammoth_novel".split(" "),
    story: "novel audio mix_homework_novel mix_diary_novel mix_novel_painting mix_novel_voice mix_diary_languages mix_diary_itself mix_diary_dinosaur mix_album_novel mix_novel_starter mix_dinosaur_novel mix_mammoth_novel".split(" "),
    pot: "vase mix_painting_vase mix_dinosaur_vase mix_seagod_vase mix_card_vase mix_homework_vase mix_diary_vase mix_tape_vase mix_album_vase mix_starter_vase mix_novel_vase mix_laws_vase mix_languages_vase mix_itself_vase".split(" "),
    speech: "voice mix_homework_languages mix_card_voice mix_homework_voice mix_statue_voice mix_game_voice mix_itself_voice".split(" "),
    plant: "bonsai mix_bonsai_vase mix_bonsai_seeds mix_bonsai_mammoth mix_mammoth_seeds mix_bonsai_diary mix_album_statue mix_bonsai_painting mix_bonsai_novel mix_seeds_statue mix_bonsai_dinosaur mix_bonsai_wave mix_bonsai_languages mix_seeds_songs mix_seeds_wave".split(" "),
    fossil: "dinosaur mix_dinosaur_statue mix_dinosaur_game mix_dinosaur_homework mix_album_dinosaur mix_dinosaur_painting mix_bonsai_dinosaur mix_dinosaur_laws mix_dinosaur_movies mix_dinosaur_wave mix_dinosaur_languages".split(" "),
    game: "game mix_dinosaur_game mix_game_itself mix_card_game mix_game_homework mix_album_game mix_game_starter mix_game_painting mix_game_novel mix_game_vase mix_game_statue mix_bonsai_game mix_game_laws mix_game_wave mix_game_seagod".split(" "),
    legal: "laws mix_homework_laws mix_diary_laws mix_laws_statue mix_game_laws mix_laws_movies mix_laws_wave".split(" "),
    film: "movies mix_movies_novel mix_game_movies mix_card_movies mix_homework_movies mix_diary_movies mix_movies_tape mix_album_movies mix_movies_painting mix_movies_statue mix_mammoth_movies".split(" "),
    music: "songs mix_tape_voice mix_songs_tape mix_movies_songs mix_card_tape mix_homework_tape mix_homework_songs mix_diary_songs mix_seagod_tape mix_album_songs mix_songs_starter mix_painting_songs mix_bonsai_songs mix_dinosaur_songs mix_songs_wave mix_languages_songs mix_seagod_songs".split(" "),
    melody: "songs mix_tape_voice mix_songs_tape mix_movies_songs mix_card_tape mix_homework_songs mix_diary_songs mix_seagod_tape mix_songs_starter mix_painting_songs mix_songs_vase mix_bonsai_songs mix_dinosaur_songs mix_seagod_songs".split(" "),
    sea: "wave mix_painting_wave mix_seagod_vase mix_seagod_wave mix_homework_wave mix_tape_wave mix_starter_wave mix_voice_wave mix_bonsai_wave mix_game_wave mix_movies_wave mix_songs_wave mix_mammoth_wave mix_itself_wave".split(" "),
    translation: "languages mix_languages_novel mix_languages_voice mix_languages_laws mix_languages_tape mix_album_languages mix_languages_painting mix_bonsai_languages mix_dinosaur_languages mix_game_languages mix_languages_movies mix_languages_wave mix_itself_languages".split(" "),
    seed: "seeds mix_seeds_tape mix_album_seeds mix_seeds_voice mix_laws_seeds mix_seeds_wave mix_seagod_seeds".split(" "),
    ice: "mammoth mix_dinosaur_mammoth mix_diary_mammoth mix_mammoth_tape mix_album_mammoth mix_laws_mammoth mix_mammoth_wave mix_languages_mammoth mix_itself_mammoth".split(" "),
    wildlife: "mammoth mix_bonsai_mammoth mix_dinosaur_seagod mix_card_mammoth mix_diary_mammoth mix_mammoth_tape mix_album_mammoth mix_mammoth_novel mix_mammoth_voice mix_game_mammoth mix_mammoth_movies mix_languages_mammoth mix_mammoth_seagod".split(" "),
    myth: "seagod mix_seagod_statue mix_dinosaur_seagod mix_card_seagod mix_diary_seagod mix_painting_seagod mix_seagod_voice mix_game_seagod mix_mammoth_seagod mix_itself_seagod".split(" "),
    code: "itself mix_languages_laws mix_card_itself mix_homework_itself mix_itself_tape mix_itself_starter mix_itself_painting mix_itself_novel mix_itself_voice mix_itself_statue mix_bonsai_itself mix_itself_laws mix_itself_movies mix_itself_songs mix_itself_languages mix_itself_seeds mix_itself_mammoth".split(" "),
    playback: "audio mix_novel_voice mix_songs_tape mix_movies_songs mix_card_tape mix_homework_tape mix_diary_songs mix_painting_tape mix_seagod_tape mix_album_songs mix_songs_vase mix_dinosaur_voice mix_itself_voice mix_dinosaur_songs mix_songs_wave mix_seagod_songs".split(" "),
  };
  const rules = [
    ["personal", "tape", "audio"], // Audio Diary
    ["secret", "book", "mix_diary_novel"], // Tell-All
    ["secret", "legal", "mix_diary_laws"], // Sealed Testimony
    ["secret", "speech", "mix_diary_voice"], // Confessional
    ["secret", "ice", "mix_diary_mammoth"], // Cold Case
    ["paper", "family", "mix_album_diary"], // Scrapbook
    ["family", "film", "mix_diary_movies"], // Home Movies
    ["picture", "audio", "mix_album_voice"], // Talking Picture
    ["story", "film", "mix_movies_novel"], // Screen Adaptation
    ["story", "audio", "mix_novel_voice"], // Audiobook
    ["film", "game", "mix_game_movies"], // Cutscene
    ["film", "music", "mix_movies_songs"], // Soundtrack
    ["music", "speech", "mix_songs_voice"], // Karaoke Night
    ["audio", "plant", "mix_bonsai_tape"], // Lo-Fi Garden
    ["plant", "pot", "mix_bonsai_vase"], // Pocket Garden
    ["plant", "ice", "mix_mammoth_seeds"], // Tundra Bloom
    ["pot", "paint", "mix_painting_vase"], // Painted Porcelain
    ["picture", "sea", "mix_album_wave"], // Beach Memories
    ["sea", "paint", "mix_painting_wave"], // Seascape
    ["myth", "sea", "mix_seagod_wave"], // High Tide
    ["sea", "melody", "mix_seagod_tape"], // Sea Shanty
    ["fossil", "game", "mix_dinosaur_game"], // Fossil Quest
    ["fossil", "ice", "mix_dinosaur_mammoth"], // Ice Age
    ["wildlife", "plant", "mix_bonsai_mammoth"], // Woolly Topiary
    ["pot", "sea", "mix_seagod_vase"], // Tide Vessel
    ["translation", "speech", "mix_languages_voice"], // Live Translation
    ["code", "translation", "mix_itself_languages"], // Machine Translation
    ["code", "game", "mix_game_itself"], // New Game Plus
    ["code", "seed", "mix_itself_seeds"], // Fresh Install
    ["code", "sea", "mix_itself_wave"], // Cache Splash
    ["code", "plant", "mix_bonsai_itself"], // Decision Tree
    ["code", "ice", "mix_itself_mammoth"], // Permafrost Drive
    ["seed", "plant", "mix_bonsai_seeds"], // Tiny Forest
    ["seed", "ice", "mix_mammoth_seeds"], // Tundra Bloom
    ["seed", "playback", "mix_seeds_songs"], // Vinyl Bloom
    ["playback", "game", "mix_game_songs"], // Rhythm Pad
    ["melody", "translation", "mix_languages_songs"], // Global Groove
    ["film", "legal", "mix_laws_movies"], // Final Ruling
    ["film", "translation", "mix_languages_movies"], // Dub Club
    ["learning", "code", "mix_homework_itself"], // Auto Tutor
    ["learning", "translation", "mix_homework_languages"], // Flash Cards
    ["learning", "book", "mix_homework_novel"], // Book Report
  ];
  // An alternate trait must never turn a reserved recipe into a shortcut
  // or silently substitute a new result for a rejected downgrade.
  const matched = new Set();
  for (const [left, right, out] of rules) {
    for (const a of traits[left]) for (const b of traits[right]) {
      if (a === b || a === out || b === out || (sources.has(a) && sources.has(b))) continue;
      const key = pairKey(a, b);
      if (matched.has(key)) continue;
      matched.add(key);
      if (!reserved.has(out)) add(a, b, out);
    }
  }
  // Old saves stored only the monitor input. Capture which drops could
  // have won before extending the graph, including routes to older prints.
  const previousDrops = new Set();
  for (const source of sources) {
    for (const { partner } of next.get(source)) previousDrops.add(pairKey(source, partner));
  }
  for (const { art, parents } of BRANCH_PRINTS) {
    paths.set(art, parents);
    add(...parents, art);
  }

  // A creation may take different routes into the same branch. Run these
  // after the existing recipes so no saved discovery ever changes parents.
  // Both sides describe actual objects, never the contents of a loaded PC.
  function connect(out, left, right) {
    const a = left.split(" "), b = right.split(" ");
    for (const id of [out, ...a, ...b]) {
      if (!quality(id) && !sources.has(id)) throw Error("Unknown ingredient " + id);
    }
    for (const x of a) for (const y of b) {
      if (quality(x) || quality(y)) add(x, y, out);
    }
  }

  // The bedroom has enough material for a sports desk. A report can
  // become a broadcast, then an edit, then a venue for films or games.
  const league = "scorecard mix_card_diary mix_card_statue mix_card_laws mix_card_starter mix_card_novel mix_bonsai_card mix_card_dinosaur mix_card_seeds mix_card_languages mix_card_wave mix_card_game";
  const footage = "tape movies mix_homework_tape mix_movies_tape mix_dinosaur_movies mix_card_movies mix_album_tape mix_movies_voice mix_game_tape";
  const gallery = "album painting mix_album_painting mix_album_homework mix_album_dinosaur mix_album_game mix_diary_painting mix_album_mammoth mix_album_bonsai";
  connect("scout", league, "diary homework novel languages mix_homework_statue mix_card_itself mix_homework_languages mix_diary_languages mix_languages_novel");
  connect("replay", league + " scout mix_card_tape mix_card_songs mix_card_voice mix_painting_voice", footage + " voice game mix_voice_wave mix_game_voice");
  connect("replay", "scout", "album painting mix_album_homework mix_album_painting");
  connect("highlights", "replay", gallery + " songs voice mix_movies_songs mix_movies_vase mix_movies_novel mix_movies_statue");
  connect("highlights", "audio mix_album_tape mix_movies_tape mix_movies_voice mix_statue_tape mix_dinosaur_tape mix_card_movies mix_movies_novel mix_album_voice mix_novel_tape", gallery);
  connect("highlights", "replay mix_game_statue mix_movies_statue mix_movies_novel mix_card_movies", "novel tape movies mix_novel_painting mix_game_tape mix_painting_tape");
  const screening = "highlights mix_album_diary mix_diary_movies mix_languages_movies mix_movies_novel mix_game_movies mix_movies_vase mix_movies_starter mix_movies_seagod mix_bonsai_movies mix_movies_painting mix_laws_novel";
  connect("cinema", screening, "statue painting movies mix_card_statue mix_painting_statue mix_starter_statue mix_novel_statue mix_movies_statue mix_statue_vase mix_movies_songs mix_songs_statue");
  connect("cinema", "highlights", "novel voice songs mix_laws_voice mix_starter_voice mix_movies_seeds mix_album_novel");
  const games = "game mix_game_statue mix_game_itself mix_game_seeds mix_game_homework mix_game_tape mix_game_painting mix_game_songs mix_game_movies mix_game_laws mix_game_vase mix_diary_game mix_card_game";
  connect("arcade", "cinema mix_album_movies mix_laws_movies mix_game_movies mix_game_songs mix_game_itself mix_songs_voice mix_novel_tape mix_album_wave mix_seeds_songs", games);
  connect("arcade", "cinema", "itself mix_itself_movies mix_game_voice mix_game_languages mix_game_wave");

  // Pressed flowers, seed banks and little plants grow under glass.
  // Preserve a prehistoric specimen, then give it a mechanical body.
  const sprouts = "mix_bonsai_starter mix_album_bonsai mix_card_seeds mix_bonsai_card mix_diary_seeds mix_homework_seeds mix_seeds_starter mix_seeds_statue mix_painting_seeds mix_seeds_vase mix_novel_seeds mix_game_seeds mix_dinosaur_seeds mix_languages_seeds mix_bonsai_statue mix_bonsai_voice mix_album_seeds mix_bonsai_laws";
  const pottery = "vase mix_starter_vase mix_homework_vase mix_album_vase mix_diary_vase mix_seeds_vase mix_itself_vase mix_statue_vase mix_vase_wave";
  connect("greenhouse", sprouts, pottery + " bonsai starter seeds painting mix_painting_statue mix_album_painting");
  connect("greenhouse", "mix_album_starter mix_diary_starter mix_painting_starter mix_card_starter mix_languages_starter mix_starter_statue mix_starter_tape mix_laws_starter mix_mammoth_starter", "bonsai seeds mix_album_seeds mix_seeds_vase mix_seeds_statue");
  connect("greenhouse", "mix_diary_vase mix_starter_vase mix_painting_statue mix_bonsai_painting mix_novel_vase", "bonsai seeds starter");
  const fossil = "dinosaur mammoth mix_dinosaur_seeds mix_dinosaur_statue mix_dinosaur_vase mix_dinosaur_starter mix_card_dinosaur mix_dinosaur_homework mix_diary_dinosaur mix_dinosaur_tape mix_dinosaur_itself mix_dinosaur_mammoth mix_dinosaur_painting mix_mammoth_vase mix_mammoth_statue mix_mammoth_starter";
  connect("amber", "greenhouse mix_bonsai_seeds mix_bonsai_dinosaur mix_bonsai_painting mix_diary_seeds mix_homework_seeds mix_bonsai_card mix_bonsai_statue mix_seeds_statue", fossil);
  connect("amber", fossil, "bonsai seeds mix_album_seeds mix_novel_seeds mix_seeds_vase");
  connect("hatch", "amber mix_dinosaur_game mix_dinosaur_itself mix_dinosaur_seeds mix_dinosaur_starter mix_dinosaur_mammoth mix_dinosaur_tape mix_homework_mammoth mix_bonsai_mammoth", "game itself voice mix_itself_seeds mix_game_seeds mix_game_tape mix_game_voice mix_itself_voice mix_dinosaur_voice mix_itself_starter mix_homework_itself");
  connect("hatch", "amber", "dinosaur seeds mix_dinosaur_seeds mix_itself_mammoth");

  // Landmarks guide ships. Give the beacon a sound, send a sub down
  // to investigate, then convert its pressure hull for space travel.
  const coast = "mix_statue_wave mix_vase_wave mix_homework_wave mix_card_wave mix_novel_wave mix_novel_seagod mix_homework_seagod mix_languages_seagod mix_laws_seagod mix_diary_wave mix_seagod_starter mix_starter_wave";
  const landmarks = "statue mix_statue_vase mix_painting_statue mix_novel_statue mix_mammoth_statue mix_bonsai_statue mix_diary_statue mix_statue_voice mix_statue_tape mix_languages_statue mix_starter_statue";
  connect("beacon", coast, landmarks + " painting vase mix_painting_seagod");
  connect("beacon", landmarks, "wave seagod");
  const signals = "voice tape songs mix_vase_voice mix_voice_wave mix_songs_wave mix_dinosaur_voice mix_starter_voice mix_languages_seagod mix_itself_voice mix_mammoth_songs mix_bonsai_voice mix_laws_voice mix_statue_voice mix_seagod_voice";
  connect("sonar", "beacon mix_painting_wave mix_seagod_vase " + coast, signals);
  connect("sonar", "beacon mix_voice_wave mix_tape_wave mix_songs_wave mix_languages_wave mix_seagod_voice", "game itself mix_itself_statue mix_homework_itself mix_itself_voice");
  connect("sub", "sonar beacon mix_seagod_wave mix_seagod_tape mix_painting_wave mix_seagod_vase", "wave seagod mammoth mix_seagod_statue mix_mammoth_seagod mix_mammoth_wave mix_game_wave mix_homework_wave mix_statue_wave mix_dinosaur_wave mix_seeds_wave");
  connect("sub", "sonar", "vase statue mix_painting_vase mix_itself_vase mix_bonsai_vase");
  connect("rocket", "sub hatch mix_itself_wave mix_itself_mammoth", "itself mix_game_seeds mix_itself_starter mix_itself_statue mix_itself_seeds mix_homework_itself");
  connect("rocket", "sub", "seagod mix_seagod_statue mix_itself_seagod");
  connect("station", "rocket", "seeds bonsai statue greenhouse hatch mix_mammoth_seeds mix_album_seeds mix_game_seeds mix_bonsai_diary mix_bonsai_seagod mix_seeds_songs mix_bonsai_itself mix_itself_statue");

  // Handwritten recipes and kitchen appliances can lead to an edible
  // kingdom. The bakery can also supply the cinema and the arcade.
  const baking = "starter mix_seeds_starter mix_starter_vase mix_album_starter mix_diary_starter mix_novel_starter mix_mammoth_starter mix_starter_statue mix_card_starter mix_languages_starter mix_laws_starter mix_painting_starter";
  connect("recipebook", baking, "secret mix_album_homework mix_diary_starter mix_novel_starter mix_album_novel mix_homework_painting mix_languages_novel");
  connect("recipebook", "mix_diary_starter mix_novel_starter mix_album_starter", "homework diary album novel painting languages");
  connect("mixer", baking, "scorecard mix_card_tape mix_homework_tape mix_painting_tape mix_starter_tape mix_starter_voice mix_songs_tape mix_itself_starter");
  connect("mixer", "recipebook", "vase tape songs itself mix_itself_starter mix_starter_tape mix_songs_tape mix_painting_tape");
  connect("cake", "recipebook mixer", "album starter voice painting mix_album_painting mix_album_bonsai mix_album_starter mix_card_starter mix_painting_starter mix_diary_starter mix_starter_statue");
  connect("cake", "mix_album_card mix_album_homework mix_album_tape mix_album_voice mix_album_painting mix_album_laws", "starter mix_album_starter mix_diary_starter");
  connect("cottage", "cake", "statue vase novel mix_statue_vase mix_painting_vase mix_album_novel mix_novel_painting greenhouse");
  connect("castle", "cottage", "game seagod mix_card_statue mix_statue_vase mix_novel_statue mix_album_statue mix_game_statue mix_game_seagod");
  connect("popcorn", "highlights replay mix_game_movies mix_movies_novel mix_diary_movies mix_movies_seeds mix_languages_movies", "starter mix_movies_starter mixer cake mix_album_starter mix_seeds_starter");
  connect("popcorn", "recipebook mixer cake mix_movies_starter", "movies mix_movies_seeds mix_movies_tape");
  connect("pinball", "replay hatch mix_card_game mix_game_statue mix_dinosaur_game mix_game_seeds mix_diary_game mix_game_movies", "game mix_game_statue mix_card_game mix_game_voice mix_game_tape mix_itself_seeds mix_game_vase");
  connect("arcade", "popcorn pinball", games + " cinema itself mix_itself_statue");
  connect("arcade", "pinball", "songs voice statue mix_movies_songs mix_game_voice");
  connect("timepiece", "vault mix_album_laws mix_album_statue mix_bonsai_diary mix_diary_mammoth mix_laws_tape", "amber mix_diary_statue mix_diary_mammoth mix_itself_mammoth mix_mammoth_statue mix_bonsai_diary");
  connect("timepiece", "mix_album_movies mix_bonsai_diary mix_album_wave", "mammoth vault");
  connect("mix_laws_novel", "mix_laws_painting mix_laws_songs mix_laws_voice", "novel voice movies mix_movies_novel mix_diary_novel");
  connect("mix_novel_voice", "mix_novel_songs", "voice tape mix_voice_wave");

  // Endgame forks converge. Each side needs two creations. Only the
  // two completed celestial objects can start the Big Bang Machine.
  connect("world", "station", "mix_bonsai_seagod mix_bonsai_diary mix_seeds_songs");
  connect("world", "mix_bonsai_game", "rocket mix_album_wave");
  connect("world", "castle timepiece", "station mix_bonsai_game");
  connect("radio", "timepiece", "mix_itself_songs");
  connect("radio", "mix_itself_songs", "station rocket");
  connect("radio", "station", "mix_songs_voice mix_game_songs mix_novel_tape");

  // Preserve every previously discovered pair. Each workshop creation
  // has one guaranteed recipe, even when it can also be found other ways.
  for (const { art, parents } of COLLECTION_PRINTS) {
    paths.set(art, parents);
    add(...parents, art);
  }

  // Crossovers give even the side branches a path to Clockwork Cosmos.
  connect("organ", "harp", "violin");
  connect("mirrorball", "jukebox", "drums");
  connect("arcade", "stadium", "mirrorball");
  connect("radio", "organ whale", "satdish");
  connect("portal", "carousel", "timepiece");
  connect("liner", "sextant", "bridge divingbell");
  connect("timepiece", "chest", "fossil");
  connect("world", "rover", "chopper");
  connect("liner", "taxi", "backpack");
  connect("world", "liner", "coral");
  connect("terrarium", "cactus", "snail");
  connect("dragon", "hive", "frog");
  connect("orb", "owl", "shell");
  connect("dragon", "crab", "volcano");
  connect("world", "dragon mech", "orb");

  // Each of the four collections has its own recipes. Every
  // step needs at least one print from the immediately preceding tier.
  for (const { art, parents } of RARE_PRINTS) {
    paths.set(art, parents);
    add(...parents, art);
  }

  // Side routes converge at the Heart of Eternity and Cosmic Egg. Both
  // are required for the final fusion, whichever recipes the player used.
  connect("cerberus", "yeti", "blackhole");
  connect("gargoyle", "helm", "torii");
  connect("mimic", "basilisk", "yeti");
  connect("tarot", "harlequin", "orb");
  connect("ark", "keyring", "mirror");
  connect("aquarium", "manta", "dome");
  connect("angel", "flail", "thunderbird");
  connect("astrolabe", "tarot", "sundial");
  connect("fortress", "cerberus", "cathedral");
  connect("djinn", "mimic", "genie");
  connect("skyring", "elevator", "spire");
  connect("comet", "crawler", "volcano");
  connect("vortex", "comet", "portal");
  connect("lotusgem", "ark", "temple");
  connect("lotusgem", "sunlion", "halo");
  connect("lotusgem", "angel", "atlasidol");
  connect("cosmicegg", "leviathan", "starwhale");
  connect("cosmicegg", "astrolabe", "infinitecity");
  connect("ouroboros", "vortex", "hydra");
  connect("infinitecity", "tesseract", "skyring");
  connect("sunlion", "dyson", "griffin");
  connect("starwhale", "djinn", "whale");
  connect("temple", "fortress", "cathedral");

  // A raw pair reserved for a milestone now makes a different common
  // keepsake. Keep TRAINING_PRINTS unchanged for pre-monitor saves.
  for (const { art, quality: level, parents } of MIDDLE_PRINTS) {
    if (level === 1) direct.set(art, parents);
    else paths.set(art, parents);
    add(...parents, art);
  }

  // Side paths from the school, the kitchen and the arcade to rare prints.
  connect("yeti", "furhat", "terrarium");
  connect("audio", "wiretap", "diary");
  connect("console", "gamepad", "disk");
  connect("sailboat", "driftwood", "compass");
  connect("anchor", "trident", "sailboat");
  connect("sprout", "sprinkler", "seeds");
  connect("turntable", "dancepad", "headphones");
  connect("trophy", "gavel", "card");
  connect("mix_novel_voice", "subtitles", "projector");
  connect("drums", "maraca", "songs");
  connect("speaker", "synth", "boombox");
  connect("cottage", "sewing", "cabin");
  connect("printer3d", "sewing", "terminal");
  connect("jewelbox", "piano", "chest");
  connect("vinylpress", "turntable", "terminal");
  connect("timepiece", "jewelbox", "hourglass");
  connect("mech", "printer3d", "robot");
  connect("arcade", "vinylpress", "pinball");
  connect("bento", "taco", "sushi");
  connect("cake", "pancakes", "pie");
  connect("foodtruck", "ramen", "bus");
  connect("circus", "popper", "tent");
  connect("foodtruck", "bento", "locomotive");
  connect("candyshop", "sundae", "cake");
  connect("gokart", "skates", "skateboard");
  connect("timepiece", "snowglobe", "hourglass");
  connect("robot", "drone", "terminal");
  connect("clawgame", "pooltable", "darts");
  connect("circus", "hoops", "goal");
  connect("liner", "foodtruck", "anchor");
  connect("castle", "candyshop", "cottage");
  connect("cauldron", "soda", "potion");
  connect("ferris", "coaster", "ticket");
  connect("arcade", "bumper", "pinball");
  connect("colosseum", "circus", "stadium");
  connect("bowling", "hedgehog", "paddle");
  connect("safari", "skunk", "bus");
  connect("safari", "raccoon", "bus");
  connect("safari", "koala", "bus");
  connect("griffin", "peacock", "orb");
  connect("axolotl", "capybara", "terrarium");
  connect("safari", "toucan", "elephant");
  connect("safari", "orca", "bus");
  connect("rover", "safari", "robot");
  connect("jackalope", "safari", "bunny");
  connect("shuttle", "drone", "station");
  connect("unicorn", "circus", "jackalope");
  connect("kraken", "orca", "liner");
  connect("manta", "liner", "whale");
  connect("pegasus", "unicorn", "peacock");
  connect("basilisk", "dragon", "gecko");
  connect("kitsune", "fox", "jackalope");
  connect("sphinx", "elephant", "pyramid");
  connect("bowling", "watergun", "paddle");

  // Each row lists the art on the monitor and one result per incoming source,
  // in the order above that table. A dash leaves an existing recipe alone or
  // keeps that branch for later. Never search inside a monitor's ingredients.
  function followUps(sources, rows) {
    const inputs = sources.split(" ");
    for (const [monitors, results] of rows) {
      const outputs = results.split(" ");
      if (outputs.length !== inputs.length) throw Error("Incomplete training row " + monitors);
      outputs.forEach((art, i) => {
        if (art !== "-") connect(art, monitors, inputs[i]);
      });
    }
  }

  // From Demo Tape through the Novel.
  followUps("tape album starter painting novel", [
    ["cassettecam", "clapper - - - -"],
    ["bustframe", "- - - mask -"],
    ["passport", "- suitcase - - -"],
    ["filmstrip", "- - - camera -"],
    ["mix_card_painting", "- - - - kitten"],
    ["envelope", "- - pie lamp mix_diary_novel"],
    ["rubberduck", "- - - - puffin"],
    ["scout", "- - pancakes - taco"],
    ["pencilcase", "- - punchbag - microscope"],
    ["pinwheel", "- - icecream flamingo snowglobe"],
    ["popstick", "- - - milkshake icecream"],
    ["recipebook", "- - - - pancakes"],
    ["kite", "- - - - maproll"],
    ["yoho", "- - - - punchbag"],
    ["cubepuzzle", "- - - - jackbox"],
    ["paddle", "- - - - goal"],
    ["camera", "- - - - projector"],
    ["donut", "- - - - tea"],
    ["toastie", "- - - - burger"],
    ["lamp", "theater - - theater sewing"],
    ["backclock", "sewing jewelbox cake drone theater"],
    ["headphones", "- theater - jukebox theater"],
    ["icecream", "- - - sundae bento"],
    ["skates", "- - - gumball peacock"],
    ["punchbag", "- - - elephant bowling"],
    ["pie", "- - - bento cake"],
    ["pancakes", "- - - popper espresso"],
    ["mixer", "- - - - cake"],
    ["darts", "- - - - pooltable"],
    ["microscope", "- - - - toucan"],
    ["hedgehog", "- - - - koala"],
    ["skateboard", "- - - - gokart"],
    ["goal", "- - - - hoops"],
    ["jackbox", "- - - - bowling"],
    ["mix_album_voice", "- - - - mix_diary_movies"],
    ["burger", "- - - - ramen"],
    ["mix_album_laws", "- - - - mix_laws_novel"],
    ["milkshake", "- - - - capybara"],
    ["flamingo", "- - - - peacock"],
    ["mix_novel_voice", "- - popcorn vinylpress vinylpress"],
    ["theater", "- - candyshop circus circus"],
    ["sewing", "- jewelbox cottage jewelbox cottage"],
    ["sundae", "- - - candyshop candyshop"],
    ["turntable", "- - - mix_seeds_songs -"],
    ["bowling", "- - - coaster bumper"],
    ["mix_album_diary", "- - - - jewelbox"],
    ["gokart", "- - - - coaster"],
    ["popper bento", "- - - - foodtruck"],
    ["jukebox", "- - - - vinylpress"],
    ["elephant peacock", "- - - - safari"],
    ["drone", "- - - - robot"],
    ["gumball", "- - - - candyshop"],
    ["vinylpress", "- - arcade arcade arcade"],
    ["printer3d", "- - castle mech qubit"],
    ["popcorn", "- - - ferris colosseum"],
    ["jewelbox", "- - liner timepiece grimoire"],
    ["candyshop", "- - - castle castle"],
    ["cinema", "- - - - pagoda"],
    ["cottage", "- - - pagoda lighthouse"],
    ["circus coaster", "- - - - ferris"],
    ["arcade", "- - - prism hat"],
    ["castle", "- - - torii clocktower"],
    ["timepiece", "- - - - hat"],
    ["mech", "- - - - wand"],
    ["ferris", "- - - - sword"],
    ["liner", "- - - manta kraken"],
    ["pagoda", "- - - - kitsune"],
    ["prism", "- - - - scroll"],
    ["torii", "- - - - gargoyle"],
    ["manta", "- - - - pegasus"],
  ]);

  // The Vase and Voice introduce the first long chains.
  followUps("vase voice", [
    ["press", "greenhouse -"],
    ["recorder mix_homework_painting mix_starter_vase", "- microphone"],
    ["mix_card_painting mix_album_painting", "- mask"],
    ["scorecard", "trophy -"],
    ["mix_card_diary", "bunny -"],
    ["secret", "envelope -"],
    ["mix_card_tape", "drums -"],
    ["mix_homework_tape", "boombox -"],
    ["mix_album_card", "pencilcase microphone"],
    ["mix_album_homework", "pencilcase parakeet"],
    ["mix_album_tape", "gramophone gramophone"],
    ["mix_card_starter", "waffle -"],
    ["mix_starter_tape", "pretzel boombox"],
    ["mix_painting_tape", "pinwheel guitar"],
    ["mix_painting_starter", "cupcake parakeet"],
    ["mix_card_novel", "kite -"],
    ["mix_album_novel", "kitten -"],
    ["mix_novel_starter", "donut -"],
    ["mix_novel_painting", "gecko -"],
    ["mix_homework_vase", "- parakeet"],
    ["mix_novel_vase", "- gramophone"],
    ["mix_homework_starter", "- chick"],
    ["mix_tape_vase", "- boombox"],
    ["mix_album_starter mix_card_vase", "- drums"],
    ["mix_diary_painting mix_diary_vase", "- audio"],
    ["mix_album_vase", "- trophy"],
    ["envelope", "maproll harp"],
    ["rubberduck", "watergun jelly"],
    ["scout", "punchbag -"],
    ["pencilcase", "darts violin"],
    ["pinwheel cubepuzzle boombox", "- speaker"],
    ["popstick", "icecream harp"],
    ["kite", "- owl"],
    ["yoho", "- violin"],
    ["paddle", "watergun punchbag"],
    ["camera", "microscope projector"],
    ["donut", "- pancakes"],
    ["toastie chick", "- puffin"],
    ["audio", "speaker -"],
    ["hamster", "hedgehog hedgehog"],
    ["pup", "skunk fox"],
    ["pizza", "taco violin"],
    ["vault", "snowglobe headphones"],
    ["mix_homework_novel", "lamp -"],
    ["bunny", "panda skunk"],
    ["parakeet", "puffin flamingo"],
    ["waffle", "pancakes pie"],
    ["kitten", "raccoon panda"],
    ["gecko", "turtle turtle"],
    ["pretzel", "sushi dumpling"],
    ["gramophone", "- headphones"],
    ["trophy", "- stadium"],
    ["drums", "- piano"],
    ["greenhouse", "- bee"],
    ["cupcake", "- milkshake"],
    ["goldfish", "- seal"],
    ["lamp", "shell theater"],
    ["backclock", "espresso jukebox"],
    ["headphones", "turntable jukebox"],
    ["icecream", "sundae sundae"],
    ["skates darts", "bowling bowling"],
    ["punchbag goal speaker", "- jukebox"],
    ["pie", "gumball cake"],
    ["pancakes burger", "bento popper"],
    ["mixer", "cake -"],
    ["microscope", "potion potion"],
    ["hedgehog", "shell koala"],
    ["skateboard", "gokart gokart"],
    ["jackbox", "popper theater"],
    ["mix_album_voice", "jukebox mix_movies_songs"],
    ["mix_album_laws", "chest mix_laws_novel"],
    ["milkshake", "ramen sundae"],
    ["flamingo", "peacock peacock"],
    ["replay", "jukebox -"],
    ["taco", "ramen ramen"],
    ["mix_diary_novel", "potion -"],
    ["snowglobe", "chest shell"],
    ["raccoon", "capybara capybara"],
    ["maproll", "sextant sextant"],
    ["puffin", "toucan toucan"],
    ["fox", "koala elephant"],
    ["projector", "theater theater"],
    ["tea", "espresso -"],
    ["skunk", "capybara crab"],
    ["dumpling", "- popper"],
    ["marbles", "- bowling"],
    ["panda", "- capybara"],
    ["scope", "- sextant"],
    ["mix_painting_vase", "- coral"],
    ["watergun seal turtle", "- whale"],
    ["sushi", "- bento"],
    ["mix_novel_voice", "organ organ"],
    ["theater", "windmill cinema"],
    ["sewing", "cottage jewelbox"],
    ["sundae espresso", "soda soda"],
    ["turntable", "- mirrorball"],
    ["bowling", "bumper pinball"],
    ["mix_album_diary", "jewelbox cinema"],
    ["gokart", "taxi coaster"],
    ["popper", "clawgame circus"],
    ["jukebox", "mirrorball mirrorball"],
    ["elephant", "safari circus"],
    ["bento", "foodtruck foodtruck"],
    ["peacock", "terrarium safari"],
    ["drone", "chopper robot"],
    ["gumball", "candyshop candyshop"],
    ["highlights", "cinema -"],
    ["pooltable", "pinball clawgame"],
    ["capybara", "terrarium terrarium"],
    ["toucan", "safari safari"],
    ["koala", "terrarium cottage"],
    ["hoops", "ticket ticket"],
    ["chest", "jewelbox vinylpress"],
    ["mix_diary_movies", "cinema mix_album_movies"],
    ["ramen", "foodtruck soda"],
    ["mix_laws_novel", "jewelbox mix_laws_movies"],
    ["shell", "- organ"],
    ["cake", "- ticket"],
    ["potion", "- orb"],
    ["sextant", "- chopper"],
    ["clawgame", "arcade arcade"],
    ["vinylpress", "timepiece arcade"],
    ["printer3d", "cauldron mech"],
    ["popcorn", "castle colosseum"],
    ["jewelbox", "crown timepiece"],
    ["candyshop", "castle castle"],
    ["cinema", "colosseum colosseum"],
    ["cottage", "pagoda pagoda"],
    ["circus", "ferris ferris"],
    ["coaster", "liner liner"],
    ["mix_novel_tape", "grimoire grimoire"],
    ["robot", "mech mech"],
    ["soda", "cauldron cauldron"],
    ["foodtruck", "liner rover"],
    ["safari", "axolotl jackalope"],
    ["bumper", "rover arcade"],
    ["mix_album_movies", "observatory arcade"],
    ["organ mix_seeds_songs", "- colosseum"],
    ["windmill", "- lighthouse"],
    ["chopper", "- mech"],
    ["mirrorball", "- timepiece"],
    ["terrarium", "- griffin"],
    ["taxi", "- liner"],
    ["ticket", "- ferris"],
    ["arcade qubit", "plasmaball plasmaball"],
    ["castle colosseum", "ziggurat opera"],
    ["timepiece", "clocktower clocktower"],
    ["mech", "helm gauntlet"],
    ["ferris", "clocktower torii"],
    ["liner", "kraken kraken"],
    ["pagoda lighthouse", "torii torii"],
    ["grimoire", "hat wand"],
    ["jackalope", "kitsune kitsune"],
    ["rover", "crawler crawler"],
    ["observatory", "- plasmaball"],
    ["crown", "- helm"],
    ["cauldron", "- hat"],
    ["axolotl", "- manta"],
    ["prism", "dome dome"],
    ["torii", "gargoyle gargoyle"],
    ["manta", "dome pegasus"],
    ["kraken kitsune", "mimic mimic"],
    ["hat", "genie genie"],
    ["clocktower", "spire spire"],
    ["wand", "scroll scroll"],
    ["sword", "forge forge"],
    ["unicorn", "pegasus pegasus"],
    ["crawler", "elevator elevator"],
    ["helm", "- gargoyle"],
    ["plasmaball", "- binary"],
    ["ziggurat world", "- statuelib"],
    ["opera", "- cathedral"],
    ["pegasus", "moonstag moonstag"],
    ["scroll", "tarot tarot"],
    ["gargoyle", "scarab djinn"],
    ["genie cathedral", "- djinn"],
    ["spire elevator", "- skyring"],
    ["dome", "- aquarium"],
    ["mimic statuelib", "- scarab"],
    ["forge", "- flail"],
    ["binary", "- rune"],
    ["moonstag aquarium scarab", "- starwhale"],
    ["tarot djinn", "- ouroboros"],
    ["skyring", "- infinitecity"],
  ]);

  // From the Statue through Movies. The last two tiers still require two creations.
  followUps("statue bonsai dinosaur game laws movies", [
    ["press mix_bonsai_homework mix_bonsai_novel", "- - mushroom gecko envelope kitten"],
    ["recorder mix_homework_voice mix_vase_voice", "gramophone guitar drums boombox microphone clapper"],
    ["bustframe mix_homework_statue mix_diary_statue mix_novel_statue", "- sprout gecko trophy mask clapper"],
    ["passport mix_homework_laws wiretap mix_laws_vase", "- - - - - mask"],
    ["mix_card_painting mix_album_card", "trophy paddle gecko cubepuzzle scout paddle"],
    ["scorecard", "- bunny hamster - envelope -"],
    ["mix_card_diary mix_card_novel mix_card_voice", "trophy paddle gecko - scout -"],
    ["secret", "pencilcase bunny hamster kite - mask"],
    ["mix_card_tape", "trophy - gecko - scout -"],
    ["mix_homework_tape mix_tape_voice", "gramophone - drums boombox microphone -"],
    ["mix_album_homework mix_album_tape mix_homework_painting mix_album_painting mix_diary_painting", "mask sprout gecko camera envelope camera"],
    ["mix_card_starter", "waffle - chick - recipebook -"],
    ["mix_starter_tape mix_painting_starter mix_starter_vase mix_album_starter", "waffle - chick donut recipebook cupcake"],
    ["mix_painting_tape mix_album_vase", "mask - gecko camera envelope camera"],
    ["mix_album_novel mix_novel_painting", "mask sprout gecko camera envelope -"],
    ["mix_novel_starter", "waffle sprout chick donut recipebook -"],
    ["mix_homework_vase mix_novel_vase mix_diary_vase", "trophy - gecko yoho pencilcase mask"],
    ["mix_homework_starter mix_starter_voice", "waffle sprout chick donut recipebook cupcake"],
    ["mix_tape_vase", "gramophone - drums boombox microphone clapper"],
    ["mix_card_vase", "trophy - gecko cubepuzzle scout paddle"],
    ["mix_diary_starter", "waffle - chick donut - cupcake"],
    ["mix_painting_voice", "mask sprout gecko - envelope -"],
    ["mix_card_statue", "- paddle gecko - scout -"],
    ["mix_statue_tape mix_statue_voice", "- guitar drums boombox microphone clapper"],
    ["mix_statue_vase", "- goldfish gecko yoho pencilcase mask"],
    ["mix_starter_statue mix_bonsai_starter", "- - chick donut recipebook cupcake"],
    ["mix_painting_statue mix_album_bonsai", "- - gecko camera envelope camera"],
    ["mix_bonsai_voice", "- - drums boombox microphone clapper"],
    ["mix_bonsai_painting", "- - - camera envelope camera"],
    ["mix_bonsai_statue", "- - - gecko envelope kitten"],
    ["mix_diary_dinosaur mix_dinosaur_novel", "- - - cubepuzzle envelope -"],
    ["mix_dinosaur_vase", "- - - yoho pencilcase mask"],
    ["mix_dinosaur_voice", "- - - boombox microphone clapper"],
    ["mix_bonsai_card mix_card_dinosaur mix_card_game mix_game_homework mix_album_game mix_game_painting mix_game_novel mix_game_vase mix_game_statue", "- - - - scout -"],
    ["mix_dinosaur_homework mix_dinosaur_statue", "- - - - envelope clapper"],
    ["mix_dinosaur_tape", "- - - - microphone clapper"],
    ["mix_album_dinosaur mix_dinosaur_painting", "- - - - envelope camera"],
    ["mix_dinosaur_starter", "- - - - recipebook cupcake"],
    ["mix_bonsai_dinosaur", "- - - - envelope kitten"],
    ["mix_diary_game mix_game_tape mix_game_voice", "- - - - scout paddle"],
    ["mix_game_starter", "- - - - recipebook -"],
    ["gamepad", "- - - - envelope mask"],
    ["mix_laws_starter", "- - - - - cupcake"],
    ["mix_laws_statue mix_dinosaur_laws", "- - - - - clapper"],
    ["mix_bonsai_laws", "- - - - - kitten"],
    ["envelope pencilcase mask", "backclock maproll microscope jackbox mix_diary_novel projector"],
    ["rubberduck pinwheel kite yoho cubepuzzle paddle trophy", "stadium marbles rockettoy skateboard goal stadium"],
    ["scout", "backclock maproll microscope - mix_diary_novel -"],
    ["popstick donut toastie pizza waffle pretzel cupcake", "tea pie taco burger tea milkshake"],
    ["recipebook", "tea pie taco burger tea -"],
    ["camera", "chipboard lamp battery console backclock projector"],
    ["audio", "piano - speaker headphones violin -"],
    ["hamster pup parakeet kitten gecko chick", "owl panda hedgehog fox owl skunk"],
    ["vault mix_diary_voice", "backclock maproll microscope jackbox - projector"],
    ["mix_homework_novel", "backclock maproll microscope jackbox mix_diary_novel -"],
    ["bunny", "owl - hedgehog fox owl skunk"],
    ["boombox gramophone drums microphone", "piano harp speaker headphones violin projector"],
    ["greenhouse", "cactus sunflower - bee microscope lotus"],
    ["goldfish", "seal otter turtle watergun maproll puffin"],
    ["guitar", "piano - speaker headphones violin projector"],
    ["mushroom sprout", "- - amber bee microscope lotus"],
    ["mix_dinosaur_game", "- - - - mix_diary_novel -"],
    ["bike", "- - - - goal stadium"],
    ["suitcase", "- - - - - projector"],
    ["lamp backclock microscope projector scope", "drone sewing terminal terminal chest theater"],
    ["headphones speaker violin harp piano", "jukebox accordion turntable jukebox sewing theater"],
    ["icecream pie pancakes burger taco tea dumpling sushi", "espresso bento ramen gumball cake popper"],
    ["skates punchbag darts goal jackbox marbles watergun", "hoops bowling gokart pooltable hoops bowling"],
    ["mixer", "espresso bento ramen gumball cake -"],
    ["hedgehog raccoon skunk owl bee", "elephant koala giraffe capybara elephant butterfly"],
    ["skateboard", "hoops bowling gokart - hoops bowling"],
    ["mix_album_voice", "chest sewing fossil drone theater -"],
    ["mix_album_laws", "chest - fossil drone theater theater"],
    ["milkshake", "espresso bento ramen - cake popper"],
    ["flamingo", "peacock toucan peacock peacock peacock toucan"],
    ["replay", "drone sewing terminal - chest -"],
    ["mix_diary_novel snowglobe maproll mix_painting_vase rockettoy stadium", "chest sewing fossil drone theater theater"],
    ["puffin turtle otter jelly", "shell coral whale crab shell orca"],
    ["fox", "- koala giraffe capybara elephant butterfly"],
    ["panda", "elephant - giraffe capybara elephant butterfly"],
    ["seal", "- coral whale crab shell orca"],
    ["mix_bonsai_vase", "- - fossil drone theater theater"],
    ["amber", "- - - - theater theater"],
    ["mix_diary_laws tent backpack", "- - - - - theater"],
    ["chipboard", "- sewing terminal terminal chest theater"],
    ["cactus", "- butterfly fossil potion coral butterfly"],
    ["sunflower", "- - fossil potion coral butterfly"],
    ["battery", "- - - drone theater theater"],
    ["console", "- - - - chest theater"],
    ["mix_novel_voice theater sextant mix_movies_songs", "jewelbox cottage circus pinball mainframe cinema"],
    ["sewing drone potion", "printer3d windmill robot robot mainframe chopper"],
    ["sundae popper bento gumball espresso ramen", "candyshop foodtruck popcorn soda candyshop popcorn"],
    ["turntable jukebox", "organ vinylpress vinylpress mix_game_songs vinylpress organ"],
    ["bowling gokart pooltable hoops", "bumper coaster bumper pinball ticket coaster"],
    ["mix_album_diary highlights mix_diary_movies mix_laws_novel", "- cottage circus pinball mainframe -"],
    ["elephant peacock capybara toucan koala butterfly", "safari terrarium safari circus safari circus"],
    ["chest", "jewelbox terrarium orb clawgame jewelbox cinema"],
    ["shell crab coral whale orca", "orb terrarium safari clawgame chopper circus"],
    ["cake", "- foodtruck popcorn soda candyshop -"],
    ["giraffe", "- terrarium safari circus safari circus"],
    ["mix_bonsai_tape mix_album_statue honey", "- - circus pinball mainframe cinema"],
    ["hatch", "- - - - mainframe cinema"],
    ["accordion", "- - vinylpress mix_game_songs vinylpress organ"],
    ["terminal", "- - - robot mainframe chopper"],
    ["fossil", "- - - clawgame jewelbox cinema"],
    ["clawgame circus coaster bumper ticket", "colosseum ferris colosseum arcade ferris arcade"],
    ["vinylpress organ mirrorball", "colosseum lighthouse grimoire arcade colosseum ferris"],
    ["printer3d robot", "mech qubit rover mech qubit observatory"],
    ["popcorn", "castle pagoda cauldron - castle castle"],
    ["jewelbox windmill chopper taxi orb", "crown pagoda grimoire arcade timepiece colosseum"],
    ["candyshop soda foodtruck", "castle pagoda cauldron ferris castle castle"],
    ["cinema", "colosseum ferris colosseum - ferris arcade"],
    ["cottage", "- pagoda cauldron - castle castle"],
    ["mix_novel_tape mix_album_movies mix_seeds_songs mix_songs_voice mix_laws_movies", "crown pagoda grimoire - timepiece colosseum"],
    ["safari terrarium", "griffin jackalope axolotl griffin jackalope griffin"],
    ["pinball", "- ferris colosseum - ferris arcade"],
    ["hourglass", "- pagoda grimoire arcade timepiece colosseum"],
    ["mix_bonsai_diary", "- - grimoire arcade timepiece colosseum"],
    ["mix_game_songs", "- - - - timepiece colosseum"],
    ["mainframe", "- - - - - observatory"],
    ["arcade mech qubit rover", "gauntlet crawler crawler gauntlet helm opera"],
    ["castle pagoda colosseum crown", "helm torii ziggurat buckler helm opera"],
    ["timepiece ferris lighthouse", "clocktower torii clocktower prism helm opera"],
    ["liner grimoire observatory cauldron chalice saucer", "helm torii kraken wand helm opera"],
    ["jackalope axolotl griffin", "kitsune unicorn mantis kitsune helm opera"],
    ["pyramid", "- torii kraken wand helm opera"],
    ["prism hat wand sword crawler helm plasmaball world opera gauntlet buckler", "throne scroll mimic forge scroll cathedral"],
    ["torii clocktower ziggurat", "dome spire gargoyle spire scroll cathedral"],
    ["manta kraken kitsune unicorn mantis", "gargoyle pegasus mimic pegasus scroll cathedral"],
    ["sphinx", "- scroll mimic forge scroll cathedral"],
    ["carousel", "- - mimic forge scroll cathedral"],
    ["pegasus gargoyle mimic", "scarab moonstag scarab djinn rune tarot"],
    ["scroll genie spire elevator dome cathedral forge binary statuelib phoenix starfighter throne", "scepter rune aquarium tarot rune tarot"],
    ["harlequin portal", "- - aquarium tarot rune tarot"],
    ["keyring", "- - - tarot rune tarot"],
    ["moonstag aquarium", "sunlion starwhale ouroboros starwhale sunlion starwhale"],
    ["tarot rune", "ark ouroboros ouroboros infinitecity ark infinitecity"],
    ["scarab djinn", "sunlion ouroboros sunlion infinitecity ark sunlion"],
    ["skyring flail scepter", "atlasidol infinitecity sunlion infinitecity ark atlasidol"],
    ["mirror", "- - sunlion infinitecity ark atlasidol"],
  ]);

  return {
    get, quality, maxQuality: rarities.length - 1, size: tables.size, profile: art => profiles.get(art),
    previousDrop: (a, b) => previousDrops.has(pairKey(a, b)),
    base: art => direct.get(art),
    parents: art => paths.get(art) || direct.get(art),
    branches: art => next.get(art) || [],
  };
})();
