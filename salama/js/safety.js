// The kitchen's rules, with no page and no DOM, so the page, the site actions and the
// bridge other agent websites call all run the same checks.
//
// Every operation refuses by returning {ok: false, reason, field} before it changes
// anything. A throw means something unexpected happened.

import { ALLERGENS, KITCHEN, PROCESS_STEPS, PRODUCTS, STATIONS } from "./data.js";

/**
 * The kitchen's food safety rules: dates, allergen declarations, temperature checks,
 * safety plans and shop orders.
 */
export class Safety {
  /** Most boxes one shop order may ask for. */
  static MAX_BOXES = 200;

  /** Most plans one tab keeps open. */
  static MAX_PLANS = 5;

  /** Days of notice a shop order needs. */
  static MIN_NOTICE_DAYS = 2;

  /**
   * Today, from the clock each time it is asked, with the weekday spelled out so a model
   * with no clock does not have to work it out.
   *
   * :param now: The moment to read, for tests.
   * :return: The date in ISO form, its weekday, and both in one label.
   */
  static today(now = new Date()) {
    const iso = Safety.isoDate(now);
    const weekday = now.toLocaleDateString("en-GB", { weekday: "short" });
    const label = now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    return { iso: iso, weekday: weekday, label: label };
  }

  /**
   * Turn a moment into YYYY-MM-DD in local time.
   *
   * :param date: The moment.
   * :return: The date.
   */
  static isoDate(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  }

  /**
   * Add whole days to an ISO date.
   *
   * :param iso: The date, YYYY-MM-DD.
   * :param days: How many days to add, which may be negative.
   * :return: The new date, YYYY-MM-DD.
   */
  static addDays(iso, days) {
    const parts = iso.split("-").map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    date.setDate(date.getDate() + days);
    return Safety.isoDate(date);
  }

  /**
   * Tell whether a string is a real calendar date in YYYY-MM-DD form.
   *
   * :param iso: The string to check.
   * :return: True when it is a date.
   */
  static isIsoDate(iso) {
    if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
      return false;
    }
    return Safety.addDays(iso, 0) === iso;
  }

  /**
   * Tell whether a string is a 24-hour time, HH:MM.
   *
   * :param time: The string to check.
   * :return: True when it is a time.
   */
  static isTime(time) {
    return typeof time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
  }

  /**
   * Find a product by id.
   *
   * :param productId: The id the visitor or an agent gave.
   * :return: The product, or undefined.
   */
  static product(productId) {
    return PRODUCTS.find((product) => product.id === productId);
  }

  /**
   * Find a station by id.
   *
   * :param stationId: The id the visitor or an agent gave.
   * :return: The station, or undefined.
   */
  static station(stationId) {
    return STATIONS.find((station) => station.id === stationId);
  }

  /**
   * Name the allergens in the kitchen's own words.
   *
   * :param keys: Allergen keys such as "tree_nuts".
   * :return: The readable labels.
   */
  static allergenLabels(keys) {
    const labels = [];
    for (const key of keys) {
      labels.push(ALLERGENS[key] || key);
    }
    return labels;
  }

  /**
   * Describe what one product contains, in the words a shopkeeper can pass on.
   *
   * :param productId: The id the visitor or an agent gave.
   * :return: The declaration, or {ok: false, reason} when no product has that id.
   */
  static declaration(productId) {
    const product = Safety.product(productId);
    if (!product) {
      return {
        ok: false,
        reason: `No product has the id "${productId}". The kitchen makes: ${Safety.productNames()}.`,
        field: "productId",
      };
    }
    return {
      ok: true,
      productId: product.id,
      name: product.name,
      nameAr: product.nameAr,
      summary: product.summary,
      ingredients: product.ingredients.slice(),
      contains: Safety.allergenLabels(product.allergens),
      mayContain: Safety.allergenLabels(product.mayContain),
      mayContainWhy: product.mayContainWhy,
      nutFree: !product.allergens.includes("tree_nuts") && !product.allergens.includes("peanuts"),
      storage: product.storage,
      shelfLife: product.shelfLife,
      pricePerBox: `EGP ${product.pricePerBox}`,
      priceEgp: product.pricePerBox,
      boxSize: product.boxSize,
      steps: product.steps.map((stepId) => PROCESS_STEPS[stepId].name),
    };
  }

  /**
   * The product ids, for an enum, so a model cannot invent a product.
   *
   * :return: The ids.
   */
  static productIds() {
    const ids = [];
    for (const product of PRODUCTS) {
      ids.push(product.id);
    }
    return ids;
  }

  /**
   * List every product with what a shop needs to know, and nothing from a page's state.
   * The page and the bridge other agent sites call both use this, so their answers match.
   *
   * :return: One object per product.
   */
  static catalog() {
    const products = [];
    for (const product of PRODUCTS) {
      const declaration = Safety.declaration(product.id);
      products.push({
        id: product.id,
        name: product.name,
        nameAr: product.nameAr,
        summary: product.summary,
        contains: declaration.contains,
        mayContain: declaration.mayContain,
        storage: product.storage,
        shelfLife: product.shelfLife,
        pricePerBox: declaration.pricePerBox,
        boxSize: product.boxSize,
        nutFree: declaration.nutFree,
      });
    }
    return products;
  }

  /**
   * List the product ids and names, for a message or an enum.
   *
   * :return: One line naming every product.
   */
  static productNames() {
    const parts = [];
    for (const product of PRODUCTS) {
      parts.push(`${product.id} (${product.name})`);
    }
    return parts.join(", ");
  }

  /**
   * Check one temperature reading against its station's limit. It does not change
   * anything, and it accepts a reading outside the limit: the kitchen records a
   * deviation and the corrective action, it does not refuse the reading.
   *
   * :param args: stationId, celsius and at (HH:MM).
   * :return: {ok: true, entry} with the limit applied, or {ok: false, reason, field}.
   */
  static checkReading(args) {
    const station = Safety.station(args.stationId);
    if (!station) {
      const ids = STATIONS.map((item) => `${item.id} (${item.name})`).join(", ");
      return { ok: false, reason: `No station has the id "${args.stationId}". The stations are: ${ids}.`, field: "stationId" };
    }
    const celsius = Number(args.celsius);
    if (args.celsius === "" || args.celsius === null || args.celsius === undefined || !Number.isFinite(celsius)) {
      return { ok: false, reason: "A reading has to be a number of degrees Celsius.", field: "celsius" };
    }
    if (celsius < -40 || celsius > 250) {
      return { ok: false, reason: "A kitchen reading has to be between -40 and 250 °C. Check the thermometer and try again.", field: "celsius" };
    }
    if (!Safety.isTime(args.at)) {
      return { ok: false, reason: 'The time has to be a 24-hour clock time, such as "09:20" or "17:05".', field: "at" };
    }
    const rounded = Math.round(celsius * 10) / 10;
    const inLimit = rounded >= station.min && rounded <= station.max;
    return {
      ok: true,
      entry: {
        stationId: station.id,
        stationName: station.name,
        celsius: rounded,
        at: args.at,
        inLimit: inLimit,
        limit: `${station.min} to ${station.max} °C`,
        rule: station.rule,
        corrective: inLimit ? "" : station.corrective,
      },
    };
  }

  /**
   * Build the safety plan for one product from the kitchen's own step catalogue. It
   * changes nothing; the page decides where to keep it.
   *
   * :param productId: The id the visitor or an agent gave.
   * :return: {ok: true, plan} or {ok: false, reason, field}.
   */
  static plan(productId) {
    const product = Safety.product(productId);
    if (!product) {
      return { ok: false, reason: `No product has the id "${productId}". The kitchen makes: ${Safety.productNames()}.`, field: "productId" };
    }
    const steps = [];
    for (const stepId of product.steps) {
      const step = PROCESS_STEPS[stepId];
      steps.push({
        stepId: stepId,
        name: step.name,
        kind: step.kind,
        ccp: step.ccp,
        hazard: step.hazard,
        control: step.control,
        criticalLimit: step.criticalLimit,
        monitoring: step.monitoring,
        corrective: step.corrective,
        record: step.record,
      });
    }
    const ccps = [];
    for (const step of steps) {
      if (step.ccp) {
        ccps.push(`${step.name}: ${step.criticalLimit}`);
      }
    }
    const declaration = Safety.declaration(product.id);
    return {
      ok: true,
      plan: {
        productId: product.id,
        productName: product.name,
        productNameAr: product.nameAr,
        steps: steps,
        criticalControlPoints: ccps,
        allergen: {
          contains: declaration.contains,
          mayContain: declaration.mayContain,
          mayContainWhy: declaration.mayContainWhy,
        },
        storage: product.storage,
        shelfLife: product.shelfLife,
        standards: KITCHEN.standards.map((item) => `${item.code}: ${item.title}`),
      },
    };
  }

  /**
   * Write a plan out as Markdown, so the kitchen can print it or hand it to an inspector.
   *
   * :param plan: A plan from Safety.plan() or a stored plan.
   * :return: The Markdown text.
   */
  static planToMarkdown(plan) {
    const lines = [];
    lines.push(`# Food safety plan: ${plan.productName}`);
    lines.push("");
    lines.push(`Kitchen: ${KITCHEN.name}, ${KITCHEN.city}. Prepared ${plan.createdAt || ""}.`);
    lines.push("");
    lines.push(`Storage: ${plan.storage}`);
    lines.push(`Shelf life: ${plan.shelfLife}`);
    lines.push("");
    lines.push(`Allergens declared: ${plan.allergen.contains.length ? plan.allergen.contains.join(", ") : "none"}`);
    if (plan.allergen.mayContain.length) {
      lines.push(`May contain: ${plan.allergen.mayContain.join(", ")} (${plan.allergen.mayContainWhy})`);
    }
    lines.push("");
    lines.push("| Step | Kind | Hazard | Control | Limit | Monitoring | If it fails | Record |");
    lines.push("| --- | --- | --- | --- | --- | --- | --- | --- |");
    for (const step of plan.steps) {
      lines.push(`| ${step.name} | ${step.kind} | ${step.hazard} | ${step.control} | ${step.criticalLimit} | ${step.monitoring} | ${step.corrective} | ${step.record} |`);
    }
    lines.push("");
    lines.push("## Critical control points");
    if (plan.criticalControlPoints.length === 0) {
      lines.push("This product has no critical control point; its steps are prerequisite programmes.");
    }
    for (const line of plan.criticalControlPoints) {
      lines.push(`- ${line}`);
    }
    lines.push("");
    lines.push("## Standards");
    for (const line of plan.standards) {
      lines.push(`- ${line}`);
    }
    lines.push("");
    lines.push("This plan follows the Codex HACCP principles. It is not a substitute for an official inspection.");
    return lines.join("\n");
  }

  /**
   * Check a shop order before anything is recorded, with every rule the kitchen applies.
   *
   * :param args: productId, boxes, shopName, contact, neededBy and note.
   * :param now: The moment to read for today's date.
   * :return: {ok: true, order} with the priced order, or {ok: false, reason, field}.
   */
  static checkOrder(args, now = new Date()) {
    const product = Safety.product(args.productId);
    if (!product) {
      return { ok: false, reason: `No product has the id "${args.productId}". The kitchen makes: ${Safety.productNames()}.`, field: "productId" };
    }
    const boxes = Number(args.boxes);
    if (!Number.isInteger(boxes)) {
      return { ok: false, reason: "The number of boxes has to be a whole number.", field: "boxes" };
    }
    if (boxes < 1) {
      return { ok: false, reason: "A shop order is at least one box.", field: "boxes" };
    }
    if (boxes > Safety.MAX_BOXES) {
      return { ok: false, reason: `One order is at most ${Safety.MAX_BOXES} boxes. Ask for a smaller order and place a second one for the rest.`, field: "boxes" };
    }
    const shopName = String(args.shopName || "").trim();
    if (shopName.length < 2) {
      return { ok: false, reason: "The shop name is missing. Ask for the name the shop trades under.", field: "shopName" };
    }
    if (shopName.length > 80) {
      return { ok: false, reason: "The shop name is longer than 80 characters.", field: "shopName" };
    }
    const contact = String(args.contact || "").trim();
    if (contact.length < 5) {
      return { ok: false, reason: "A phone number or an email address is needed so the kitchen can reply.", field: "contact" };
    }
    if (contact.length > 120) {
      return { ok: false, reason: "The phone number or email is longer than 120 characters.", field: "contact" };
    }
    const today = Safety.today(now);
    if (!Safety.isIsoDate(args.neededBy)) {
      return { ok: false, reason: "The date the shop needs the order has to be a real date, as YYYY-MM-DD.", field: "neededBy" };
    }
    const earliest = Safety.addDays(today.iso, Safety.MIN_NOTICE_DAYS);
    if (args.neededBy < earliest) {
      return { ok: false, reason: `The kitchen needs ${Safety.MIN_NOTICE_DAYS} days' notice. Today is ${today.label}, so the earliest date is ${earliest}.`, field: "neededBy" };
    }
    const note = String(args.note || "").trim();
    if (note.length > 300) {
      return { ok: false, reason: "The note is longer than 300 characters.", field: "note" };
    }
    const total = boxes * product.pricePerBox;
    return {
      ok: true,
      order: {
        productId: product.id,
        productName: product.name,
        boxes: boxes,
        boxSize: product.boxSize,
        pricePerBox: `EGP ${product.pricePerBox}`,
        total: `EGP ${total}`,
        totalEgp: total,
        shopName: shopName,
        contact: contact,
        neededBy: args.neededBy,
        note: note,
      },
    };
  }
}
