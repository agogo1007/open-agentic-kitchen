# Hosting the two sites

Both sites are static files. Nothing needs Node on the host, no database, no key. The only
things that matter:

1. **HTTPS.** The visitor's model key is stored in their browser for that origin, so plain
   HTTP is not acceptable.
2. **`Access-Control-Allow-Origin: *` on the public JSON.** Another site's browser fetches
   `agent-manifest.json`, `<network>.network.json`, `links.json`, `agent-mcp.json` and the
   two `.well-known` files. Without the header, the shop cannot call the kitchen.
3. **No `X-Frame-Options` on `bridge/`.** A caller loads `bridge/action-bridge.html` in a
   hidden frame.

## GitHub Pages (checked)

GitHub Pages serves every file with `access-control-allow-origin: *` and sets no
`X-Frame-Options`, so it needs no configuration at all. Checked on a live Pages site while
writing this:

```
$ curl -sI https://<account>.github.io/<repo>/ | grep -i access-control
access-control-allow-origin: *
```

Two ways to lay it out. Either works; the second is what the folders are already shaped
for.

**One repository, two folders, plus a landing page.** Pages serves the repository root,
where `index.html` lists both sites. The kitchen is at
`https://<account>.github.io/<repo>/salama/` and the shop at
`https://<account>.github.io/<repo>/souq/`. The kitchen's network URL is
`https://<account>.github.io/<repo>/salama/beitsalama`.

This is how it is deployed now:

| What | URL |
| --- | --- |
| Landing page | https://agogo1007.github.io/open-agentic-kitchen/ |
| Kitchen | https://agogo1007.github.io/open-agentic-kitchen/salama/ |
| Kitchen network | https://agogo1007.github.io/open-agentic-kitchen/salama/beitsalama |
| Shop | https://agogo1007.github.io/open-agentic-kitchen/souq/ |
| Source | https://github.com/agogo1007/open-agentic-kitchen |

Two GitHub Pages sites under one account share the origin `agogo1007.github.io`, so the
runtime treats the shop's partner as first-party and shows no consent card. Serve the two
folders on two host names, as "Run it" in the README does, to see the card.

**Two repositories.** Cleaner URLs and a separate life for each business:
`https://<account>.github.io/beitsalama/` and `https://<account>.github.io/souq/`.

```shell
# from the folder that holds salama/ and souq/
git init
git add .
git commit -m "Two agentic websites: a kitchen and the shop that sells its desserts"
git branch -M main
git remote add origin https://github.com/<account>/<repo>.git
git push -u origin main
```

Then, in the repository's Settings, Pages, set the source to the `main` branch and the root
folder. Add an empty `.nojekyll` file at the root if the repository ever contains a folder
whose name starts with an underscore.

## Netlify or Cloudflare Pages

Both read a `_headers` file at the site root. The file for the kitchen is in
`salama/_headers`, and the same file with the shop's network name is in `souq/_headers`.
Drag the folder into the dashboard, or connect the repository and set the publish directory
to `salama` or `souq`.

```text
/agent-manifest.json
  Access-Control-Allow-Origin: *
/beitsalama.network.json
  Access-Control-Allow-Origin: *
/links.json
  Access-Control-Allow-Origin: *
/agent-mcp.json
  Access-Control-Allow-Origin: *
/.well-known/nsdeploy.json
  Access-Control-Allow-Origin: *
/.well-known/nsdeploy-agent.json
  Access-Control-Allow-Origin: *
/runtime/sandbox-worker.js
  Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'
```

Do not add `X-Frame-Options` or `frame-ancestors` for `bridge/`.

## Point the shop at the hosted kitchen

The shop learns the kitchen's address in three files. Change it in one:

```shell
cd souq
# edit partner.json: label, pageUrl, networkUrl (the hosted kitchen's network URL)
node tools/set-partner.mjs
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs souq_market.hocon --manifest agent-manifest.json
node --test "tests/*.test.mjs"
```

Then check the kitchen really can be called from the shop's live origin, not just locally:

```shell
node <agentic-web>/skills/agentify-website/scripts/check_partner.mjs https://<kitchen host>/beitsalama
node <agentic-web>/skills/agentify-website/scripts/check_partner.mjs https://<kitchen host>/beitsalama --origin https://<shop host>
```

Both must print `OK`. If the first fails with `Failed to fetch`, the kitchen's host is not
sending `Access-Control-Allow-Origin: *` on its JSON.

## After the challenge

The sites have to stay reachable, free and unrestricted, until judging ends on 18 January
2027. If the entrant wants to take them down after that, that is his call; nothing here
depends on a service that bills by the month.
