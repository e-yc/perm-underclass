// Use the game's exact tile order and mesh names in the headless Blender build.
import { readFileSync, writeFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
const data = readFileSync(new URL("../../js/data.js", import.meta.url), "utf8");
const groups = runInNewContext(data + "\n({branches: BRANCH_PRINTS, collection: COLLECTION_PRINTS, rare: RARE_PRINTS, middle: MIDDLE_PRINTS, base: [...DISCOVERIES.values()]})");
const regular = process.argv.includes("--regular");
const all = process.argv.includes("--all");
const group = Object.keys(groups).find(key => process.argv.includes("--" + key));
const rows = all ? Object.values(groups).flat() : groups[group || "base"];
const selected = rows.filter(d => {
  if (d.tile === null) return false;
  if (all || group) return true;
  return regular ? d.pack?.startsWith("prints") : !d.pack;
});
if (!selected.length) throw new Error("Empty print catalog");
writeFileSync(process.argv[2], JSON.stringify(selected, null, 2));
