# Shared with the community

The challenge asks entrants to share any tools or services they build along the way, and
says those may count under Potential Impact. These two are the parts of this project that
are useful to someone building the next kitchen.

## 1. The hazard and control catalogue

`salama/safety-data/hazards.json` is the dataset behind every safety plan on the kitchen's
site: six process steps with the hazard, control, critical limit, monitoring, corrective
action and record for each, four monitoring stations with their limits, and four worked
product examples with their allergens.

It is plain JSON, MIT licensed, with a `schemaVersion`, and it says plainly what it is not:
a starting point for a small kitchen, not a substitute for an inspection. Regenerate it from
the site's own data with:

```shell
cd salama && node tools/export-hazards.mjs
```

Because the page and the network both read `js/data.js`, the published file cannot drift
from what the site actually uses; `node tools/export-hazards.mjs --check` fails if it does.

## 2. An MCP server for it

`community/mcp-hazards/server.mjs` serves the same catalogue over the Model Context
Protocol, which the specification names as its baseline for tools and data. No dependencies,
one file, stdio transport.

```shell
node community/mcp-hazards/server.mjs
# or point it at your own copy
node community/mcp-hazards/server.mjs --data path/to/hazards.json
```

Tools it offers:

| Tool | What it returns |
| --- | --- |
| `list_process_steps` | Every step with its kind, whether it is a critical control point, and its limit |
| `get_step` | One step in full: hazard, control, limit, monitoring, corrective action, record |
| `list_stations` | The temperature stations, their limits and what to do when a reading is outside one |
| `search_hazards` | The steps whose text mentions a word or phrase |
| `list_worked_examples` | The products worked through, with allergens and the steps each takes |

Check it by hand:

```shell
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get_step","arguments":{"stepId":"cold_hold"}}}' \
  | node community/mcp-hazards/server.mjs
```

A static site can call an MCP server directly from the browser if that server allows CORS,
and the network file would name it as `{"url": "https://your-host/mcp", "tools": ["get_step"]}`,
with its origin added to the manifest's `allowed_peers`. This project does not wire it into
the demo network, because the demo has to run with nothing else up; the server is here for
anyone whose kitchen wants the data over MCP.
