// Registers this website's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps an operation of the running page (App.page), so the assistant and the
// visitor's own buttons follow one set of rules in js/safety.js. Operations refuse by
// returning {ok: false, reason, field} before they change anything; a throw is reported
// as "unknown".
import { App } from "./js/app.js";
import { PRODUCTS, STATIONS } from "./js/data.js";

/**
 * Describes the kitchen's operations as actions the agents can call.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.listProductsAction());
    actions.register(SiteActions.lookUpProductAction());
    actions.register(SiteActions.logTemperatureAction());
    actions.register(SiteActions.deleteTemperatureEntryAction());
    actions.register(SiteActions.buildSafetyPlanAction());
    actions.register(SiteActions.deletePlanAction());
    actions.register(SiteActions.exportPlanAction());
    actions.register(SiteActions.requestQuoteAction());
  }

  /**
   * The product ids, for an enum, so the model cannot invent a product.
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
   * The station ids, for an enum.
   *
   * :return: The ids.
   */
  static stationIds() {
    const ids = [];
    for (const station of STATIONS) {
      ids.push(station.id);
    }
    return ids;
  }

  /**
   * The argument that names a product.
   *
   * :param description: What the value is and where it comes from.
   * :return: The schema.
   */
  static productField(description) {
    return {
      type: "string",
      enum: SiteActions.productIds(),
      description: description,
    };
  }

  /**
   * The read that returns the kitchen's records and the page's state.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_kitchen_state",
      description: "Read the kitchen (hours, pickup, delivery, email, standards), today's date with its weekday, every product with its allergens and storage, the temperature stations and their limits, the readings logged in this tab, the deviations among them, the open safety plans and the order requests. It does not change anything. Call it in each turn that needs today's date or what the visitor has already logged.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  /**
   * Return a fresh copy of the kitchen's records and the page state.
   *
   * :return: The state as plain JSON data.
   */
  static readState() {
    return App.page.readState();
  }

  /**
   * The read that lists the products.
   *
   * :return: The action definition.
   */
  static listProductsAction() {
    return {
      name: "list_products",
      description: "List the four products with what each one contains, what it may contain from the kitchen's shared trays, its storage and shelf life, its price per box and whether the recipe itself is nut free. It reads nothing from the page and changes nothing. Call it for a question about the range, or to compare products for a visitor with an allergy.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.listProducts,
    };
  }

  /**
   * List the products.
   *
   * :return: The products.
   */
  static listProducts() {
    return App.page.listProducts();
  }

  /**
   * The read that describes one product.
   *
   * :return: The action definition.
   */
  static lookUpProductAction() {
    return {
      name: "look_up_product",
      description: "Describe one product in full: its ingredients, the allergens it declares, what it may contain from shared trays and why, its storage, shelf life, price, box size and the process steps it goes through. Changes nothing. Call it whenever a visitor asks about one product, and call it again in a turn where the answer depends on the recipe.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {
          productId: SiteActions.productField("Product id from website_list_products or website_get_kitchen_state."),
        },
        required: ["productId"],
        additionalProperties: false,
      },
      execute: SiteActions.lookUpProduct,
    };
  }

  /**
   * Describe one product.
   *
   * :param args: The validated arguments with productId.
   * :return: The declaration, or ok false with the kitchen's reason.
   */
  static lookUpProduct(args) {
    return App.page.lookUpProduct(args);
  }

  /**
   * The write that records a temperature reading.
   *
   * :return: The action definition.
   */
  static logTemperatureAction() {
    return {
      name: "log_temperature",
      description: "Record one temperature reading in this tab's log, against one station's limit. A reading outside the limit is recorded as a deviation and the result carries the kitchen's corrective action: tell the visitor that action. Refuses a station that does not exist, a reading that is not a number, a reading outside -40 to 250 °C, or a time that is not HH:MM. Call it only when the visitor asks you to log a reading, and only with the station, the reading and the time they gave.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {
          stationId: {
            type: "string",
            enum: SiteActions.stationIds(),
            description: "Station id from website_get_kitchen_state.",
          },
          celsius: {
            type: "number",
            minimum: -100,
            maximum: 400,
            description: "The reading in degrees Celsius, as the visitor gave it.",
          },
          at: {
            type: "string",
            maxLength: 5,
            description: 'The time the reading was taken today, as HH:MM in 24-hour form, such as "09:20".',
          },
        },
        required: ["stationId", "celsius", "at"],
        additionalProperties: false,
      },
      execute: SiteActions.logTemperature,
    };
  }

  /**
   * Record a reading through the page's own log.
   *
   * :param args: The validated arguments.
   * :return: The reading, or ok false with the kitchen's reason.
   */
  static logTemperature(args) {
    return App.page.logReading(args);
  }

  /**
   * The write that removes a reading.
   *
   * :return: The action definition.
   */
  static deleteTemperatureEntryAction() {
    return {
      name: "delete_temperature_entry",
      description: "Remove one reading from this tab's log, for a reading typed at the wrong station or with a wrong digit. Returns the reading it removed. Call it only when the visitor asks to remove a reading, and read website_get_kitchen_state first to get its id.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {
          entryId: {
            type: "string",
            maxLength: 40,
            description: "Reading id from the log in website_get_kitchen_state.",
          },
        },
        required: ["entryId"],
        additionalProperties: false,
      },
      execute: SiteActions.deleteTemperatureEntry,
    };
  }

  /**
   * Remove a reading.
   *
   * :param args: The validated arguments with entryId.
   * :return: The removed reading, or ok false with the kitchen's reason.
   */
  static deleteTemperatureEntry(args) {
    return App.page.removeReading(args);
  }

  /**
   * The write that builds a safety plan.
   *
   * :return: The action definition.
   */
  static buildSafetyPlanAction() {
    return {
      name: "build_safety_plan",
      description: "Build the food safety plan for one product from the kitchen's own step catalogue and open it on the page: each step, its hazard, control, critical limit, monitoring, corrective action and record, plus the allergens it declares. It refuses a product that does not exist, and a sixth open plan. Call it only when the visitor asks for a plan, a hazard analysis or the critical limits of a product.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {
          productId: SiteActions.productField("Product id from website_list_products."),
        },
        required: ["productId"],
        additionalProperties: false,
      },
      execute: SiteActions.buildSafetyPlan,
    };
  }

  /**
   * Build a plan through the page.
   *
   * :param args: The validated arguments with productId.
   * :return: The plan, or ok false with the kitchen's reason.
   */
  static buildSafetyPlan(args) {
    return App.page.buildSafetyPlan(args);
  }

  /**
   * The write that closes a plan.
   *
   * :return: The action definition.
   */
  static deletePlanAction() {
    return {
      name: "delete_plan",
      description: "Close one open safety plan in this tab. The kitchen's step catalogue is unchanged, so the plan can be built again. Call it only when the visitor asks to close a plan, and read website_get_kitchen_state first to get its id.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {
          planId: {
            type: "string",
            maxLength: 40,
            description: "Plan id from the open plans in website_get_kitchen_state.",
          },
        },
        required: ["planId"],
        additionalProperties: false,
      },
      execute: SiteActions.deletePlan,
    };
  }

  /**
   * Close a plan.
   *
   * :param args: The validated arguments with planId.
   * :return: The closed plan, or ok false with the kitchen's reason.
   */
  static deletePlan(args) {
    return App.page.deletePlan(args);
  }

  /**
   * The read that returns a plan as Markdown.
   *
   * :return: The action definition.
   */
  static exportPlanAction() {
    return {
      name: "export_safety_plan",
      description: "Return one open safety plan as Markdown text, with a suggested file name, ready to print or to hand to an inspector. It changes nothing and opens no plan: build the plan first. Leave planId out for the newest open plan.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {
          planId: {
            type: "string",
            maxLength: 40,
            description: "Plan id from website_get_kitchen_state. Leave it out for the newest open plan.",
          },
        },
        additionalProperties: false,
      },
      execute: SiteActions.exportPlan,
    };
  }

  /**
   * Return a plan as Markdown.
   *
   * :param args: The validated arguments, which may name a plan.
   * :return: The Markdown, or ok false with the kitchen's reason.
   */
  static exportPlan(args) {
    return App.page.exportPlan(args);
  }

  /**
   * The order request, which the visitor must confirm.
   *
   * :return: The action definition.
   */
  static requestQuoteAction() {
    return {
      name: "request_quote",
      description: "Record a shop order request and give it a reference. It needs the product, the number of boxes (1 to 200), the shop's name, a phone or email, and the date the shop needs the order, which must be at least two days from today. Ask for anything missing first. In the turn you call it, call website_get_kitchen_state and wait for its result: you need today's date for the notice rule, and results from earlier turns are not kept. The browser asks the visitor to confirm. This is a demonstration site: the request is recorded in this tab and nothing is emailed.",
      // "irreversible" makes the runtime open the confirmation dialog before execute runs.
      effect: "irreversible",
      inputSchema: {
        type: "object",
        properties: {
          productId: SiteActions.productField("Product id from website_list_products."),
          boxes: {
            type: "integer",
            minimum: 0,
            maximum: 500,
            description: "How many boxes the shop wants. The kitchen takes 1 to 200 in one order.",
          },
          shopName: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "The name the shop trades under, as the visitor gave it.",
          },
          contact: {
            type: "string",
            minLength: 1,
            maxLength: 120,
            description: "The shop's phone number or email address, as the visitor gave it.",
          },
          neededBy: {
            type: "string",
            format: "date",
            description: "The date the shop needs the order, YYYY-MM-DD, at least two days after today's date in website_get_kitchen_state.",
          },
          note: {
            type: "string",
            maxLength: 300,
            description: "Anything the visitor wants the kitchen to know. Optional.",
          },
        },
        required: ["productId", "boxes", "shopName", "contact", "neededBy"],
        additionalProperties: false,
      },
      execute: SiteActions.requestQuote,
    };
  }

  /**
   * Record the order through the same check the page's own form uses.
   *
   * :param args: The validated, visitor-confirmed arguments.
   * :return: The reference and the order, or {ok: false, reason} when the kitchen refuses it.
   * :raises Error: Only on an unexpected failure; the runtime then reports "unknown".
   */
  static requestQuote(args) {
    return App.page.placeOrder(args);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
