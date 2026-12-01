import { MenuItem, LoyaltyReward, MenuCategory, CategoryType } from "../types";

export const MODERN_PIZZA_CATEGORY_ID = "pizzas_napoletanas";
export const MODERN_PIZZA_CATEGORY_LABEL = "Pizzas Napoletanas";

export const DEFAULT_MENU_CATEGORIES: MenuCategory[] = [
  { id: "entrada", label: "Entradas", icon: "🥗" },
  { id: "pizzas_napoletanas", label: "Pizzas Napoletanas", icon: "🍕" },
  { id: "dolci", label: "Sobremesas", icon: "🍰" },
  { id: "bevande", label: "Bebidas", icon: "🍷" }
];

export function normalizeMenuItemCategory(category?: string): CategoryType {
  const raw = String(category || "").trim().toLowerCase();
  if (
    !raw ||
    raw === "tradizionali" ||
    raw === "speciali" ||
    raw === "pizzas tradicionais" ||
    raw === "pizzas especiais" ||
    raw === "napolitane_moderne" ||
    raw === "pizzas napolitanas moderna" ||
    raw === "pizzas napolitanas modernas" ||
    raw === "pizzas_napoletanas" ||
    raw === "pizzas napoletanas"
  ) {
    return "pizzas_napoletanas";
  }
  return category as CategoryType;
}

export function getMenuCategorySortOrder(category?: string): number {
  const normalized = String(normalizeMenuItemCategory(category) || "").trim().toLowerCase();
  switch (normalized) {
    case "entrada":
    case "antipasti":
      return 0; // Primeiro: Entradas
    case "pizzas_napoletanas":
    case "napolitane_moderne":
    case "tradizionali":
    case "speciali":
      return 1; // Depois: Pizzas
    case "dolci":
      return 2; // Sobremesas antes das bebidas
    case "bevande":
    case "bebidas_sem_alcool":
    case "cervejas":
      return 3; // Na sequência: Bebidas
    default:
      return 4;
  }
}

export function sortMenuItemsByCategory(items: MenuItem[]): MenuItem[] {
  if (!Array.isArray(items)) return [];
  return [...items].sort((a, b) => {
    const orderA = getMenuCategorySortOrder(a.category);
    const orderB = getMenuCategorySortOrder(b.category);
    if (orderA !== orderB) return orderA - orderB;
    return String(a.name || "").localeCompare(String(b.name || ""), "pt-BR");
  });
}

export function normalizeMenuItems(items: MenuItem[]): MenuItem[] {
  if (!Array.isArray(items)) return [];
  return items.map((item) => ({
    ...item,
    category: normalizeMenuItemCategory(item.category)
  }));
}

export function normalizeMenuCategories(categories: MenuCategory[]): MenuCategory[] {
  if (!Array.isArray(categories) || categories.length === 0) {
    return DEFAULT_MENU_CATEGORIES;
  }

  const normalized: MenuCategory[] = [];
  let hasPizzasNapoletanas = false;

  for (const cat of categories) {
    if (!cat) continue;
    const idLower = String(cat.id || "").trim().toLowerCase();
    const labelLower = String(cat.label || "").trim().toLowerCase();

    if (
      idLower === "antipasti" ||
      labelLower === "entradas & aperitivos" ||
      idLower === "bebidas_sem_alcool" ||
      labelLower === "bebidas sem alcool" ||
      labelLower === "bebidas sem álcool" ||
      idLower === "cervejas" ||
      labelLower === "cervejas"
    ) {
      continue;
    }

    const isPizzaCategory =
      idLower === "tradizionali" ||
      idLower === "speciali" ||
      idLower === "napolitane_moderne" ||
      idLower === "pizzas_napoletanas" ||
      labelLower === "pizzas tradicionais" ||
      labelLower === "pizzas especiais" ||
      labelLower === "pizzas napolitanas moderna" ||
      labelLower === "pizzas napolitanas modernas" ||
      labelLower === "pizzas napoletanas";

    if (isPizzaCategory) {
      if (!hasPizzasNapoletanas) {
        normalized.push({
          id: "pizzas_napoletanas",
          label: "Pizzas Napoletanas",
          icon: cat.icon || "🍕"
        });
        hasPizzasNapoletanas = true;
      }
      continue;
    }

    if (idLower === "entrada" || labelLower === "entrada" || labelLower === "entradas") {
      normalized.push({ ...cat, id: "entrada", label: "Entradas" });
      continue;
    }

    if (idLower === "bevande") {
      normalized.push({ ...cat, label: "Bebidas" });
      continue;
    }

    normalized.push(cat);
  }

  return normalized.length > 0 ? normalized : DEFAULT_MENU_CATEGORIES;
}

export function ensureAdditionalDrinkCategories(categories: MenuCategory[]): MenuCategory[] {
  const base = normalizeMenuCategories(categories);
  const result = [...base];

  const hasEntrada = result.some(
    (c) => c.id === "entrada" || c.label.trim().toLowerCase() === "entrada" || c.label.trim().toLowerCase() === "entradas"
  );
  if (!hasEntrada) {
    result.unshift({ id: "entrada", label: "Entradas", icon: "🥗" });
  }

  const hasPizzasNapoletanas = result.some(
    (c) =>
      c.id === "pizzas_napoletanas" ||
      c.label.trim().toLowerCase() === "pizzas napoletanas" ||
      c.label.trim().toLowerCase() === "pizzas napolitanas"
  );
  if (!hasPizzasNapoletanas) {
    const entradaIdx = result.findIndex((c) => c.id === "entrada" || c.label.trim().toLowerCase() === "entrada" || c.label.trim().toLowerCase() === "entradas");
    result.splice(entradaIdx >= 0 ? entradaIdx + 1 : 0, 0, {
      id: "pizzas_napoletanas",
      label: "Pizzas Napoletanas",
      icon: "🍕"
    });
  }

  const hasDolci = result.some(
    (c) => c.id === "dolci" || c.label.trim().toLowerCase() === "sobremesas"
  );
  if (!hasDolci) {
    result.push({ id: "dolci", label: "Sobremesas", icon: "🍰" });
  }

  const hasBevande = result.some(
    (c) => c.id === "bevande" || c.label.trim().toLowerCase() === "bebidas"
  );
  if (!hasBevande) {
    result.push({ id: "bevande", label: "Bebidas", icon: "🍷" });
  }

  try {
    if (typeof window !== "undefined") {
      localStorage.setItem("deolinda_custom_menu_categories", JSON.stringify(result));
    }
  } catch {}

  return result;
}

export const MENU_ITEMS: MenuItem[] = [
  {
    "_serverTimestamp": {
      "type": "firestore/timestamp/1.0",
      "seconds": 1793723502,
      "nanoseconds": 107000000
    },
    "category": "dolci",
    "description": "Pannacotta a base de creme de leite fresco, \nbaunilha, cereja amarena silvestre italiana Fabbri.",
    "isPopular": false,
    "id": "item-1793657919649",
    "updatedAt": "2026-11-03T16:31:37.658Z",
    "name": "PANACOTA DE AMARENA (150GM)",
    "pointsToRedeem": 180,
    "image": "/menu_images/item-1793657919649.jpg",
    "pointsEarned": 30,
    "price": 30,
    "tags": [],
    "isAvailable": true,
    "ingredients": [
      "Ingredientes frescos da casa"
    ]
  },
  {
    "isAvailable": true,
    "ingredients": [
      "Ingredientes frescos da casa"
    ],
    "pointsToRedeem": 180,
    "_serverTimestamp": {
      "type": "firestore/timestamp/1.0",
      "seconds": 1793723502,
      "nanoseconds": 350000000
    },
    "category": "dolci",
    "isPopular": false,
    "id": "item-1793657812936",
    "image": "/menu_images/item-1793657812936.jpg",
    "name": "PANACOTA DE FRUTAS VERMELHAS  (150G)",
    "description": "Pannacotta a base de creme de leite fresco, \nbaunilha, calda de frutas vermelhas da casa.",
    "updatedAt": "2026-11-03T16:31:37.658Z",
    "price": 30,
    "tags": [],
    "pointsEarned": 30
  },
  {
    "description": "Clássica sobremesa italiana, preparada com \ncamadas de biscoitos embebidos em café, creme \naveludado de Mascarpone saborizado com \nautêntico Marsala e finalizada com cacau em pó.",
    "name": "TIRAMISSÚ (150G)",
    "updatedAt": "2026-11-03T16:31:37.657Z",
    "_serverTimestamp": {
      "type": "firestore/timestamp/1.0",
      "seconds": 1793723501,
      "nanoseconds": 929000000
    },
    "tags": [],
    "pointsToRedeem": 180,
    "price": 30,
    "pointsEarned": 30,
    "category": "dolci",
    "isAvailable": true,
    "ingredients": [
      "Ingredientes frescos da casa"
    ],
    "id": "item-1793655784717",
    "isPopular": false,
    "image": "/menu_images/item-1793655784717.jpg"
  },
  {
    "pointsToRedeem": 36,
    "category": "bevande",
    "name": "Agua Mineral com Gás (garrafa 500ml)",
    "updatedAt": "2026-11-03T16:31:37.659Z",
    "_serverTimestamp": {
      "type": "firestore/timestamp/1.0",
      "seconds": 1793723502,
      "nanoseconds": 370000000
    },
    "pointsEarned": 6,
    "tags": [],
    "isAvailable": true,
    "ingredients": [
      "Ingredientes frescos da casa"
    ],
    "id": "item-1793583118950",
    "image": "/menu_images/item-1793583118950.jpg",
    "price": 6,
    "isPopular": false,
    "description": "Prato artesanal preparado com ingredientes frescos e selecionados."
  },
  {
    "category": "bevande",
    "name": "Agua Mineral sem Gás (garrafa 500ml)",
    "isPopular": false,
    "pointsEarned": 6,
    "image": "/menu_images/item-1793583306734.jpg",
    "ingredients": [
      "Ingredientes frescos da casa"
    ],
    "isAvailable": true,
    "price": 6,
    "_serverTimestamp": {
      "type": "firestore/timestamp/1.0",
      "seconds": 1793723503,
      "nanoseconds": 133000000
    },
    "tags": [],
    "pointsToRedeem": 36,
    "updatedAt": "2026-11-03T16:31:37.659Z",
    "description": "Prato artesanal preparado com ingredientes frescos e selecionados.",
    "id": "item-1793583306734"
  },
  {
    "pointsToRedeem": 60,
    "updatedAt": "2026-11-03T16:31:37.659Z",
    "id": "item-1793583700113",
    "tags": [],
    "price": 10,
    "pointsEarned": 10,
    "image": "/menu_images/item-1793583700113.jpg",
    "description": "Prato artesanal preparado com ingredientes frescos e selecionados.",
    "name": "Coca-cola (lata 350ml)",
    "_serverTimestamp": {
      "type": "firestore/timestamp/1.0",
      "seconds": 1793723504,
      "nanoseconds": 771000000
    },
    "category": "bevande",
    "ingredients": [
      "Ingredientes frescos da casa"
    ],
    "isAvailable": true,
    "isPopular": false
  },
  {
    "image": "/menu_images/item-1793583646634.jpg",
    "description": "Prato artesanal preparado com ingredientes frescos e selecionados.",
    "isPopular": false,
    "_serverTimestamp": {
      "type": "firestore/timestamp/1.0",
      "seconds": 1793723504,
      "nanoseconds": 805000000
    },
    "price": 10,
    "pointsEarned": 10,
    "tags": [],
    "isAvailable": true,
    "ingredients": [
      "Ingredientes frescos da casa"
    ],
    "pointsToRedeem": 60,
    "id": "item-1793583646634",
    "name": "Coca-cola zero (lata 350ml)",
    "updatedAt": "2026-11-03T16:31:37.659Z",
    "category": "bevande"
  },
  {
    "pointsEarned": 10,
    "tags": [],
    "isAvailable": true,
    "ingredients": [
      "Ingredientes frescos da casa"
    ],
    "isPopular": false,
    "category": "bevande",
    "name": "Guaraná Antartica (lata 350ml)",
    "image": "/menu_images/item-1793583570843.jpg",
    "_serverTimestamp": {
      "type": "firestore/timestamp/1.0",
      "seconds": 1793723504,
      "nanoseconds": 913000000
    },
    "updatedAt": "2026-11-03T16:31:37.659Z",
    "description": "Prato artesanal preparado com ingredientes frescos e selecionados.",
    "pointsToRedeem": 60,
    "id": "item-1793583570843",
    "price": 10
  },
  {
    "tags": [],
    "pointsToRedeem": 60,
    "id": "item-1793583510728",
    "pointsEarned": 10,
    "name": "Guaraná Antartica zero (lata 350ml)",
    "description": "Prato artesanal preparado com ingredientes frescos e selecionados.",
    "category": "bevande",
    "updatedAt": "2026-11-03T16:31:37.659Z",
    "isPopular": false,
    "price": 10,
    "image": "/menu_images/item-1793583510728.jpg",
    "_serverTimestamp": {
      "type": "firestore/timestamp/1.0",
      "seconds": 1793723504,
      "nanoseconds": 963000000
    },
    "isAvailable": true,
    "ingredients": [
      "Ingredientes frescos da casa"
    ]
  },
  {
    "updatedAt": "2026-11-03T16:31:37.659Z",
    "image": "/menu_images/item-1793583439819.jpg",
    "description": "Prato artesanal preparado com ingredientes frescos e selecionados.",
    "id": "item-1793583439819",
    "price": 10,
    "category": "bevande",
    "isAvailable": true,
    "ingredients": [
      "Ingredientes frescos da casa"
    ],
    "name": "Sprite (lata 350ml)",
    "_serverTimestamp": {
      "type": "firestore/timestamp/1.0",
      "seconds": 1793723561,
      "nanoseconds": 240000000
    },
    "pointsEarned": 10,
    "tags": [],
    "isPopular": false,
    "pointsToRedeem": 60
  },
  {
    "name": "Sprite Zero (lata 350ml)",
    "updatedAt": "2026-11-03T16:31:37.659Z",
    "description": "Prato artesanal preparado com ingredientes frescos e selecionados.",
    "tags": [],
    "pointsToRedeem": 60,
    "price": 10,
    "pointsEarned": 10,
    "id": "item-1793583381617",
    "isPopular": false,
    "category": "bevande",
    "image": "/menu_images/item-1793583381617.jpg",
    "isAvailable": true,
    "ingredients": [
      "Ingredientes frescos da casa"
    ],
    "_serverTimestamp": {
      "type": "firestore/timestamp/1.0",
      "seconds": 1793723561,
      "nanoseconds": 290000000
    }
  }
];

export const CRUST_OPTIONS = [
  { id: 'tradizionale', name: 'Massa Tradizionale Napoletana (72h)', price: 0 },
  { id: 'integrale', name: 'Massa Integral com Grãos Antigos', price: 6 },
  { id: 'borda-recheada', name: 'Borda Vulcânica com Stracciatella', price: 14 }
];

export const EXTRA_TOPPINGS = [
  { id: 'bufala', name: 'Mozzarella di Bufala extra', price: 12 },
  { id: 'tartufo', name: 'Azeite Trufado Italiano', price: 10 },
  { id: 'basilico', name: 'Manjericão Fresco da Horta', price: 0 },
  { id: 'pomodoro', name: 'Pomodoro San Marzano Extra', price: 8 }
];

export const LOYALTY_REWARDS: LoyaltyReward[] = [
  {
    id: 'rew-bruschetta',
    title: 'Bruschetta Tradizionale',
    description: 'Pão sourdough da casa com tomates confitados e manjericão fresco.',
    pointsRequired: 180,
    category: 'Entrada',
    iconName: 'utensils'
  },
  {
    id: 'rew-tiramisu',
    title: 'Tiramisù della Nonna',
    description: 'Receita artesanal centenária com mascarpone e café expresso.',
    pointsRequired: 260,
    category: 'Sobremesa',
    iconName: 'cake'
  },
  {
    id: 'rew-margherita',
    title: 'Pizza Margherita Especial',
    description: 'A clássica rainha de Nápoles com Pomodoro San Marzano e Mozzarella di Bufala.',
    pointsRequired: 400,
    category: 'Pizza Clássica',
    iconName: 'pizza'
  },
  {
    id: 'rew-chianti',
    title: 'Garrafa Vinho Chianti',
    description: 'Vinho tinto italiano selecionado da Toscana para acompanhar seu momento.',
    pointsRequired: 550,
    category: 'Bebidas & Vinhos',
    iconName: 'wine'
  }
];

