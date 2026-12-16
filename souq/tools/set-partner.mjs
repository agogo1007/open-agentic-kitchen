// Points this shop at the kitchen's agent network, everywhere it is written down.
//
// The partner URL lives in three places, because the build reads two of them before the
// page runs: js/data.js (the link the assistant gives the visitor), souq_market.hocon
// (the partner tool and the consent card's label) and agent-manifest.json (the origin the
// runtime is allowed to contact). partner.json is the one place to change.
//
// Usage, from the souq folder:
//   node tools/set-partner.mjs            write the three places, then rebuild
//   node tools/set-partner.mjs --check    report whether they match partner.json
import { readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const check = process.argv.includes("--check");

/**
 * Read one file next to this site.
 *
 * :param name: The file's name.
 * :return: A promise of its text.
 */
async function read(name) {
  return readFile(new URL(name, root), "utf8");
}

const partner = JSON.parse(await read("partner.json"));
const origin = new URL(partner.networkUrl).origin;
const problems = [];

/**
 * The tool name the runtime gives a partner network: its URL's path segments, joined by
 * underscores. The build prints it, and the agent's instructions have to name it.
 *
 * @param networkUrl The partner network's URL.
 * @returns The tool name.
 */
function toolName(networkUrl) {
  return new URL(networkUrl).pathname
    .split("/")
    .filter(Boolean)
    .map((segment) => segment.replace(/[^A-Za-z0-9]+/g, "_"))
    .join("_");
}

// js/data.js: the line the page reads for the kitchen's label, page and network.
const dataPath = new URL("js/data.js", root);
const dataBefore = await read("js/data.js");
const partnerLine = `export const PARTNER = ${JSON.stringify(partner)};`;
const dataAfter = dataBefore.replace(/^export const PARTNER = .*;$/m, partnerLine);
if (!/^export const PARTNER = .*;$/m.test(dataBefore)) {
  problems.push("js/data.js has no single-line PARTNER constant to write.");
} else if (dataAfter !== dataBefore) {
  if (!check) {
    await writeFile(dataPath, dataAfter);
  }
  problems.push(`js/data.js still names another partner URL.`);
}

// souq_market.hocon: the partner tool in the agent's tools, and the consent card's label.
const hoconPath = new URL("souq_market.hocon", root);
const hoconBefore = await read("souq_market.hocon");
const hoconAfter = hoconBefore
  .replace(/"https?:\/\/[^"]*\/beitsalama"/g, `"${partner.networkUrl}"`)
  .replace(/("partner_tool":\s*")[^"]*(")/, `$1${toolName(partner.networkUrl)}$2`);
if (!hoconAfter.includes(`"${partner.networkUrl}"`)) {
  problems.push("souq_market.hocon does not name the partner network URL after writing it.");
} else if (hoconAfter !== hoconBefore) {
  if (!check) {
    await writeFile(hoconPath, hoconAfter);
  }
  problems.push("souq_market.hocon still names another partner URL.");
}

// agent-manifest.json: the one origin the runtime may contact.
const manifestPath = new URL("agent-manifest.json", root);
const manifestBefore = await read("agent-manifest.json");
const manifest = JSON.parse(manifestBefore);
const peers = manifest.allowed_peers || [];
if (peers.length !== 1 || peers[0] !== origin) {
  manifest.allowed_peers = [origin];
  if (!check) {
    await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  }
  problems.push(`agent-manifest.json allowed_peers should be exactly ["${origin}"].`);
}

if (check) {
  if (problems.length) {
    console.error(`Not in step with partner.json:\n- ${problems.join("\n- ")}`);
    process.exit(1);
  }
  console.log(`In step with partner.json: ${partner.networkUrl}`);
} else {
  if (problems.length) {
    console.log(`Wrote ${problems.length} file(s) from partner.json:`);
    for (const line of problems) {
      console.log(`- ${line.replace(" still names another partner URL.", "").replace("should be exactly", "set to")}`);
    }
  } else {
    console.log("Every file already names this partner.");
  }
  // The network file is built from the .hocon, so rebuild it.
  console.log("Now rebuild the network file, if the .hocon changed:\n  node <agentic-web>/skills/agentify-website/scripts/build_network.mjs souq_market.hocon --manifest agent-manifest.json");
}
