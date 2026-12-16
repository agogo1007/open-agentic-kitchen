// Souq El Beit's shelf: what the shop stocks today, which kitchen made it, and how the
// shop answers an allergen question.
//
// The shop does not copy its suppliers' allergen declarations onto this page. For a
// kitchen that publishes an agent network, the shop's assistant asks that kitchen, in the
// visitor's browser, and the answer comes from the kitchen's own records. Only the two
// kitchens with no agent network are described here by the shop itself.

export const SHOP = {
  name: "Souq El Beit",
  nameAr: "سوق البيت",
  kind: "A small dessert shop in Mansoura",
  city: "Mansoura, Egypt",
  hours: "Every day, 10:00-22:00.",
  pickup: "Pickup from the counter in Mansoura, El-Gomhoria Street.",
  note: "Demonstration site for the Open Agentic Web Challenge. No money is taken here.",
};

// The kitchen whose agent network this site asks. tools/set-partner.mjs writes this line
// from partner.json, together with the network URL in souq.hocon and the origin in
// agent-manifest.json.
export const PARTNER = {"label":"Beit Salama kitchen","pageUrl":"https://agogo1007.github.io/open-agentic-kitchen/salama/","networkUrl":"https://agogo1007.github.io/open-agentic-kitchen/salama/beitsalama"};

// The shop's own words for a product whose declaration it does not hold.
export const ASK_SUPPLIER = "The shop does not copy this kitchen's declaration: ask the kitchen's own agent for it.";

export const SHELF = [
  {
    id: "basbousa_almond",
    name: "Basbousa with almonds",
    nameAr: "بسبوسة باللوز",
    supplier: "Beit Salama",
    supplierProductId: "basbousa_almond",
    supplierKind: "agent",
    price: 135,
    unit: "box of 12 pieces",
    stock: 6,
    storage: "Ambient, dry, in a closed box.",
    note: "Arrives on Sundays and Wednesdays.",
    contains: null,
    mayContain: null,
  },
  {
    id: "ghraybeh_rose",
    name: "Rose ghraybeh",
    nameAr: "غريبة بالورد",
    supplier: "Beit Salama",
    supplierProductId: "ghraybeh_rose",
    supplierKind: "agent",
    price: 115,
    unit: "box of 16 pieces",
    stock: 4,
    storage: "Ambient, dry, in a closed box.",
    note: "Arrives on Sundays and Wednesdays.",
    contains: null,
    mayContain: null,
  },
  {
    id: "honey_cake",
    name: "Walnut honey cake",
    nameAr: "كيك العسل بالجوز",
    supplier: "Om Khaled kitchen",
    supplierProductId: "honey_cake",
    supplierKind: "label",
    price: 160,
    unit: "one cake, 8 slices",
    stock: 2,
    storage: "Ambient for 3 days, refrigerated for 7.",
    note: "The shop holds this kitchen's declaration on paper.",
    contains: ["Gluten (wheat)", "Milk", "Tree nuts", "Eggs"],
    mayContain: ["Sesame"],
  },
  {
    id: "rice_pudding",
    name: "Rice pudding",
    nameAr: "رز بلبن",
    supplier: "Hoda's kitchen",
    supplierProductId: "rice_pudding",
    supplierKind: "label",
    price: 60,
    unit: "one bowl",
    stock: 0,
    storage: "Refrigerated, 0-5 °C, eaten the same day.",
    note: "Sold out today.",
    contains: ["Milk", "Rice"],
    mayContain: [],
  },
];
