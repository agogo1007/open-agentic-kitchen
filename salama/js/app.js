// The Beit Salama page. One page object keeps the state, so the visitor's own buttons
// and the assistant's actions run the same functions and follow the same rules.
//
// site-actions.js imports this file by the same URL index.html loads it from, so there
// is one copy of the page and one set of records.

import { KITCHEN, PROCESS_STEPS, PRODUCTS, STATIONS } from "./data.js";
import { Safety } from "./safety.js";

/**
 * The kitchen page: its records, its forms and what the assistant can do here.
 */
export class KitchenPage {
  /**
   * Create the page object with empty records.
   *
   * :param doc: The document to read and write, which the tests replace with a stand-in.
   */
  constructor(doc) {
    this.doc = doc;
    this.state = {
      log: [],
      plans: [],
      requests: [],
      counter: 0,
    };
    this.refs = {};
  }

  /**
   * Build the page object for a document.
   *
   * :param doc: The document.
   * :return: The page object.
   */
  static create(doc) {
    return new KitchenPage(doc);
  }

  /**
   * Find the elements the page works with, fill the lists from the kitchen's records and
   * wire the buttons.
   */
  start() {
    this.refs = {
      productGrid: this.doc.querySelector("#product-grid"),
      ccpBody: this.doc.querySelector("#ccp-body"),
      planForm: this.doc.querySelector("#plan-form"),
      planProduct: this.doc.querySelector("#plan-product"),
      planMessage: this.doc.querySelector("#plan-message"),
      planOutput: this.doc.querySelector("#plan-output"),
      planExport: this.doc.querySelector("#plan-export"),
      logForm: this.doc.querySelector("#log-form"),
      logStation: this.doc.querySelector("#log-station"),
      logTemp: this.doc.querySelector("#log-temp"),
      logTime: this.doc.querySelector("#log-time"),
      logMessage: this.doc.querySelector("#log-message"),
      logBody: this.doc.querySelector("#log-body"),
      logEmpty: this.doc.querySelector("#log-empty"),
      logTable: this.doc.querySelector("#log-table"),
      requestForm: this.doc.querySelector("#request-form"),
      requestProduct: this.doc.querySelector("#request-product"),
      requestBoxes: this.doc.querySelector("#request-boxes"),
      requestShop: this.doc.querySelector("#request-shop"),
      requestContact: this.doc.querySelector("#request-contact"),
      requestDate: this.doc.querySelector("#request-date"),
      requestNote: this.doc.querySelector("#request-note"),
      requestMessage: this.doc.querySelector("#request-message"),
      requestList: this.doc.querySelector("#request-list"),
      orderNote: this.doc.querySelector("#order-note"),
      deliveryNote: this.doc.querySelector("#delivery-note"),
    };
    this.renderProducts();
    this.renderChoices();
    this.renderCriticalLimits();
    this.renderLog();
    this.renderPlans();
    this.renderRequests();
    this.bind();
  }

  /**
   * Wire the page's own forms and buttons to the same operations the assistant calls.
   */
  bind() {
    this.refs.planForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const result = this.buildSafetyPlan({ productId: this.refs.planProduct.value });
      if (!result.ok) {
        this.showMessage(this.refs.planMessage, result.reason);
        return;
      }
      this.showMessage(this.refs.planMessage, `Plan for ${result.plan.productName} is open below.`);
    });
    this.refs.planExport.addEventListener("click", () => {
      const open = this.state.plans[this.state.plans.length - 1];
      if (!open) {
        this.showMessage(this.refs.planMessage, "Build a plan first, then export it.");
        return;
      }
      const exported = this.exportPlan({ planId: open.id });
      if (!exported.ok) {
        this.showMessage(this.refs.planMessage, exported.reason);
        return;
      }
      KitchenPage.download(exported.filename, exported.markdown);
    });
    this.refs.logForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const result = this.logReading({
        stationId: this.refs.logStation.value,
        celsius: this.refs.logTemp.value,
        at: this.refs.logTime.value,
      });
      if (!result.ok) {
        this.showMessage(this.refs.logMessage, result.reason);
        return;
      }
      this.refs.logTemp.value = "";
      this.showMessage(this.refs.logMessage, result.entry.inLimit
        ? `${result.entry.stationName} at ${result.entry.celsius} °C is inside the limit.`
        : `${result.entry.stationName} at ${result.entry.celsius} °C is outside the limit. Recorded as a deviation: ${result.entry.corrective}`);
    });
    this.refs.requestForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const result = this.placeOrder({
        productId: this.refs.requestProduct.value,
        boxes: this.refs.requestBoxes.value,
        shopName: this.refs.requestShop.value,
        contact: this.refs.requestContact.value,
        neededBy: this.refs.requestDate.value,
        note: this.refs.requestNote.value,
      });
      if (!result.ok) {
        this.showMessage(this.refs.requestMessage, result.reason);
        return;
      }
      this.showMessage(this.refs.requestMessage, `Order request ${result.reference} is in the list below.`);
    });
  }

  /**
   * Show one line of text in a status element.
   *
   * :param element: The element to write in.
   * :param text: The message.
   */
  showMessage(element, text) {
    if (element) {
      element.textContent = text;
    }
  }

  /**
   * Offer a file to the visitor, from the browser's own download machinery.
   *
   * :param filename: The name to save it under.
   * :param text: The file's text.
   */
  static download(filename, text) {
    const blob = new Blob([text], { type: "text/markdown" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  // ---------------------------------------------------------------- what the page knows

  /**
   * Read the kitchen's records and the page's state as plain data. It changes nothing,
   * and it leaves out nothing the visitor can see, so an agent can answer from it.
   *
   * :return: The kitchen, today's date, the products, the stations, the log, the open
   *   plans, the order requests and the page's own notes.
   */
  readState() {
    const today = Safety.today();
    const log = [];
    for (const entry of this.state.log) {
      log.push({ ...entry });
    }
    const plans = [];
    for (const plan of this.state.plans) {
      plans.push({
        id: plan.id,
        productId: plan.productId,
        productName: plan.productName,
        createdAt: plan.createdAt,
        stepCount: plan.steps.length,
        criticalControlPoints: plan.criticalControlPoints.slice(),
      });
    }
    const requests = [];
    for (const request of this.state.requests) {
      requests.push({
        id: request.id,
        reference: request.reference,
        productName: request.productName,
        boxes: request.boxes,
        total: request.total,
        neededBy: request.neededBy,
        shopName: request.shopName,
        status: "Recorded in this tab. The kitchen has not seen it.",
      });
    }
    const deviations = [];
    for (const entry of log) {
      if (!entry.inLimit) {
        deviations.push({ id: entry.id, stationName: entry.stationName, celsius: entry.celsius, corrective: entry.corrective });
      }
    }
    return {
      kitchen: {
        name: KITCHEN.name,
        nameAr: KITCHEN.nameAr,
        kind: KITCHEN.kind,
        city: KITCHEN.city,
        hours: KITCHEN.hours,
        pickup: KITCHEN.pickup,
        delivery: KITCHEN.delivery,
        email: KITCHEN.email,
        note: KITCHEN.note,
        standards: KITCHEN.standards.map((item) => `${item.code}: ${item.title}`),
      },
      today: today,
      products: this.listProducts().products,
      stations: STATIONS.map((station) => ({
        id: station.id,
        name: station.name,
        limit: `${station.min} to ${station.max} ${station.unit}`,
        rule: station.rule,
      })),
      log: log,
      deviations: deviations,
      plans: plans,
      requests: requests,
      limits: {
        maxBoxesPerOrder: Safety.MAX_BOXES,
        minNoticeDays: Safety.MIN_NOTICE_DAYS,
        maxOpenPlans: Safety.MAX_PLANS,
      },
      pageNotes: {
        ordering: this.refs.orderNote ? this.refs.orderNote.textContent : "",
        delivery: this.refs.deliveryNote ? this.refs.deliveryNote.textContent : "",
      },
    };
  }

  /**
   * List every product with what a shop needs to know, and nothing from the page's state.
   *
   * :return: {ok: true, products}.
   */
  listProducts() {
    return { ok: true, products: Safety.catalog() };
  }

  /**
   * Describe one product, through the kitchen's own declaration.
   *
   * :param args: productId.
   * :return: The declaration, or {ok: false, reason, field}.
   */
  lookUpProduct(args) {
    return Safety.declaration(args.productId);
  }

  // ------------------------------------------------------------------------ the log

  /**
   * Record one temperature reading. A reading outside its limit is recorded as a
   * deviation with the kitchen's corrective action, as an inspector expects; only an
   * impossible reading is refused.
   *
   * :param args: stationId, celsius and at.
   * :return: {ok: true, entry, deviationCount} or {ok: false, reason, field}.
   */
  logReading(args) {
    const checked = Safety.checkReading(args);
    if (!checked.ok) {
      return checked;
    }
    this.state.counter += 1;
    const entry = {
      id: `reading-${this.state.counter}`,
      stationId: checked.entry.stationId,
      stationName: checked.entry.stationName,
      celsius: checked.entry.celsius,
      at: checked.entry.at,
      inLimit: checked.entry.inLimit,
      limit: checked.entry.limit,
      rule: checked.entry.rule,
      corrective: checked.entry.corrective,
      recordedAt: Safety.today().label,
    };
    this.state.log.push(entry);
    this.renderLog();
    return { ok: true, entry: { ...entry }, deviationCount: this.deviationCount() };
  }

  /**
   * Count the readings outside their limit.
   *
   * :return: How many readings are deviations.
   */
  deviationCount() {
    let count = 0;
    for (const entry of this.state.log) {
      if (!entry.inLimit) {
        count += 1;
      }
    }
    return count;
  }

  /**
   * Remove one reading, for a reading typed at the wrong station or with a slipped digit.
   *
   * :param args: entryId.
   * :return: {ok: true, removed, logCount} or {ok: false, reason, field}.
   */
  removeReading(args) {
    const index = this.state.log.findIndex((entry) => entry.id === args.entryId);
    if (index === -1) {
      const ids = this.state.log.map((entry) => entry.id).join(", ");
      return { ok: false, reason: `No reading in this tab has the id "${args.entryId}". The readings are: ${ids || "none"}.`, field: "entryId" };
    }
    const removed = this.state.log.splice(index, 1)[0];
    this.renderLog();
    return { ok: true, removed: { ...removed }, logCount: this.state.log.length };
  }

  // ------------------------------------------------------------------------ plans

  /**
   * Build and open the safety plan for one product.
   *
   * :param args: productId.
   * :return: {ok: true, plan} or {ok: false, reason, field}.
   */
  buildSafetyPlan(args) {
    if (this.state.plans.length >= Safety.MAX_PLANS) {
      return {
        ok: false,
        reason: `This tab already has ${Safety.MAX_PLANS} plans open. Delete one before building another.`,
        field: "planId",
      };
    }
    const built = Safety.plan(args.productId);
    if (!built.ok) {
      return built;
    }
    this.state.counter += 1;
    const plan = {
      id: `plan-${this.state.counter}`,
      createdAt: Safety.today().label,
      ...built.plan,
    };
    this.state.plans.push(plan);
    this.renderPlans();
    return {
      ok: true,
      plan: {
        id: plan.id,
        productId: plan.productId,
        productName: plan.productName,
        createdAt: plan.createdAt,
        steps: plan.steps,
        criticalControlPoints: plan.criticalControlPoints,
        allergen: plan.allergen,
        storage: plan.storage,
        shelfLife: plan.shelfLife,
      },
    };
  }

  /**
   * Close one open plan. Nothing is lost from the kitchen's own records: a plan is built
   * from the step catalogue each time.
   *
   * :param args: planId.
   * :return: {ok: true, removed, openPlans} or {ok: false, reason, field}.
   */
  deletePlan(args) {
    const index = this.state.plans.findIndex((plan) => plan.id === args.planId);
    if (index === -1) {
      const ids = this.state.plans.map((plan) => plan.id).join(", ");
      return { ok: false, reason: `No plan in this tab has the id "${args.planId}". The open plans are: ${ids || "none"}.`, field: "planId" };
    }
    const removed = this.state.plans.splice(index, 1)[0];
    this.renderPlans();
    return { ok: true, removed: { id: removed.id, productName: removed.productName }, openPlans: this.state.plans.length };
  }

  /**
   * Return one plan as Markdown, ready to print or to hand to an inspector. It changes
   * nothing.
   *
   * :param args: planId, or no id for the newest open plan.
   * :return: {ok: true, planId, filename, markdown} or {ok: false, reason, field}.
   */
  exportPlan(args) {
    let plan = null;
    if (args && args.planId) {
      plan = this.state.plans.find((item) => item.id === args.planId) || null;
    } else if (this.state.plans.length) {
      plan = this.state.plans[this.state.plans.length - 1];
    }
    if (!plan) {
      const ids = this.state.plans.map((item) => item.id).join(", ");
      return {
        ok: false,
        reason: ids
          ? `No plan in this tab has the id "${args && args.planId}". The open plans are: ${ids}.`
          : "This tab has no open plan yet. Build one first.",
        field: "planId",
      };
    }
    return {
      ok: true,
      planId: plan.id,
      productName: plan.productName,
      filename: `${plan.productId}-safety-plan.md`,
      markdown: Safety.planToMarkdown(plan),
    };
  }

  // ---------------------------------------------------------------------- orders

  /**
   * Check a shop order without recording anything. The page's own form, the assistant's
   * dialog and the order itself all use this one check.
   *
   * :param args: productId, boxes, shopName, contact, neededBy and note.
   * :return: {ok: true, order} or {ok: false, reason, field}.
   */
  checkOrder(args) {
    return Safety.checkOrder(args);
  }

  /**
   * Record a shop order request in this tab and give it a reference. This is a
   * demonstration kitchen: nothing is emailed, and the kitchen's address is on the page
   * for a real order.
   *
   * :param args: productId, boxes, shopName, contact, neededBy and note.
   * :return: {ok: true, reference, order} or {ok: false, reason, field}.
   */
  placeOrder(args) {
    const checked = this.checkOrder(args);
    if (!checked.ok) {
      return checked;
    }
    this.state.counter += 1;
    const request = {
      id: `request-${this.state.counter}`,
      reference: `BS-${(1000 + this.state.counter).toString(36).toUpperCase()}`,
      productId: checked.order.productId,
      productName: checked.order.productName,
      boxes: checked.order.boxes,
      total: checked.order.total,
      shopName: checked.order.shopName,
      contact: checked.order.contact,
      neededBy: checked.order.neededBy,
      note: checked.order.note,
      recordedAt: Safety.today().label,
    };
    this.state.requests.push(request);
    this.renderRequests();
    return {
      ok: true,
      reference: request.reference,
      order: {
        productName: request.productName,
        boxes: request.boxes,
        total: request.total,
        neededBy: request.neededBy,
      },
      note: "Recorded in this tab only. The kitchen has not seen it: this is a demonstration site, and its email address is on the page.",
    };
  }

  // ------------------------------------------------------------------- what the page shows

  /**
   * Fill the product cards from the kitchen's records.
   */
  renderProducts() {
    const grid = this.refs.productGrid;
    if (!grid) {
      return;
    }
    grid.replaceChildren();
    for (const product of PRODUCTS) {
      const card = this.doc.createElement("article");
      card.setAttribute("class", "card product");
      const heading = this.doc.createElement("h3");
      heading.textContent = `${product.name} · ${product.nameAr}`;
      const summary = this.doc.createElement("p");
      summary.textContent = product.summary;
      const list = this.doc.createElement("dl");
      KitchenPage.addRow(this.doc, list, "Contains", Safety.allergenLabels(product.allergens).join(", "));
      KitchenPage.addRow(this.doc, list, "May contain", product.mayContain.length
        ? `${Safety.allergenLabels(product.mayContain).join(", ")}. ${product.mayContainWhy}`
        : "Nothing declared");
      KitchenPage.addRow(this.doc, list, "Storage", product.storage);
      KitchenPage.addRow(this.doc, list, "Keeps", product.shelfLife);
      KitchenPage.addRow(this.doc, list, "Price", `EGP ${product.pricePerBox} for ${product.boxSize}`);
      card.append(heading, summary, list);
      grid.append(card);
    }
  }

  /**
   * Add one label and value to a description list.
   *
   * :param doc: The document.
   * :param list: The description list.
   * :param label: The term.
   * :param value: The description.
   */
  static addRow(doc, list, label, value) {
    const term = doc.createElement("dt");
    term.textContent = label;
    const description = doc.createElement("dd");
    description.textContent = value;
    list.append(term, description);
  }

  /**
   * Fill the page's lists of products and stations.
   */
  renderChoices() {
    if (this.refs.planProduct) {
      KitchenPage.fillSelect(this.doc, this.refs.planProduct, PRODUCTS.map((product) => ({ value: product.id, label: product.name })));
    }
    if (this.refs.requestProduct) {
      KitchenPage.fillSelect(this.doc, this.refs.requestProduct, PRODUCTS.map((product) => ({ value: product.id, label: `${product.name} (EGP ${product.pricePerBox} per box)` })));
    }
    if (this.refs.logStation) {
      KitchenPage.fillSelect(this.doc, this.refs.logStation, STATIONS.map((station) => ({ value: station.id, label: `${station.name} (${station.min} to ${station.max} °C)` })));
    }
  }

  /**
   * Fill a select element with options.
   *
   * :param doc: The document.
   * :param select: The select element.
   * :param choices: Objects with value and label.
   */
  static fillSelect(doc, select, choices) {
    select.replaceChildren();
    for (const choice of choices) {
      const option = doc.createElement("option");
      option.setAttribute("value", choice.value);
      option.textContent = choice.label;
      select.append(option);
    }
  }

  /**
   * Fill the table of critical limits the kitchen works to.
   */
  renderCriticalLimits() {
    const body = this.refs.ccpBody;
    if (!body) {
      return;
    }
    body.replaceChildren();
    for (const step of Object.values(PROCESS_STEPS)) {
      const row = this.doc.createElement("tr");
      const name = this.doc.createElement("td");
      name.textContent = step.name;
      const kind = this.doc.createElement("td");
      kind.textContent = step.kind;
      const limit = this.doc.createElement("td");
      limit.textContent = step.criticalLimit;
      const watch = this.doc.createElement("td");
      watch.textContent = step.monitoring;
      row.append(name, kind, limit, watch);
      body.append(row);
    }
  }

  /**
   * Show the readings in the log, newest last, with the deviations marked.
   */
  renderLog() {
    const body = this.refs.logBody;
    if (!body) {
      return;
    }
    body.replaceChildren();
    for (const entry of this.state.log) {
      const row = this.doc.createElement("tr");
      row.setAttribute("class", entry.inLimit ? "row-ok" : "row-deviation");
      const time = this.doc.createElement("td");
      time.textContent = entry.at;
      const station = this.doc.createElement("td");
      station.textContent = entry.stationName;
      const reading = this.doc.createElement("td");
      reading.textContent = `${entry.celsius} °C`;
      const status = this.doc.createElement("td");
      status.textContent = entry.inLimit ? `Inside ${entry.limit}` : `Deviation: outside ${entry.limit}. ${entry.corrective}`;
      const action = this.doc.createElement("td");
      const remove = this.doc.createElement("button");
      remove.setAttribute("type", "button");
      remove.setAttribute("class", "link-button");
      remove.textContent = "Remove";
      remove.addEventListener("click", () => {
        const result = this.removeReading({ entryId: entry.id });
        this.showMessage(this.refs.logMessage, result.ok ? "Reading removed." : result.reason);
      });
      action.append(remove);
      row.append(time, station, reading, status, action);
      body.append(row);
    }
    if (this.refs.logEmpty) {
      this.refs.logEmpty.hidden = this.state.log.length > 0;
    }
  }

  /**
   * Show the open plans, each with its steps, limits and allergens.
   */
  renderPlans() {
    const output = this.refs.planOutput;
    if (!output) {
      return;
    }
    output.replaceChildren();
    if (this.state.plans.length === 0) {
      const empty = this.doc.createElement("p");
      empty.setAttribute("class", "muted");
      empty.textContent = "No plan is open in this tab. Choose a product above, or ask the assistant.";
      output.append(empty);
      return;
    }
    for (const plan of this.state.plans) {
      const block = this.doc.createElement("article");
      block.setAttribute("class", "card plan");
      const heading = this.doc.createElement("h3");
      heading.textContent = `${plan.productName} · plan ${plan.id}`;
      const meta = this.doc.createElement("p");
      meta.setAttribute("class", "muted");
      meta.textContent = `Built ${plan.createdAt}. Storage: ${plan.storage} Keeps: ${plan.shelfLife}`;
      const allergens = this.doc.createElement("p");
      allergens.textContent = plan.allergen.mayContain.length
        ? `Declares ${plan.allergen.contains.join(", ")}. May contain ${plan.allergen.mayContain.join(", ")}: ${plan.allergen.mayContainWhy}`
        : `Declares ${plan.allergen.contains.join(", ")}. No cross-contact declared.`;
      const table = this.doc.createElement("table");
      const head = this.doc.createElement("thead");
      const headRow = this.doc.createElement("tr");
      for (const label of ["Step", "Hazard", "Control", "Limit", "Monitoring", "If it fails"]) {
        const cell = this.doc.createElement("th");
        cell.textContent = label;
        headRow.append(cell);
      }
      head.append(headRow);
      const body = this.doc.createElement("tbody");
      for (const step of plan.steps) {
        const row = this.doc.createElement("tr");
        for (const value of [step.ccp ? `${step.name} (CCP)` : step.name, step.hazard, step.control, step.criticalLimit, step.monitoring, step.corrective]) {
          const cell = this.doc.createElement("td");
          cell.textContent = value;
          row.append(cell);
        }
        body.append(row);
      }
      table.append(head, body);
      const actions = this.doc.createElement("div");
      actions.setAttribute("class", "row-actions");
      const close = this.doc.createElement("button");
      close.setAttribute("type", "button");
      close.setAttribute("class", "link-button");
      close.textContent = "Close this plan";
      close.addEventListener("click", () => {
        const result = this.deletePlan({ planId: plan.id });
        this.showMessage(this.refs.planMessage, result.ok ? `Closed the plan for ${result.removed.productName}.` : result.reason);
      });
      actions.append(close);
      block.append(heading, meta, allergens, table, actions);
      output.append(block);
    }
  }

  /**
   * Show the order requests recorded in this tab.
   */
  renderRequests() {
    const list = this.refs.requestList;
    if (!list) {
      return;
    }
    list.replaceChildren();
    for (const request of this.state.requests) {
      const item = this.doc.createElement("li");
      item.textContent = `${request.reference}: ${request.boxes} boxes of ${request.productName}, ${request.total}, needed by ${request.neededBy}, for ${request.shopName}.`;
      list.append(item);
    }
    if (this.state.requests.length === 0) {
      const empty = this.doc.createElement("li");
      empty.setAttribute("class", "muted");
      empty.textContent = "No order request yet in this tab.";
      list.append(empty);
    }
  }
}

// site-actions.js and site.js read the page object from here.
export const App = {
  page: null,
};

// Start the page in a browser. Node tests import this file and build their own page.
if (typeof document !== "undefined") {
  App.page = KitchenPage.create(document);
  App.page.start();
}
