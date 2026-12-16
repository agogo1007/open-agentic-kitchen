// The actions this site shares with other agent websites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. Only the names in the manifest's "actions.agentTools" reach a partner's agents.
//
// Both reads return only what this site's public page already shows: the products, their
// ingredients, their declared allergens, their storage, shelf life and price. Nothing
// personal, and nothing that belongs to one visitor.
import { Safety } from "../js/safety.js";

/**
 * Shares this kitchen's allergen declarations with the agent websites that call it.
 *
 * A partner's agent calls these from the partner's page. Each read runs here, in a hidden
 * frame on this site's origin, with this site's own code. Nothing here can see the page,
 * the temperature log or an order request.
 */
class BridgeActions {
  /**
   * Every site on the web. Both reads return only facts the public page shows, so any
   * agent website may ask for them.
   */
  static EVERY_SITE = ["*"];

  /**
   * Register the shared reads.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.listProductsAction());
    actions.register(BridgeActions.lookUpProductAction());
  }

  /**
   * Describe the shared read of the product list.
   *
   * :return: The action definition.
   */
  static listProductsAction() {
    return {
      // The page's own action has the same name and input, so the network's instructions
      // fit both.
      name: "list_products",
      description: "List the kitchen's four products with the allergens each one declares, what it may contain from the kitchen's shared trays, its storage, shelf life, price per box and whether the recipe itself is nut free. These are the same facts the public page shows. Changes nothing. Call it to compare products for a visitor with an allergy.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.listProducts,
    };
  }

  /**
   * List the products.
   *
   * :return: The products.
   */
  static listProducts() {
    return { ok: true, products: Safety.catalog() };
  }

  /**
   * Describe the shared read of one product.
   *
   * :return: The action definition.
   */
  static lookUpProductAction() {
    return {
      name: "look_up_product",
      description: "Describe one product in full: its ingredients, the allergens it declares, what it may contain from shared trays and why, its storage, shelf life, price and box size. These are the same facts the public page shows. Changes nothing. Call it when a visitor asks about one product, and ask for the id from website_list_products.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {
          productId: {
            type: "string",
            enum: Safety.productIds(),
            description: "Product id from website_list_products.",
          },
        },
        required: ["productId"],
        additionalProperties: false,
      },
      execute: BridgeActions.lookUpProduct,
    };
  }

  /**
   * Describe one product.
   *
   * :param args: The validated arguments with productId.
   * :return: The declaration, or ok false with the kitchen's reason.
   */
  static lookUpProduct(args) {
    return Safety.declaration(args.productId);
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
