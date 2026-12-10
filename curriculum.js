// Single source of truth for the curriculum tree.
// Belt items use the default training methods unless the curriculum specifies others.

const BELT_ORDER = ["white", "gold", "purple", "black"];

const TRAINING_METHODS = [
  { id: "air", name: "Air" },
  { id: "bob", name: "BOB" },
  { id: "woodenMan", name: "Wooden Man" },
];

const WEAPON_FORM_PRACTICE = [{ id: "practiced", name: "Practiced" }];

const STRIPES_PER_BELT = 3;

const CURRICULUM = {
  belts: [
    {
      id: "white",
      name: "White Belt",
      order: 1,
      categories: [
        {
          id: "fundamentals",
          name: "Fundamentals",
          items: [
            {
              id: "white.fists",
              name: "Fundamental Fists",
              legacyMethods: TRAINING_METHODS,
              methods: [
                { id: "arrowFist", name: "Arrow Fist" },
                { id: "backFist", name: "Back Fist" },
                { id: "smashingFist", name: "Smashing Fist" },
                { id: "splittingFist", name: "Splitting Fist" },
                { id: "drillingFist", name: "Drilling Fist" },
              ],
            },
            {
              id: "white.kicks",
              name: "Fundamental Kicks",
              legacyMethods: TRAINING_METHODS,
              methods: [
                { id: "frontSnapKick", name: "Front Snap Kick" },
                { id: "sideKick", name: "Side Kick" },
                { id: "sideThrustKick", name: "Side Thrust Kick" },
                { id: "inwardFanKick", name: "Inward Fan Kick" },
                { id: "outwardFanKick", name: "Outward Fan Kick" },
              ],
            },
          ],
        },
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
      categories: [
        {
          id: "hunggar",
          name: "Hung Gar Tiger & Crane",
          items: [
            { id: "gold.hunggar.leopard", name: "Section 3: Leopard" },
            { id: "gold.hunggar.snake", name: "Section 4: Snake" },
            { id: "gold.hunggar.tiger", name: "Section 5: Tiger" },
          ],
        },
        {
          id: "exotic",
          name: "Exotic Forms",
          items: [
            {
              id: "gold.exotic.fiveanimal",
              name: "Five Animal Combination",
            },
          ],
        },
      ],
    },
    {
      id: "purple",
      name: "Purple Belt",
      order: 3,
      categories: [
        {
          id: "hunggar",
          name: "Hung Gar Tiger & Crane",
          items: [
            { id: "purple.hunggar.crane", name: "Section 6: Crane" },
            { id: "purple.hunggar.dragon", name: "Section 7: Dragon" },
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
    name: "Weapons & Exotic Forms",
    note: "Taught across White, Gold, and Purple Belt — not tied to one specific belt.",
    items: [
      { id: "cross.weapons.nandao", name: "Nan Dao Sword Form", methods: WEAPON_FORM_PRACTICE },
      { id: "cross.weapons.fifthbrotherstaff", name: "Fifth Brother Staff Form", methods: WEAPON_FORM_PRACTICE },
      { id: "cross.exotic.fujaopai", name: "Fu Jao Pai (Black Tiger Form)" },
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
  CURRICULUM.belts.forEach((belt) => {
    belt.categories.forEach((category) => {
      category.items.forEach((item) => {
        items.push({ ...item, beltId: belt.id, categoryId: category.id });
      });
    });
  });
  CURRICULUM.crossCutting.items.forEach((item) => {
    items.push({ ...item, beltId: "cross", categoryId: "cross" });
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
