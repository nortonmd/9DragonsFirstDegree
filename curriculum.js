// Single source of truth for the curriculum tree.
// Training methods identify practice recorded in earlier versions of the tracker.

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
      attendance: "Come as often as you like to beginner classes.",
      categories: [
        {
          id: "fundamentals",
          name: "Fundamentals",
          items: [
            {
              id: "white.fists",
              name: "Punches",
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
      attendance: "Beginner and Intermediate classes.",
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
  CURRICULUM.belts.forEach((belt) => {
    belt.categories.forEach((category) => {
      [...category.items, ...(category.legacyItems ?? [])].forEach((item) => {
        items.push({ ...item, beltId: belt.id, categoryId: category.id });
      });
    });
  });
  CURRICULUM.crossCutting.categories.forEach((category) => {
    category.items.forEach((item) => {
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
