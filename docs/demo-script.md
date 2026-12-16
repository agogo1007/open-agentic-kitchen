# The demo: 100 seconds, shot by shot

The rules for this challenge are specific about the video, and one of them decides how it
gets made:

- under two minutes;
- footage of the project running in a web browser;
- **the entrant explaining the project, not AI generated**;
- public on YouTube, linked on the submission form;
- no third-party music or trademarks without permission.

So the voice in this video is the entrant's own. This script is the scaffold: what to show,
in what order, and the words that fit the time. Say it in your own words where they come
out differently; the timing is what matters.

Before recording: open both sites, add your own model key in ⚙ AI model settings on each,
and check that the sample queries answer. Record at 1280x720 or larger, browser at 100%
zoom, and hide your bookmarks bar. Nothing personal needs to appear on screen.

---

## 0:00 to 0:12 - the problem, on the kitchen's page

**Show:** `salama/` at the top of the page, then scroll once so the four product cards are
in view.

**Say:** "This is a home kitchen in Mansoura, Egypt. Four desserts, and every week the same
question from the shops that sell them: what is in this box, and can a customer with a nut
allergy eat it? Today that answer travels as a photo of a label."

## 0:12 to 0:28 - the page already answers it

**Show:** point at the rose ghraybeh card: no nuts in the recipe, "may contain tree nuts"
from the shared oven.

**Say:** "The kitchen's own records are on the page, and the agent reads them instead of
remembering them. The rose ghraybeh has no nuts in it, and it is still not safe for someone
with a nut allergy, because it shares the oven. The page says so, and so does the agent."

## 0:28 to 0:45 - the agent works on the page

**Show:** in the chat, type: `Build a safety plan for the kunafa with cream and tell me its
critical limits.` Let it build; scroll to the plan table.

**Say:** "It builds the plan from the kitchen's own step catalogue: the hazard at each step,
the control, the critical limit, who watches it, and what to do when it fails. The page's
own buttons and the agent call the same code, so they cannot disagree."

## 0:45 to 1:00 - a deviation, not an error

**Show:** in the chat: `The cream fridge is at 8 °C right now. Log it at 10:15.` Then scroll
to the log and show the red row.

**Say:** "Eight degrees in the cream fridge. It records the reading as a deviation and gives
the corrective action, because an inspector wants to see what happened, not a tidy page."

## 1:00 to 1:20 - the shop asks the kitchen

**Show:** switch to `souq/`. Show the two Beit Salama products with no allergen list. In the
chat: `I am allergic to nuts. Which desserts here are safe for me?` If you are recording on
two host names, the consent card appears: pause on it, then press Allow. On one host it does
not appear, and the answer comes straight back.

**Say:** "Now the shop. It stocks two of that kitchen's desserts and holds no allergen list
at all. So its agent asks the kitchen. Here is the card: this is the request, and this is
the kitchen's address. Nothing has been sent yet."

## 1:20 to 1:35 - the answer crosses between two sites

**Show:** the shop's answer, naming the ghraybeh with the "may contain" line.

**Say:** "The kitchen's network just ran in this browser, on my key, with only the two reads
it shares. The answer came from the kitchen, not from a copied label. No server, no key on
either site, and the customer decided whether to ask."

## 1:35 to 1:40 - close

**Show:** the shop's answer and the kitchen's page side by side, or scroll the footer.

**Say:** "Two static websites, two small businesses, one answer that neither of them has to
maintain twice. That is the open agentic web I want to build on."

---

## What is already recorded

- `docs/demo-broll.mp4` - 16 seconds, 1280x720, silent. The kitchen's shelf, a plan built
  through the page's own form, a deviation in the log, the shop's shelf, and both assistant
  sections. It is b-roll: lay your own voice over it, or use it as a timing guide for the
  real recording. It was captured from the running sites, so it shows the real behaviour.
- `docs/screenshots/` - the four stills the submission form asks for.

The chat is not in the b-roll, because a chat answer needs a model key. Record the chat
parts yourself, with your key, following the shot list above.

## Recording checklist

- [ ] Both sites hosted or served, both keys in place, both sample query sets working.
- [ ] One browser window, no personal tabs, no notifications.
- [ ] Consent card shown in the shop's recording, and pressed only after a beat.
- [ ] Under two minutes. Cut the pauses, not the explanation.
- [ ] Uploaded to YouTube as **Public**, not Unlisted: the rules say publicly visible.
- [ ] No music, no third-party logos in frame.
- [ ] Link pasted into the Devpost form, and the same link in the repository README.
