# Devpost submission: exact fields, ready to paste

Event: **Open Agentic Web Challenge** (Cognizant, with MIT Media Lab NANDA, Mozilla Otari,
AWS, UT Austin, AI Commons). Deadline **11 January 2027, 8:00 am Pacific = 16:00 UTC =
18:00 Cairo**. Judging runs 11 to 18 January 2027; winners around 19 January 2027.

Nothing here has been submitted. Submission means accepting the Official Rules and
licensing the project in the entrant's name, so the entrant makes that call. Section 8
lists exactly what he is agreeing to, and section 9 is the checklist to run before he
presses Submit.

---

## 1. Project name

Pick one. The first is the project; the second names both businesses if the judges prefer
a descriptive title.

- **Beit Salama and Souq El Beit**
- **The kitchen answers its own allergens: two linked agentic websites**

## 2. Tagline (Devpost calls it the elevator pitch)

> A small bakery and the shop that sells its cakes each publish an agent network on their
> own static site. The shop holds no allergen list: its agent asks the bakery's agent, in
> the customer's browser, on the customer's key, and answers from the bakery's own records.

## 3. About the project

### Inspiration

A home kitchen in Mansoura that sells to shops answers the same question every week: what
is in this box, and can a customer with a nut allergy eat it? The answer lives in the
kitchen's own paperwork, so it travels as a photo of a label or a phone call. Meanwhile the
shop that resells the box has to keep a copy of that answer, and the copy goes stale the
first time a recipe changes.

The Open Agentic Web makes a different arrangement possible. The kitchen publishes its
records as an agent network on its own site. The shop's assistant asks the kitchen directly,
in the customer's browser. Nothing is copied, nothing needs an API key on a server, and the
customer sees the request before it is sent.

### What it does

Two websites, both static, both with an agent network that runs in the visitor's browser.

**Beit Salama** is the kitchen. Its page shows four products with the allergens each one
declares, what may be there from the kitchen's shared trays, storage and shelf life. Its
assistant can:

- answer what a product contains, keeping "contains" apart from "may contain";
- build a food safety plan for a product from the kitchen's own step catalogue, with each
  step's hazard, control, critical limit, monitoring, corrective action and record, and
  export it as Markdown for an inspector;
- record a temperature reading against a station's limit. A reading outside the limit is
  stored as a deviation with the kitchen's corrective action, because an inspector wants to
  see what happened, not a tidy page;
- take a shop order request, after the visitor confirms it in a dialog that shows the
  product, the boxes, the total and the date.

**Souq El Beit** is the shop. It stocks desserts from three kitchens. For the two from Beit
Salama the page holds no allergen list at all: the field is empty and says why. When a
customer asks whether a dessert is safe for a nut allergy, the shop's assistant asks the
kitchen's network. The runtime shows a consent card with the request first, then runs the
kitchen's network in the customer's browser, on the customer's model key, with only the two
reads the kitchen shares. The shop answers from the reply, and the kitchen's own "may
contain" line comes with it.

The shop's other two suppliers publish no network, so their declarations sit on the label
the shop keeps. The contrast is the point: a supplier that publishes a network can answer
for itself.

### How we built it

- Plain HTML, CSS and JavaScript, no build step for the sites, no server anywhere.
- Each site's rules live in one module with no DOM (`salama/js/safety.js`). The page's own
  buttons, the agent's tools and the bridge that other sites call all run the same code, so
  the chat cannot drift from the page.
- The agent network is HOCON (`beitsalama.hocon`), built into `beitsalama.network.json` and
  validated by the challenge's own build script, which also writes the discovery files and
  the action bridge.
- The kitchen's network has two agents: a front agent for products, plans, the log and
  orders, and a second agent that owns only the order request, so the agent that talks to
  the visitor cannot record an order by mistake.
- Nine site actions on the kitchen and three on the shop, each with a JSON schema, a
  description that says when to call it, and a refusal that returns the site's own reason.
- The shop's partner URL is written in one place (`souq/partner.json`), and a small script
  writes it into the network file and the manifest, so pointing the shop at a hosted kitchen
  is one command.
- 34 Node tests run the real page, the real action registry and the real network file with a
  scripted model. They check the rules a demo hides: that a deviation is recorded rather
  than refused, that the page's form and the agent's tool give the same refusal message,
  that a decline changes nothing, that the dialog shows the real total, and that each model
  call stays inside the prompt budget.
- The dataset behind the plans is published as plain JSON, with an MCP server that serves
  it, so another kitchen can build its own network on the same hazard and control data.

### Challenges we ran into

- **Grounding without copying.** The tempting design puts the allergen table in the agent's
  instructions. Then a recipe changes and the agent lies with confidence. Everything the
  agent says about a product is read through a tool on the turn it is asked, and a test
  fails if a price or an allergen appears in the instructions.
- **Two sites, one browser.** A partner call runs the other site's network in this visitor's
  browser, on this visitor's key, so the request has to be short and free of anything
  personal. The shop's instructions ask about products by id, and the consent card shows the
  request before it leaves.
- **One partner call per message.** The runtime allows one call per partner per visitor
  message, so the shop has to ask about every product it needs in a single request. That
  shaped the instruction and the shared read that returns the whole product list.
- **A deviation is not an error.** The first version refused a fridge reading above 5 °C.
  That is wrong for food safety: you record the reading, flag it and state the corrective
  action. The rule now lives in the shared module and the tests pin it.

### Accomplishments we are proud of

- A real, unglamorous business problem solved end to end, with two sites that talk to each
  other and no server, no key on the site, and no copied data.
- The page and the agent cannot disagree, because they call the same functions. Every
  refusal the agent reports is the message the visitor would see on the page.
- 34 tests over the real runtime, including the confirmation dialog, the consent card and
  the focus behaviour.
- A published hazard and control dataset with an MCP server, so the next kitchen does not
  start from an empty file.

### What we learned

- The specification's insistence that the visitor brings the key changes the design: a
  partner call has to be worth the visitor's money, so the shop asks once, precisely.
- Consent is a product surface, not a checkbox. The card that shows the request is what
  makes a two-business exchange acceptable to the person in the middle.
- The hard part of an agentic website is not the model. It is deciding what the site is
  allowed to say, and making the model read it rather than remember it.

### What's next

- Let a kitchen publish its plan as a signed document another site can check.
- Add a second supplier network so a shop can compare three kitchens' declarations in one
  answer.
- Replace the demo's local records with a small server for orders and the temperature log,
  keeping the network and the page exactly as they are.
- Translate the two sites into Arabic in full, since that is the language their customers
  read.

## 4. Built with

`HTML`, `CSS`, `JavaScript`, `JSON`, `HOCON`, `Node.js`, `Open Agentic Web MVP Profile 0.3`,
`Neuro SAN agent networks`, `MCP`, `Otari`, `OpenRouter`, `GitHub Pages`.

## 5. Links

| Field | What goes in it |
| --- | --- |
| Website URL | https://agogo1007.github.io/open-agentic-kitchen/salama/ |
| Second URL (optional) | https://agogo1007.github.io/open-agentic-kitchen/souq/ |
| Repository URL | https://github.com/agogo1007/open-agentic-kitchen |
| Video URL | A public YouTube link, under two minutes, with the entrant explaining the project in their own voice |

The two sites must be reachable by the judges until judging ends on 18 January 2027, free
and unrestricted. See `docs/hosting.md`.

## 6. Screenshots to upload

From `docs/screenshots/`:

1. `salama-products.png` - the kitchen's shelf, with the declared allergens and the "may
   contain" line.
2. `salama-plan.png` - a safety plan built from the catalogue, with its critical limits.
3. `salama-log.png` - the temperature log holding a deviation with its corrective action.
4. `souq-shelf.png` - the shop's shelf, where the two Beit Salama products have no allergen
   list and say why.
5. `salama-chat.png` - the assistant answering from the kitchen's records (needs a key and
   a real model).

## 7. If the project uses Mozilla Otari

The default router in both manifests is Otari (`https://api.otari.ai/api/v1`) with
`alibaba/qwen3.8-flash`. If the entrant claims the free Otari credits, the form asks for two
more things:

- **The email on the Otari account.** Only the entrant can give this.
- **A problem faced with Otari, and how it could improve.** A truthful answer only, from
  what actually happened while recording the demo. If Otari was not used, leave the Otari
  section alone rather than inventing feedback.

## 8. What the entrant is agreeing to when he presses Submit

He should read these once, because they are his name and his rights:

1. **The Official Rules as a contract.** Submitting accepts them for the entrant, the
   sponsor and Devpost.
2. **Eligibility.** Individuals at least the age of majority where they live (21 in Egypt);
   Egypt is not on the excluded list. Employees of Cognizant, the partners, the judges and
   their households are excluded. The entrant is not in any of those groups.
3. **Original work, solely owned.** The submission must be his own work, with no other
   person or company holding rights in it, and must not infringe anyone's rights. The
   challenge's starter kit and runtime are open source and used under their licences, which
   `LICENSE` records. If anyone else writes code for this project, that has to be his call
   and his warranty to make.
4. **The video.** Public on YouTube, under two minutes, showing the project running in a
   browser, with the entrant explaining it. No third-party music or trademarks without
   permission.
5. **Free testing access** for the sponsor, Devpost and the judges until judging ends, and
   permission for the sponsor and Devpost to collect and keep his details to run and
   publicise the challenge.
6. **Publicity.** Winners take part in reasonable promotion. He should decide now whether he
   is comfortable with his name appearing in a winner announcement.
7. **One submission, unique.** More than one entry is allowed, but each must be
   substantially different. This entry is one.
8. **Prize payment.** Prizes are cash and Otari credit. A winner has to be able to receive a
   bank transfer, and is responsible for tax in Egypt.

## 9. Before pressing Submit

- [ ] Both sites are hosted over HTTPS and the public JSON files send
      `Access-Control-Allow-Origin: *`.
- [ ] `souq/partner.json` names the kitchen's live network URL, `node tools/set-partner.mjs`
      has been run, and `souq_market.network.json` has been rebuilt.
- [ ] `node <agentic-web>/skills/agentify-website/scripts/check_partner.mjs <kitchen network URL>`
      says the kitchen can be called from other sites, and says so again with
      `--origin <shop origin>`.
- [ ] Both test suites pass: `cd salama && node --test "tests/*.test.mjs"`, then the same in
      `souq`.
- [ ] The chat answers the six sample queries on the kitchen and the four on the shop, with
      the entrant's own key, on the hosted sites, not just on localhost.
- [ ] The shop answers a Beit Salama allergen question on the hosted site, from the
      kitchen's own declaration. On the two-host local setup, the consent card appears
      before the call and declining gives an honest answer.
- [ ] The video is under two minutes, public on YouTube, and the entrant explains the
      project in it.
- [ ] The repository is public and shows the MIT licence.
- [ ] The project name, tagline and the About text above are pasted in.
- [ ] The entrant has read section 8 and accepts it.
