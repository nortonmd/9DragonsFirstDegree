// Single source of truth for the curriculum tree.
// Training methods identify practice recorded in earlier versions of the tracker.

const BELT_ORDER = ["white", "gold", "purple", "black"];

const TRAINING_METHODS = [
  { id: "air", name: "Air" },
  { id: "bob", name: "BOB" },
  { id: "woodenMan", name: "Wooden Man" },
];

const WEAPON_FORM_PRACTICE = [{ id: "practiced", name: "Practiced" }];

const STRIPES_PER_BELT = { white: 3, gold: 3, purple: 4 };

const CURRICULUM = {
  guest: {
    id: "guest",
    name: "Guest Program",
    categories: [
      // Retain the White Belt item IDs for historical practice records.
      {
        id: "fundamentals",
        name: "Fundamentals",
        items: [
          {
            id: "white.fists",
            name: "Hand Attacks",
            legacyMethods: TRAINING_METHODS,
            techniques: [
              { id: "arrowFist", name: "Arrow Fist" },
              { id: "backFist", name: "Back Fist" },
              { id: "smashingFist", name: "Smashing Fist" },
              { id: "splittingFist", name: "Splitting Fist" },
              { id: "drillingFist", name: "Drilling Fist" },
            ],
          },
          {
            id: "white.kicks",
            name: "Kicks",
            legacyMethods: TRAINING_METHODS,
            techniques: [
              { id: "frontSnapKick", name: "Front Snap Kick" },
              { id: "sideKick", name: "Side Kick" },
              { id: "sideThrustKick", name: "Side Thrust Kick" },
              { id: "inwardFanKick", name: "Inward Fan Kick" },
              { id: "outwardFanKick", name: "Outward Fan Kick" },
            ],
          },
          {
            id: "guest.stances",
            name: "Stances",
            techniques: [
              { id: "horse", name: "Horse" },
              { id: "frontBow", name: "Front Bow" },
              { id: "balance", name: "Balance" },
              { id: "cat", name: "Cat" },
              { id: "twisted", name: "Twisted" },
            ],
          },
        ],
      },
    ],
  },
  belts: [
    {
      id: "white",
      name: "White Belt",
      order: 1,
      attendance: "Come as often as you like to beginner classes.",
      categories: [
        {
          id: "hunggar",
          name: "Hung Gar Tiger & Crane",
          items: [
            { id: "white.hunggar.poisonhands", name: "Section 1: Poison Hands" },
            { id: "white.hunggar.ironbody", name: "Section 2: Iron Body" },
          ],
        },
      ],
    },
    {
      id: "gold",
      name: "Gold Belt",
      order: 2,
      attendance: "Beginner and Intermediate classes.",
      categories: [
        {
          id: "hunggar",
          name: "Hung Gar Tiger & Crane",
          items: [
            { id: "gold.hunggar.leopard", name: "Section 3: Leopard" },
            { id: "gold.hunggar.snake", name: "Section 4: Snake" },
            { id: "gold.exotic.fiveanimal", name: "5 Animal Combination" },
          ],
        },
      ],
    },
    {
      id: "purple",
      name: "Purple Belt",
      order: 3,
      attendance: "Beginner, Intermediate, and Advanced classes.",
      categories: [
        {
          id: "hunggar",
          name: "Hung Gar Tiger & Crane",
          items: [
            // Keep the original ID for saved practice records.
            { id: "gold.hunggar.tiger", name: "Section 5: Tiger" },
            { id: "purple.hunggar.crane", name: "Section 6: Crane and Drunken Style" },
            { id: "purple.hunggar.dragon", name: "Section 7: Dragon" },
          ],
          legacyItems: [
            { id: "purple.hunggar.drunken", name: "Drunken Style" },
          ],
        },
      ],
    },
    {
      id: "black",
      name: "Black Belt",
      order: 4,
      categories: [],
    },
  ],
  crossCutting: {
    id: "cross",
    formsByBelt: {
      white: { "cross.weapons.nandao": "Nan Dao Sword (Run 1)" },
      gold: {
        "cross.weapons.nandao": "Nan Dao Sword (Run 2)",
        "cross.weapons.fifthbrotherstaff": "5th Brother Staff (Runs 1 through 5)",
      },
      purple: {
        "cross.exotic.fujaopai": "Fu Jao Pai (Black Tiger Claw)",
        "cross.weapons.nandao": "Nan Dao Sword (Runs 3 and 4)",
        "cross.weapons.fifthbrotherstaff": "5th Brother Staff (Runs 6 through 10)",
      },
    },
    categories: [
      {
        id: "exotic",
        name: "Exotic Forms",
        items: [
          // The original ID keeps saved practice and graduation snapshots readable.
          { id: "gold.exotic.fiveanimal", name: "Five Animal Combination" },
          { id: "cross.exotic.fujaopai", name: "Fu Jao Pai (Black Tiger Claw)" },
        ],
      },
      {
        id: "weapons",
        name: "Weapons",
        items: [
          { id: "cross.weapons.nandao", name: "Nan Dao Sword", methods: WEAPON_FORM_PRACTICE },
          { id: "cross.weapons.fifthbrotherstaff", name: "Fifth Brother Staff", methods: WEAPON_FORM_PRACTICE },
        ],
      },
    ],
  },
  trainingMethods: TRAINING_METHODS,
  stripesPerBelt: STRIPES_PER_BELT,
};

function getBeltById(beltId) {
  return CURRICULUM.belts.find((b) => b.id === beltId);
}

function getAllItems() {
  const items = [];
  [CURRICULUM.guest, ...CURRICULUM.belts].forEach((belt) => {
    belt.categories.forEach((category) => {
      [...category.items, ...(category.legacyItems ?? [])].forEach((item) => {
        items.push({ ...item, beltId: belt.id, categoryId: category.id });
      });
    });
  });
  CURRICULUM.crossCutting.categories.forEach((category) => {
    category.items.forEach((item) => {
      // Shared forms already listed under a belt use the same practice record.
      if (items.some(existing => existing.id === item.id)) return;
      items.push({ ...item, beltId: CURRICULUM.crossCutting.id, categoryId: category.id });
    });
  });
  return items;
}

function getItemsForBelt(beltId) {
  const belt = getBeltById(beltId);
  if (!belt) return [];
  const items = [];
  belt.categories.forEach((category) => {
    category.items.forEach((item) => {
      items.push({ ...item, categoryId: category.id, categoryName: category.name });
    });
  });
  return items;
}

function sharedFormsForBelt(id) {
  const { categories, formsByBelt } = CURRICULUM.crossCutting;
  const forms = formsByBelt[id];
  if (!forms) return categories;
  return categories.map(category => ({
    ...category,
    items: category.items
      .filter(item => forms[item.id])
      .map(item => ({ ...item, name: forms[item.id] })),
  })).filter(category => category.items.length);
}
