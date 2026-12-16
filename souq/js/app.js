// The Souq El Beit page: the shelf, the visitor's list, and the read the assistant uses.
// One page object, so the shop's own buttons and the assistant run the same functions.

import { ASK_SUPPLIER, PARTNER, SHELF, SHOP } from "./data.js";

/**
 * The shop page: what is on the shelf today and the visitor's own list.
 */
export class ShopPage {
  /**
   * Create the page object with an empty list.
   *
   * :param doc: The document to read and write, which the tests replace with a stand-in.
   */
  constructor(doc) {
    this.doc = doc;
    this.state = {
      list: [],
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
    return new ShopPage(doc);
  }

  /**
   * Find the page's elements, fill the shelf and wire the buttons.
   */
  start() {
    this.refs = {
      shelfGrid: this.doc.querySelector("#shelf-grid"),
      shelfBody: this.doc.querySelector("#shelf-body"),
      listBody: this.doc.querySelector("#list-body"),
      listMessage: this.doc.querySelector("#list-message"),
      listEmpty: this.doc.querySelector("#list-empty"),
      counterNote: this.doc.querySelector("#counter-note"),
    };
    this.renderShelf();
    this.renderList();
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
   * Read the shelf and the visitor's list as plain data. It changes nothing.
   *
   * :return: The shop, the shelf, the list, the supplier to ask and the page's facts.
   */
  readState() {
    const shelf = [];
    for (const item of SHELF) {
      shelf.push({
        id: item.id,
        name: item.name,
        nameAr: item.nameAr,
        supplier: item.supplier,
        supplierProductId: item.supplierProductId,
        supplierKind: item.supplierKind,
        price: `EGP ${item.price}`,
        priceEgp: item.price,
        unit: item.unit,
        stock: item.stock,
        inStock: item.stock > 0,
        storage: item.storage,
        note: item.note,
        contains: item.contains,
        mayContain: item.mayContain,
        declaration: item.supplierKind === "agent" ? ASK_SUPPLIER : "Held by the shop, on the label.",
      });
    }
    const list = [];
    for (const entry of this.state.list) {
      list.push({ ...entry });
    }
    return {
      shop: {
        name: SHOP.name,
        nameAr: SHOP.nameAr,
        kind: SHOP.kind,
        city: SHOP.city,
        hours: SHOP.hours,
        pickup: SHOP.pickup,
        note: SHOP.note,
      },
      today: new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }),
      shelf: shelf,
      list: list,
      suppliers: [
        {
          name: PARTNER.label,
          kind: "agent",
          pageUrl: PARTNER.pageUrl,
          networkUrl: PARTNER.networkUrl,
          askAbout: "Its own products on this shelf: basbousa_almond and ghraybeh_rose. It declares the allergens, what may be there from shared trays, storage and shelf life.",
        },
        {
          name: "Om Khaled kitchen",
          kind: "label",
          pageUrl: "",
          networkUrl: "",
          askAbout: "Nothing: the shop holds this kitchen's declaration on paper, and it is on the product card.",
        },
        {
          name: "Hoda's kitchen",
          kind: "label",
          pageUrl: "",
          networkUrl: "",
          askAbout: "Nothing: the shop holds this kitchen's declaration on paper, and it is on the product card.",
        },
      ],
      pageNotes: {
        counter: this.refs.counterNote ? this.refs.counterNote.textContent : "",
      },
      limits: {
        maxListItems: 20,
        maxBoxesPerItem: 6,
      },
    };
  }

  /**
   * Add a product to the visitor's list, or raise the count of one already there.
   *
   * :param args: productId and quantity.
   * :return: {ok: true, entry, list} or {ok: false, reason, field}.
   */
  addToList(args) {
    const item = SHELF.find((entry) => entry.id === args.productId);
    if (!item) {
      const ids = SHELF.map((entry) => `${entry.id} (${entry.name})`).join(", ");
      return { ok: false, reason: `Nothing on the shelf has the id "${args.productId}". The shelf has: ${ids}.`, field: "productId" };
    }
    const quantity = Number(args.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      return { ok: false, reason: "The quantity has to be a whole number of items, one or more.", field: "quantity" };
    }
    if (quantity > 6) {
      return { ok: false, reason: "The shop keeps at most 6 of one item on a list. Ask for a smaller number, or come to the counter.", field: "quantity" };
    }
    if (item.stock === 0) {
      return { ok: false, reason: `${item.name} is sold out today. Ask about it another day.`, field: "productId" };
    }
    const existing = this.state.list.find((entry) => entry.productId === item.id);
    if (existing) {
      const wanted = existing.quantity + quantity;
      if (wanted > item.stock) {
        return { ok: false, reason: `The shop has ${item.stock} of ${item.name} today, and the list already holds ${existing.quantity}.`, field: "quantity" };
      }
      existing.quantity = wanted;
      this.renderList();
      return { ok: true, entry: { ...existing }, list: this.listCopy() };
    }
    if (this.state.list.length >= 20) {
      return { ok: false, reason: "The list is full. Remove something first.", field: "productId" };
    }
    if (quantity > item.stock) {
      return { ok: false, reason: `The shop has ${item.stock} of ${item.name} today.`, field: "quantity" };
    }
    this.state.counter += 1;
    const entry = {
      id: `list-${this.state.counter}`,
      productId: item.id,
      name: item.name,
      quantity: quantity,
      price: `EGP ${item.price}`,
      total: `EGP ${item.price * quantity}`,
    };
    this.state.list.push(entry);
    this.renderList();
    return { ok: true, entry: { ...entry }, list: this.listCopy() };
  }

  /**
   * Remove one line from the visitor's list.
   *
   * :param args: entryId.
   * :return: {ok: true, removed, list} or {ok: false, reason, field}.
   */
  removeFromList(args) {
    const index = this.state.list.findIndex((entry) => entry.id === args.entryId);
    if (index === -1) {
      const ids = this.state.list.map((entry) => entry.id).join(", ");
      return { ok: false, reason: `The list has no line with the id "${args.entryId}". The lines are: ${ids || "none"}.`, field: "entryId" };
    }
    const removed = this.state.list.splice(index, 1)[0];
    this.renderList();
    return { ok: true, removed: { ...removed }, list: this.listCopy() };
  }

  /**
   * A copy of the visitor's list.
   *
   * :return: The lines.
   */
  listCopy() {
    const list = [];
    for (const entry of this.state.list) {
      list.push({ ...entry });
    }
    return list;
  }

  /**
   * Fill the shelf cards and the shelf table from the shop's records.
   */
  renderShelf() {
    const grid = this.refs.shelfGrid;
    if (grid) {
      grid.replaceChildren();
      for (const item of SHELF) {
        const card = this.doc.createElement("article");
        card.setAttribute("class", "card product");
        const heading = this.doc.createElement("h3");
        heading.textContent = `${item.name} · ${item.nameAr}`;
        const supplier = this.doc.createElement("p");
        supplier.setAttribute("class", "muted");
        supplier.textContent = `From ${item.supplier}`;
        const price = this.doc.createElement("p");
        price.textContent = `EGP ${item.price} · ${item.unit}`;
        const stock = this.doc.createElement("p");
        stock.setAttribute("class", item.stock > 0 ? "stock" : "stock out");
        stock.textContent = item.stock > 0 ? `${item.stock} on the shelf` : "Sold out today";
        const declaration = this.doc.createElement("p");
        declaration.textContent = item.supplierKind === "agent"
          ? "Allergens: ask this kitchen's own agent in the chat below. The shop does not copy a supplier's declaration."
          : `Allergens: contains ${item.contains.join(", ")}${item.mayContain.length ? `; may contain ${item.mayContain.join(", ")}` : ""}.`;
        card.append(heading, supplier, price, stock, declaration);
        grid.append(card);
      }
    }
    const body = this.refs.shelfBody;
    if (body) {
      body.replaceChildren();
      for (const item of SHELF) {
        const row = this.doc.createElement("tr");
        for (const value of [item.name, item.supplier, `EGP ${item.price}`, String(item.stock), item.storage]) {
          const cell = this.doc.createElement("td");
          cell.textContent = value;
          row.append(cell);
        }
        body.append(row);
      }
    }
  }

  /**
   * Show the visitor's list, with a button to remove each line.
   */
  renderList() {
    const body = this.refs.listBody;
    if (!body) {
      return;
    }
    body.replaceChildren();
    for (const entry of this.state.list) {
      const row = this.doc.createElement("tr");
      const name = this.doc.createElement("td");
      name.textContent = entry.name;
      const quantity = this.doc.createElement("td");
      quantity.textContent = String(entry.quantity);
      const total = this.doc.createElement("td");
      total.textContent = entry.total;
      const action = this.doc.createElement("td");
      const remove = this.doc.createElement("button");
      remove.setAttribute("type", "button");
      remove.setAttribute("class", "link-button");
      remove.textContent = "Remove";
      remove.addEventListener("click", () => {
        const result = this.removeFromList({ entryId: entry.id });
        this.showMessage(this.refs.listMessage, result.ok ? "Removed." : result.reason);
      });
      action.append(remove);
      row.append(name, quantity, total, action);
      body.append(row);
    }
    if (this.refs.listEmpty) {
      this.refs.listEmpty.hidden = this.state.list.length > 0;
    }
  }
}

// site-actions.js and site.js read the page object from here.
export const App = {
  page: null,
};

// Start the page in a browser. Node tests import this file and build their own page.
if (typeof document !== "undefined") {
  App.page = ShopPage.create(document);
  App.page.start();
}
