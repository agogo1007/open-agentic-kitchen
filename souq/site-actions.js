// Registers the shop's operations with the agent runtime. Only the names in the
// manifest's actions.agentTools become model tools, called website_<name>.
import { App } from "./js/app.js";
import { SHELF } from "./js/data.js";

/**
 * Describes the shop's operations as actions the agents can call.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.addToListAction());
    actions.register(SiteActions.removeFromListAction());
  }

  /**
   * The product ids on the shelf, for an enum.
   *
   * :return: The ids.
   */
  static productIds() {
    const ids = [];
    for (const item of SHELF) {
      ids.push(item.id);
    }
    return ids;
  }

  /**
   * The read that returns the shelf and the visitor's list.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_market_state",
      description: "Read the shop, the shelf (each product, its kitchen, price, stock, storage and the declaration the shop holds), the visitor's list, and the suppliers to ask. A product from a kitchen with an agent network has no declaration here: its contains and mayContain are null and its declaration field says to ask that kitchen. Changes nothing. Call it in each turn that needs the shelf or the list.",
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
   * Return a fresh copy of the shelf and the list.
   *
   * :return: The state as plain JSON data.
   */
  static readState() {
    return App.page.readState();
  }

  /**
   * The write that adds to the visitor's list.
   *
   * :return: The action definition.
   */
  static addToListAction() {
    return {
      name: "add_to_list",
      description: "Put a product from the shelf on the visitor's list, or raise the number of one already there. The shop refuses an unknown product, a sold-out product, a quantity above 6, and more than the shop has on the shelf. Changes the page at once; the visitor can remove a line on the page. Call it only when the visitor asks to add something.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {
          productId: {
            type: "string",
            enum: SiteActions.productIds(),
            description: "Product id from website_get_market_state.",
          },
          quantity: {
            type: "integer",
            minimum: 0,
            maximum: 50,
            description: "How many the visitor wants. The shop keeps at most 6 of one item on a list.",
          },
        },
        required: ["productId", "quantity"],
        additionalProperties: false,
      },
      execute: SiteActions.addToList,
    };
  }

  /**
   * Add to the list through the page's own function.
   *
   * :param args: The validated arguments.
   * :return: The line, or ok false with the shop's reason.
   */
  static addToList(args) {
    return App.page.addToList(args);
  }

  /**
   * The write that removes a line.
   *
   * :return: The action definition.
   */
  static removeFromListAction() {
    return {
      name: "remove_from_list",
      description: "Remove one line from the visitor's list. Returns the line it removed. Call it only when the visitor asks to take something off, and read website_get_market_state first to get the line's id.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {
          entryId: {
            type: "string",
            maxLength: 40,
            description: "Line id from the list in website_get_market_state.",
          },
        },
        required: ["entryId"],
        additionalProperties: false,
      },
      execute: SiteActions.removeFromList,
    };
  }

  /**
   * Remove a line through the page's own function.
   *
   * :param args: The validated arguments with entryId.
   * :return: The removed line, or ok false with the shop's reason.
   */
  static removeFromList(args) {
    return App.page.removeFromList(args);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
