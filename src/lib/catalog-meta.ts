export const CATEGORY_ORDER = [
  "Makhana & Regional Foods",
  "Madhubani Art & Handicrafts",
  "Mithila Paag & Traditional Attire",
  "Festive & Ritual Essentials",
] as const;

export type CatalogCategory = (typeof CATEGORY_ORDER)[number];

export interface CategoryMeta {
  description: string;
  searchTerms: readonly string[];
  placeholderClassName: string;
  badgeClassName: string;
}

export const CATEGORY_META: Record<string, CategoryMeta> = {
  "Makhana & Regional Foods": {
    description:
      "Fox nuts, traditional sweets, pickles, and pantry staples from Mithila kitchens.",
    searchTerms: [
      "mithila food",
      "mithila foods",
      "bihar food",
      "bihar foods",
      "regional food",
      "regional foods",
      "food",
      "foods",
      "makhana",
      "fox nut",
      "fox nuts",
      "pitha",
      "thekua",
      "pickle",
      "sweet",
      "sweets",
      "मखाना",
      "मिथिला",
    ],
    placeholderClassName: "bg-amber-50 text-amber-900",
    badgeClassName: "bg-amber-100 text-amber-900",
  },
  "Madhubani Art & Handicrafts": {
    description:
      "Hand-painted Madhubani art, sikki grass craft, embroidery, and folk decor.",
    searchTerms: [
      "mithila art",
      "madhubani",
      "madhubani art",
      "folk art",
      "handicraft",
      "handicrafts",
      "handmade",
      "home decor",
      "wall art",
      "decor",
      "sikki",
      "मधुबनी",
      "मिथिला",
    ],
    placeholderClassName: "bg-rose-50 text-rose-900",
    badgeClassName: "bg-rose-100 text-rose-900",
  },
  "Mithila Paag & Traditional Attire": {
    description:
      "Traditional paag, handloom sarees, dhotis, gamchhas, and Maithil textiles.",
    searchTerms: [
      "mithila attire",
      "traditional attire",
      "traditional wear",
      "maithil clothing",
      "clothing",
      "textile",
      "textiles",
      "paag",
      "pagri",
      "saree",
      "sari",
      "dhoti",
      "gamchha",
      "gamcha",
      "पाग",
      "मिथिला",
    ],
    placeholderClassName: "bg-red-50 text-red-900",
    badgeClassName: "bg-red-100 text-red-900",
  },
  "Festive & Ritual Essentials": {
    description:
      "Chhath Puja essentials, puja thalis, diyas, prasad, and ceremonial gifts.",
    searchTerms: [
      "mithila festive",
      "mithila ritual",
      "festive essentials",
      "ritual essentials",
      "puja items",
      "pooja items",
      "festival",
      "festivals",
      "ritual",
      "rituals",
      "ceremonial",
      "chhath",
      "chhath puja",
      "diya",
      "diyas",
      "prasad",
      "thali",
      "छठ",
      "मिथिला",
    ],
    placeholderClassName: "bg-emerald-50 text-emerald-900",
    badgeClassName: "bg-emerald-100 text-emerald-900",
  },
};

export const DEFAULT_CATEGORY_META: CategoryMeta = {
  description: "Explore authentic products from the Mithila region.",
  searchTerms: ["mithila", "maithil", "bihar"],
  placeholderClassName: "bg-stone-100 text-stone-700",
  badgeClassName: "bg-stone-100 text-stone-700",
};

export function getCategoryMeta(category: string): CategoryMeta {
  return CATEGORY_META[category] ?? DEFAULT_CATEGORY_META;
}
