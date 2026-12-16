# Two agentic websites that talk to each other: a kitchen and the shop that sells its desserts

An entry for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/)
(Cognizant, with MIT Media Lab's NANDA, Mozilla Otari and AWS). Deadline: 11 January 2027,
16:00 UTC.

Two small businesses in Mansoura, Egypt, publish their own agent networks on their own
static websites. A customer asks the shop what a dessert contains. The shop does not hold
the kitchen's allergen list and does not copy it: it asks the kitchen's agent, in the
customer's own browser, on the customer's own model key, after the customer agrees on a
card. The answer comes from the kitchen's records.

| Folder | Site | What it does |
| --- | --- | --- |
| `salama/` | **Beit Salama**, a home kitchen and small bakery | Publishes its four products with their declared allergens, its HACCP-lite safety plans, its temperature log and its shop orders. Its agent answers customers and inspectors, builds a plan from the kitchen's own step catalogue, records a temperature reading as a deviation with the corrective action, and records a shop order after the visitor confirms. Other agent websites may call it for a declaration. |
| `souq/` | **Souq El Beit**, a dessert shop | Sells desserts from three kitchens. For the two from Beit Salama it holds no allergen list at all: its agent asks the kitchen's network and answers from the reply. The shop's own two suppliers are described on its label, because they publish no agent network. |
| `community/` | Shared tools | The hazard and control dataset the kitchen's plans are built from, published as plain JSON, and a dependency-free MCP server that serves it, so another kitchen can build its own network on the same data. |

**Live:** the kitchen at <https://agogo1007.github.io/open-agentic-kitchen/salama/>, the shop at <https://agogo1007.github.io/open-agentic-kitchen/souq/>, both served from
<https://github.com/agogo1007/open-agentic-kitchen> on GitHub Pages.

On two host names, which is how the repository is meant to be run locally, the runtime shows
a consent card before the shop contacts the kitchen. Deployed as above, both sites share the
origin `agogo1007.github.io`, so the runtime treats the partner as first-party and skips the
card. The call itself is the same either way: the kitchen's network runs in the visitor's
browser, on the visitor's key, with only the two reads its bridge shares.

Neither site has a server. Both are HTML, CSS, JavaScript and JSON, and the agent networks
run in the visitor's browser, as the [minimum viable specification](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md)
asks (MVP Profile 0.3).

## What is in each site

Both sites follow the shape the challenge's starter skill describes:

```text
salama/
  index.html                  the page, with the assistant section
  styles.css                  the site's own styles
  assistant.css               the runtime's chat styles, mounted under #agent-app
  js/data.js                  the kitchen's records: products, process steps, stations
  js/safety.js                the kitchen's rules, with no DOM: declarations, checks, plans
  js/app.js                   the page object (App.page), shared by the buttons and the agents
  site-actions.js             the page's operations as agent tools (website_<name>)
  site.js                     boots the runtime, adds the confirmation dialog
  beitsalama.hocon            the network, in HOCON: agents, instructions, sample queries
  beitsalama.network.json     built from the .hocon; do not edit by hand
  agent-manifest.json         the manifest the runtime reads: network, router, actions
  agent-mcp.json              discovery file, written by the build
  .well-known/                discovery files, written by the build
  bridge/                     what other agent websites load to call this network
  links.json                  the peer map the runtime reads (empty: this site calls nobody)
  runtime/                    the challenge's browser runtime, unchanged
  safety-data/hazards.json    the published dataset (community tool)
  tests/                      Node tests over the real page, actions and network
```

`souq/` has the same shape, with `partner.json` and `tools/set-partner.mjs` added: the one
place the kitchen's URL is written, and the script that writes it into the three files the
build and the browser read.

## Run it

Node 22 or newer. Nothing to install.

```shell
# from this folder, with the starter kit checked out next to it
node <agentic-web>/skills/agentify-website/scripts/serve_site.mjs salama --port 8090 --open-as 127.0.0.1
node <agentic-web>/skills/agentify-website/scripts/serve_site.mjs souq   --port 8091 --open-as localhost
```

Two host names, not two ports on one name: the runtime keeps a visitor's saved key in a
cookie that any page on the same host can read, and a partner on the same origin gets no
consent card. The shop is told the kitchen is at `http://127.0.0.1:8090/beitsalama`, which
is what `souq/partner.json` says.

Then, in each site's **⚙ AI model settings**, add your own model key (Otari, OpenRouter or
any OpenAI-compatible router) and try the sample queries. Afterwards select **Delete
setup** and close the tab.

Tests:

```shell
cd salama && node --test "tests/*.test.mjs"     # 24 tests
cd souq   && node --test "tests/*.test.mjs"     # 10 tests
```

The tests run the real page, the real action registry and the real network file with a
scripted model. They check the things a demo can hide: that a reading outside its limit is
recorded as a deviation rather than refused, that every refusal the site gives the agent is
the same message the page's own form shows, that a decline changes nothing, that the dialog
shows the real total, and that each model call stays inside the prompt budget.

## How it meets the specification

| The challenge asks for | Where it is |
| --- | --- |
| A publicly accessible `.json` file describing an agent network and its capabilities | `agent-manifest.json`, `beitsalama.network.json`, `souq_market.network.json`, served with `Access-Control-Allow-Origin: *` |
| A `runtime` that runs the network in the browser | `runtime/`, the challenge's own runtime, unchanged |
| An interface for users or agents to interact with the network | the chat on each page, plus the site's own buttons and forms, which call the same functions the agents call |
| An interface to configure the LLM and keys | the runtime's ⚙ AI model settings: BYOK, Otari or OpenRouter sign-in, any OpenAI-compatible router |
| The network interacts with the website | nine `website_*` tools on the kitchen, three on the shop, all running the page's own code |
| The network interacts with other agentic websites, or can be called by them | the shop calls the kitchen's network (with a consent card and the runtime's per-message limits); the kitchen's `bridge/` shares its two public reads with any site, so any agent website can ask it for a declaration |
| Open source | MIT for this project; the runtime keeps its Apache-2.0 licence |

Design decisions worth knowing:

- **The page owns the rules.** `js/safety.js` holds every rule once. The page's own buttons,
  the agent's tools and the bridge that other sites call all run it, so the chat cannot
  drift from the page. A refused call returns `{ok: false, reason, field}` before anything
  changes, and the agent gets the site's own words.
- **A deviation is a record, not an error.** A fridge at 8 °C is stored, flagged, and
  returned with the kitchen's corrective action. Only an impossible reading is refused.
- **The shop holds no supplier declaration.** `souq/js/data.js` sets `contains: null` for
  the two Beit Salama products and says why. The assistant has to ask the kitchen, and the
  consent card shows the request before anything leaves the page.
- **"May contain" is kept apart from "contains".** The rose ghraybeh has no nuts in its
  recipe and is still not safe for someone with a nut allergy, because of the shared oven.
  The declaration says so, and the instructions forbid calling a product safe for a person.
- **Facts are never copied into instructions.** Prices, allergens, limits and shelf lives
  are read through tools on every turn, so the network file cannot go stale against the
  page.

## Deploy it

Both sites are static. Any host that serves files with `Access-Control-Allow-Origin: *` on
the public JSON works; GitHub Pages, Netlify and Cloudflare Pages all do. `docs/hosting.md`
has the header files and the exact steps, including the one thing that must change before
the shop can call a hosted kitchen: the partner URL in `souq/partner.json`.

## Submission material

- `docs/submission-devpost.md` - the exact Devpost fields, ready to paste, and what the
  entrant has to accept to submit.
- `docs/demo-script.md` - the 100-second demo, shot by shot, with the words to say. The
  rules require the entrant to explain the project in their own voice; the script is a
  scaffold, not a replacement for that.
- `docs/screenshots/` - the stills for the submission form.
- `docs/demo-broll.mp4` - 16 seconds of silent b-roll from the running sites, for the
  entrant to lay their own explanation over.

## Licence

MIT, see `LICENSE`. The browser runtime in `salama/runtime/` and `souq/runtime/` is
Cognizant AI Lab's, Apache-2.0, and is included unchanged with its licence.

Beit Salama and Souq El Beit are demonstration businesses. No money is taken, nothing is
delivered, and no order is emailed: each site says so on the page.
