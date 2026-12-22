import { tasteLabel, type BrewLogEntry } from "@/lib/brewLog";

export type CollectibleKind = "origin" | "process" | "varietal";

export type OriginRegion = "africa" | "latin-america" | "asia-pacific";

export type VarietalLineage =
  | "heirloom"
  | "bourbon-family"
  | "typica-family"
  | "hybrid";

export type CollectibleVariantTier =
  | "uncharted"
  | "first-press"
  | "reserve"
  | "holo"
  | "mythic-gold";

export const VARIANT_THRESHOLDS = {
  firstPress: 1,
  reserve: 3,
  holo: 5,
  mythicGold: 10,
} as const;

export interface CollectiblePalette {
  pennantBg: string;
  ribbonBg: string;
  ribbonShadow: string;
  sunInner: string;
  sunMid: string;
  sunOuter: string;
}

export interface CollectibleCupProfile {
  acidity: number;
  sweetness: number;
  body: number;
}

interface CollectibleCardBase {
  id: string;
  kind: CollectibleKind;
  cardNumber: number;
  name: string;
  subtitle: string;
  tastingNotes: string[];
  cupProfile: CollectibleCupProfile;
  brewTip: string;
  story: string;
  imageUrl: string;
  palette: CollectiblePalette;
}

export interface OriginCard extends CollectibleCardBase {
  kind: "origin";
  region: OriginRegion;
  regionLabel: string;
  flag: string;
  elevation: string;
  harvestWindow: string;
  varietals: string;
}

export interface ProcessCard extends CollectibleCardBase {
  kind: "process";
  categoryLabel: string;
  fermentation: string;
  dryingTime: string;
  clarityBadge: string;
}

export interface VarietalCard extends CollectibleCardBase {
  kind: "varietal";
  lineage: VarietalLineage;
  lineageLabel: string;
  plantHabit: string;
  famousFor: string;
  rarityBadge: string;
}

export type CollectibleCard = OriginCard | ProcessCard | VarietalCard;

export interface CollectibleProgress {
  brewCount: number;
  bestRating: number | null;
  avgRating: number | null;
  lastTasteLabel: string | null;
  loggedNotes: string[];
  brewersUsed: string[];
  tier: CollectibleVariantTier;
  nextTier: CollectibleVariantTier | null;
  brewsToNextTier: number;
  isUnlocked: boolean;
  isFoil: boolean;
  isHolo: boolean;
  isGold: boolean;
}

export interface VariantMeta {
  tier: CollectibleVariantTier;
  label: string;
  shortLabel: string;
  badge: string;
  unlockRule: string;
  threshold: number;
}

export const VARIANT_ORDER: CollectibleVariantTier[] = [
  "uncharted",
  "first-press",
  "reserve",
  "holo",
  "mythic-gold",
];

export const VARIANT_META: Record<CollectibleVariantTier, VariantMeta> = {
  uncharted: {
    tier: "uncharted",
    label: "Uncharted",
    shortLabel: "Locked",
    badge: "0 BREWS",
    unlockRule: "Brew & log 1 cup to unlock First Press",
    threshold: 0,
  },
  "first-press": {
    tier: "first-press",
    label: "First Press",
    shortLabel: "First Press",
    badge: "1ST PRESS",
    unlockRule: "Unlocked on your 1st brew",
    threshold: VARIANT_THRESHOLDS.firstPress,
  },
  reserve: {
    tier: "reserve",
    label: "Roaster's Reserve",
    shortLabel: "Reserve",
    badge: "RESERVE ◈",
    unlockRule: "Unlocked at 3 brews (Silver Foil)",
    threshold: VARIANT_THRESHOLDS.reserve,
  },
  holo: {
    tier: "holo",
    label: "Holo Edition",
    shortLabel: "Holo ★",
    badge: "HOLO ★",
    unlockRule: "Unlocked at 5 brews (Prismatic Holo)",
    threshold: VARIANT_THRESHOLDS.holo,
  },
  "mythic-gold": {
    tier: "mythic-gold",
    label: "Mythic Gold",
    shortLabel: "Mythic Gold ✦",
    badge: "MYTHIC ✦",
    unlockRule: "10 brews, or 5+ brews with a 5★ balanced cup",
    threshold: VARIANT_THRESHOLDS.mythicGold,
  },
};

const REGION_PALETTES: Record<OriginRegion, CollectiblePalette> = {
  africa: {
    pennantBg: "#b93822",
    ribbonBg: "#1c5a4f",
    ribbonShadow: "#102e28",
    sunInner: "#fbe6bd",
    sunMid: "#e8ab63",
    sunOuter: "#c46233",
  },
  "latin-america": {
    pennantBg: "#1d6a54",
    ribbonBg: "#7d3121",
    ribbonShadow: "#3f170f",
    sunInner: "#f9ecc6",
    sunMid: "#dfb76c",
    sunOuter: "#ad7436",
  },
  "asia-pacific": {
    pennantBg: "#235789",
    ribbonBg: "#2c4c3e",
    ribbonShadow: "#15261f",
    sunInner: "#f5e7c4",
    sunMid: "#cfa66a",
    sunOuter: "#7d683b",
  },
};

export const ORIGIN_CARDS: OriginCard[] = [
  {
    id: "ethiopia",
    kind: "origin",
    cardNumber: 1,
    name: "Ethiopia",
    subtitle: "Yirgacheffe & Sidama",
    region: "africa",
    regionLabel: "East Africa",
    flag: "🇪🇹",
    elevation: "1,800–2,200m",
    harvestWindow: "Oct – Jan",
    varietals: "Heirloom",
    tastingNotes: ["Jasmine", "Blueberry", "Lemon", "Peach", "Black tea"],
    cupProfile: { acidity: 5, sweetness: 4, body: 2 },
    brewTip: "Brew at 93–96°C with a light pour-over to preserve delicate floral aromatics.",
    story: "The birthplace of Arabica—wild heirloom varieties prized for jasmine perfume and jammy berry pop.",
    imageUrl: "/assets/images/origins/ethiopia.png",
    palette: REGION_PALETTES.africa,
  },
  {
    id: "kenya",
    kind: "origin",
    cardNumber: 2,
    name: "Kenya",
    subtitle: "Nyeri & Kirinyaga",
    region: "africa",
    regionLabel: "East Africa",
    flag: "🇰🇪",
    elevation: "1,600–2,100m",
    harvestWindow: "Nov – Jan",
    varietals: "SL28 · SL34",
    tastingNotes: ["Cherry", "Orange", "Black tea", "Strawberry"],
    cupProfile: { acidity: 5, sweetness: 4, body: 3 },
    brewTip: "Double-washed Kenyan lots shine on V60 or Chemex at a 1:16 ratio for electric juicy clarity.",
    story: "Volcanic red soil and iconic SL28 cultivars deliver unmistakable sparkling berry and citrus snap.",
    imageUrl: "/assets/images/origins/kenya.png",
    palette: {
      ...REGION_PALETTES.africa,
      pennantBg: "#a6292b",
      ribbonBg: "#1e4b45",
    },
  },
  {
    id: "rwanda",
    kind: "origin",
    cardNumber: 3,
    name: "Rwanda",
    subtitle: "Lake Kivu Highlands",
    region: "africa",
    regionLabel: "East Africa",
    flag: "🇷🇼",
    elevation: "1,700–2,000m",
    harvestWindow: "Mar – Jul",
    varietals: "Red Bourbon",
    tastingNotes: ["Orange", "Black tea", "Caramel", "Cherry"],
    cupProfile: { acidity: 4, sweetness: 5, body: 3 },
    brewTip: "A medium-fine grind and 45s bloom unlocks silky Red Bourbon sweetness and blood-orange zest.",
    story: "Grown across a thousand emerald hills, Rwandan Bourbon balances tea-like grace with rich caramel.",
    imageUrl: "/assets/images/origins/rwanda.png",
    palette: {
      ...REGION_PALETTES.africa,
      pennantBg: "#1d6a54",
      ribbonBg: "#8f3b1e",
    },
  },
  {
    id: "burundi",
    kind: "origin",
    cardNumber: 4,
    name: "Burundi",
    subtitle: "Kayanza & Ngozi",
    region: "africa",
    regionLabel: "East Africa",
    flag: "🇧🇮",
    elevation: "1,700–2,000m",
    harvestWindow: "Apr – Jul",
    varietals: "Bourbon",
    tastingNotes: ["Cherry", "Honey", "Cinnamon", "Black tea"],
    cupProfile: { acidity: 4, sweetness: 4, body: 3 },
    brewTip: "Try a flat-bottom dripper like Kalita Wave to emphasize honeyed spice and juicy stone fruit.",
    story: "High-altitude Rift Valley lots with vibrant cranberry snap, wildflower honey, and warm baking spice.",
    imageUrl: "/assets/images/origins/burundi.png",
    palette: {
      ...REGION_PALETTES.africa,
      pennantBg: "#9b2c3d",
      ribbonBg: "#205446",
    },
  },
  {
    id: "tanzania",
    kind: "origin",
    cardNumber: 5,
    name: "Tanzania",
    subtitle: "Kilimanjaro & Mbeya",
    region: "africa",
    regionLabel: "East Africa",
    flag: "🇹🇿",
    elevation: "1,400–2,000m",
    harvestWindow: "Jul – Nov",
    varietals: "Peaberry · Kent",
    tastingNotes: ["Peach", "Lemon", "Blueberry", "Brown sugar"],
    cupProfile: { acidity: 4, sweetness: 4, body: 3 },
    brewTip: "Dense Kilimanjaro peaberries extract evenly with slightly hotter water (94°C) and steady pours.",
    story: "Famous for concentrated single-seed peaberries bursting with bright stone fruit and crisp citrus.",
    imageUrl: "/assets/images/origins/tanzania.png",
    palette: {
      ...REGION_PALETTES.africa,
      pennantBg: "#235789",
      ribbonBg: "#9c4324",
    },
  },
  {
    id: "colombia",
    kind: "origin",
    cardNumber: 6,
    name: "Colombia",
    subtitle: "Huila & Cauca",
    region: "latin-america",
    regionLabel: "Latin America",
    flag: "🇨🇴",
    elevation: "1,500–2,100m",
    harvestWindow: "Year-round",
    varietals: "Caturra · Pink Bourbon",
    tastingNotes: ["Caramel", "Cherry", "Milk chocolate", "Orange"],
    cupProfile: { acidity: 4, sweetness: 5, body: 4 },
    brewTip: "The ultimate all-rounder—excels at 1:15–1:16 across V60, AeroPress, and syrupy espresso.",
    story: "Andean microclimates yield dual harvests of velvety panela sweetness, red fruit, and cocoa balance.",
    imageUrl: "/assets/images/origins/colombia.png",
    palette: REGION_PALETTES["latin-america"],
  },
  {
    id: "brazil",
    kind: "origin",
    cardNumber: 7,
    name: "Brazil",
    subtitle: "Sul de Minas & Cerrado",
    region: "latin-america",
    regionLabel: "Latin America",
    flag: "🇧🇷",
    elevation: "900–1,350m",
    harvestWindow: "May – Sep",
    varietals: "Bourbon · Mundo Novo",
    tastingNotes: ["Hazelnut", "Milk chocolate", "Almond", "Caramel"],
    cupProfile: { acidity: 2, sweetness: 4, body: 5 },
    brewTip: "Lower water temp (90–92°C) highlights creamy praline sweetness without over-roasting bitterness.",
    story: "Sun-patio dried classics that anchor espresso blends with plush body, roasted nuts, and fudge.",
    imageUrl: "/assets/images/origins/brazil.png",
    palette: {
      ...REGION_PALETTES["latin-america"],
      pennantBg: "#b56b1d",
      ribbonBg: "#1d5742",
    },
  },
  {
    id: "guatemala",
    kind: "origin",
    cardNumber: 8,
    name: "Guatemala",
    subtitle: "Antigua & Huehuetenango",
    region: "latin-america",
    regionLabel: "Latin America",
    flag: "🇬🇹",
    elevation: "1,400–2,000m",
    harvestWindow: "Dec – Apr",
    varietals: "Bourbon · Catuai",
    tastingNotes: ["Dark chocolate", "Orange", "Cinnamon", "Brown sugar"],
    cupProfile: { acidity: 4, sweetness: 4, body: 4 },
    brewTip: "Immersion or hybrid brews like Hario Switch bring out rich Mexican-chocolate and spiced-orange depth.",
    story: "Pumice-rich volcanic valleys craft structured, cocoa-forward cups lifted by zesty citrus.",
    imageUrl: "/assets/images/origins/guatemala.png",
    palette: {
      ...REGION_PALETTES["latin-america"],
      pennantBg: "#1c5a4f",
      ribbonBg: "#8c2f27",
    },
  },
  {
    id: "costa-rica",
    kind: "origin",
    cardNumber: 9,
    name: "Costa Rica",
    subtitle: "Tarrazú & West Valley",
    region: "latin-america",
    regionLabel: "Latin America",
    flag: "🇨🇷",
    elevation: "1,400–1,900m",
    harvestWindow: "Nov – Mar",
    varietals: "Caturra · Villa Sarchí",
    tastingNotes: ["Honey", "Peach", "Brown sugar", "Orange"],
    cupProfile: { acidity: 4, sweetness: 5, body: 3 },
    brewTip: "Honey-processed Tarrazú lots sing on Kalita Wave or Fellow Stagg at 92°C for crisp stone-fruit nectar.",
    story: "Pioneers of micromill innovation, famous for clean mountain sweetness and golden honey processing.",
    imageUrl: "/assets/images/origins/costa-rica.png",
    palette: {
      ...REGION_PALETTES["latin-america"],
      pennantBg: "#c46224",
      ribbonBg: "#21506e",
    },
  },
  {
    id: "panama",
    kind: "origin",
    cardNumber: 10,
    name: "Panama",
    subtitle: "Boquete & Volcán Barú",
    region: "latin-america",
    regionLabel: "Latin America",
    flag: "🇵🇦",
    elevation: "1,500–2,100m",
    harvestWindow: "Dec – Mar",
    varietals: "Geisha · Typica",
    tastingNotes: ["Jasmine", "Peach", "Rose", "Lemon"],
    cupProfile: { acidity: 5, sweetness: 5, body: 2 },
    brewTip: "Stretch to a 1:17 pour-over ratio on V60 so every gossamer floral and white-peach layer opens up.",
    story: "Cloud-forest microclimates around Volcán Barú made Panamanian Geisha the crown jewel of specialty coffee.",
    imageUrl: "/assets/images/origins/panama.png",
    palette: {
      ...REGION_PALETTES["latin-america"],
      pennantBg: "#b5628f",
      ribbonBg: "#1e554a",
    },
  },
  {
    id: "el-salvador",
    kind: "origin",
    cardNumber: 11,
    name: "El Salvador",
    subtitle: "Santa Ana & Apaneca",
    region: "latin-america",
    regionLabel: "Latin America",
    flag: "🇸🇻",
    elevation: "1,300–1,800m",
    harvestWindow: "Nov – Mar",
    varietals: "Pacamara · Bourbon",
    tastingNotes: ["Caramel", "Cherry", "Almond", "Vanilla"],
    cupProfile: { acidity: 3, sweetness: 5, body: 4 },
    brewTip: "Giant Pacamara beans love a slightly coarser grind and gentle swirl for buttery, sweet-cherry balance.",
    story: "Home of the prized Pacamara cultivar—creamy butterscotch sweetness wrapped in volcanic warmth.",
    imageUrl: "/assets/images/origins/el-salvador.png",
    palette: {
      ...REGION_PALETTES["latin-america"],
      pennantBg: "#265588",
      ribbonBg: "#994522",
    },
  },
  {
    id: "honduras",
    kind: "origin",
    cardNumber: 12,
    name: "Honduras",
    subtitle: "Copán & Marcala",
    region: "latin-america",
    regionLabel: "Latin America",
    flag: "🇭🇳",
    elevation: "1,300–1,750m",
    harvestWindow: "Nov – Apr",
    varietals: "Lempira · Pacas",
    tastingNotes: ["Caramel", "Cocoa", "Peach", "Hazelnut"],
    cupProfile: { acidity: 3, sweetness: 4, body: 4 },
    brewTip: "Dial in around 1:15.5 on Clever Dripper or batch brew for an effortlessly sweet daily cup.",
    story: "Smallholder mountain farms across western Honduras produce approachable, syrupy-sweet cocoa and fruit.",
    imageUrl: "/assets/images/origins/honduras.png",
    palette: {
      ...REGION_PALETTES["latin-america"],
      pennantBg: "#b93822",
      ribbonBg: "#1f5a60",
    },
  },
  {
    id: "peru",
    kind: "origin",
    cardNumber: 13,
    name: "Peru",
    subtitle: "Cajamarca & Cusco",
    region: "latin-america",
    regionLabel: "Latin America",
    flag: "🇵🇪",
    elevation: "1,400–2,000m",
    harvestWindow: "May – Sep",
    varietals: "Typica · Caturra",
    tastingNotes: ["Vanilla", "Milk chocolate", "Lemon", "Almond"],
    cupProfile: { acidity: 3, sweetness: 4, body: 3 },
    brewTip: "Clean and forgiving—great on Chemex or AeroPress when you want gentle citrus over sweet milk chocolate.",
    story: "High-Andean shade-grown cooperatives renowned for organic Typica lots with silky vanilla elegance.",
    imageUrl: "/assets/images/origins/peru.png",
    palette: {
      ...REGION_PALETTES["latin-america"],
      pennantBg: "#9e312b",
      ribbonBg: "#2a4365",
    },
  },
  {
    id: "indonesia",
    kind: "origin",
    cardNumber: 14,
    name: "Indonesia",
    subtitle: "Sumatra & Java",
    region: "asia-pacific",
    regionLabel: "Asia-Pacific",
    flag: "🇮🇩",
    elevation: "1,100–1,600m",
    harvestWindow: "May – Nov",
    varietals: "Ateng · Typica",
    tastingNotes: ["Earthy", "Dark chocolate", "Clove", "Herbal"],
    cupProfile: { acidity: 2, sweetness: 3, body: 5 },
    brewTip: "French Press or Moka Pot amplifies Sumatra's iconic syrupy body, cedar spice, and bittersweet cocoa.",
    story: "Volcanic islands and humid monsoon terroir create deep, velvety cups laced with herbal spice.",
    imageUrl: "/assets/images/origins/indonesia.png",
    palette: REGION_PALETTES["asia-pacific"],
  },
  {
    id: "vietnam",
    kind: "origin",
    cardNumber: 15,
    name: "Vietnam",
    subtitle: "Da Lat & Central Highlands",
    region: "asia-pacific",
    regionLabel: "Asia-Pacific",
    flag: "🇻🇳",
    elevation: "1,000–1,600m",
    harvestWindow: "Nov – Mar",
    varietals: "Fine Robusta · Catimor",
    tastingNotes: ["Dark chocolate", "Caramel", "Clove", "Toast"],
    cupProfile: { acidity: 2, sweetness: 4, body: 5 },
    brewTip: "Brew concentrated on espresso, Moka Pot, or a classic Phin filter—rich chocolate stands up to milk or ice.",
    story: "From bold specialty Fine Robusta to pine-forest Da Lat Arabica, Vietnam delivers unapologetic richness.",
    imageUrl: "/assets/images/origins/vietnam.png",
    palette: {
      ...REGION_PALETTES["asia-pacific"],
      pennantBg: "#a82d24",
      ribbonBg: "#2e4637",
    },
  },
  {
    id: "papua-new-guinea",
    kind: "origin",
    cardNumber: 16,
    name: "Papua New Guinea",
    subtitle: "Wagghi Valley Highlands",
    region: "asia-pacific",
    regionLabel: "Asia-Pacific",
    flag: "🇵🇬",
    elevation: "1,400–1,900m",
    harvestWindow: "Apr – Sep",
    varietals: "Arusha · Bourbon",
    tastingNotes: ["Peach", "Brown sugar", "Cinnamon", "Herbal"],
    cupProfile: { acidity: 3, sweetness: 4, body: 4 },
    brewTip: "Balanced 93°C pour-over reveals unexpected tropical fruit brightness over warm molasses body.",
    story: "Remote jungle gardens with rich volcanic loam yield vibrant, wild-fruited cups with spicy depth.",
    imageUrl: "/assets/images/origins/papua-new-guinea.png",
    palette: {
      ...REGION_PALETTES["asia-pacific"],
      pennantBg: "#b56b1d",
      ribbonBg: "#225343",
    },
  },
  {
    id: "yemen",
    kind: "origin",
    cardNumber: 17,
    name: "Yemen",
    subtitle: "Haraz & Mocha",
    region: "africa",
    regionLabel: "East Africa",
    flag: "🇾🇪",
    elevation: "1,800–2,400m",
    harvestWindow: "Oct – Mar",
    varietals: "Heirloom · Dawairi",
    tastingNotes: ["Dark chocolate", "Dried fruit", "Cinnamon", "Tobacco"],
    cupProfile: { acidity: 3, sweetness: 4, body: 5 },
    brewTip: "Immersion or Moka Pot at 91°C brings out Mocha’s raisin-spice depth without harsh roast notes.",
    story: "Ancient stone-terrace gardens and dry-process heirloom lots that birthed the world’s Mocha trade.",
    imageUrl: "/assets/images/origins/yemen.png",
    palette: {
      ...REGION_PALETTES.africa,
      pennantBg: "#8a3b1f",
      ribbonBg: "#3d2a18",
      sunInner: "#f6e2c0",
      sunMid: "#d4a05a",
      sunOuter: "#9a5a2e",
    },
  },
  {
    id: "mexico",
    kind: "origin",
    cardNumber: 18,
    name: "Mexico",
    subtitle: "Chiapas & Oaxaca",
    region: "latin-america",
    regionLabel: "Latin America",
    flag: "🇲🇽",
    elevation: "1,200–1,800m",
    harvestWindow: "Nov – Mar",
    varietals: "Typica · Bourbon",
    tastingNotes: ["Milk chocolate", "Almond", "Brown sugar", "Orange"],
    cupProfile: { acidity: 3, sweetness: 4, body: 3 },
    brewTip: "Friendly on Chemex or batch brew—keep water at 93°C for soft chocolate and nut sweetness.",
    story: "Volcanic highlands and shade-grown cooperatives producing approachable cups with gentle citrus lift.",
    imageUrl: "/assets/images/origins/mexico.png",
    palette: {
      ...REGION_PALETTES["latin-america"],
      pennantBg: "#1f6b3a",
      ribbonBg: "#9c2f24",
    },
  },
];

export const PROCESS_CARDS: ProcessCard[] = [
  {
    id: "honey",
    kind: "process",
    cardNumber: 1,
    name: "Honey",
    subtitle: "Pulped Natural",
    categoryLabel: "Silky & Sweet",
    fermentation: "Mucilage dried",
    dryingTime: "14–20 days",
    clarityBadge: "Balanced",
    tastingNotes: ["Honey", "Caramel", "Peach", "Brown sugar"],
    cupProfile: { acidity: 3, sweetness: 5, body: 4 },
    brewTip: "Sweet spot between washed and natural—92°C water on a flat-bottom brewer gives syrupy stone-fruit nectar.",
    story: "Skin is removed while golden sticky mucilage stays on the bean during drying, coating the cup in caramel.",
    imageUrl: "/assets/images/processes/honey.png",
    palette: {
      pennantBg: "#b56b1d",
      ribbonBg: "#5c3416",
      ribbonShadow: "#2e190a",
      sunInner: "#fdf0c4",
      sunMid: "#eab85b",
      sunOuter: "#be7724",
    },
  },
  {
    id: "washed",
    kind: "process",
    cardNumber: 2,
    name: "Washed",
    subtitle: "Wet Process",
    categoryLabel: "Clean & Crisp",
    fermentation: "18–36h tank",
    dryingTime: "10–14 days",
    clarityBadge: "High Clarity",
    tastingNotes: ["Lemon", "Jasmine", "Black tea", "Orange"],
    cupProfile: { acidity: 5, sweetness: 3, body: 2 },
    brewTip: "Push extraction slightly higher (finer grind or 94°C) to unlock sparkling terroir clarity.",
    story: "Fruit mucilage is fermented and rinsed away before drying—leaving the purest window into origin terroir.",
    imageUrl: "/assets/images/processes/washed.png",
    palette: {
      pennantBg: "#235789",
      ribbonBg: "#1c5a4f",
      ribbonShadow: "#0e2f29",
      sunInner: "#e6f4fb",
      sunMid: "#94c5dc",
      sunOuter: "#497ea3",
    },
  },
  {
    id: "natural",
    kind: "process",
    cardNumber: 3,
    name: "Natural",
    subtitle: "Sun-Dried Whole Cherry",
    categoryLabel: "Jammy & Wild",
    fermentation: "Whole fruit",
    dryingTime: "21–30 days",
    clarityBadge: "Heavy Fruit",
    tastingNotes: ["Blueberry", "Strawberry", "Cherry", "Dark chocolate"],
    cupProfile: { acidity: 3, sweetness: 5, body: 5 },
    brewTip: "Drop water temperature to 90–92°C and grind a notch coarser to keep berry sweetness clean, not muddy.",
    story: "Cherries dry intact under the sun, infusing the seed with lush, winey berry sugars and velvety body.",
    imageUrl: "/assets/images/processes/natural.png",
    palette: {
      pennantBg: "#b93822",
      ribbonBg: "#6a2033",
      ribbonShadow: "#380f1a",
      sunInner: "#fce1c6",
      sunMid: "#e89268",
      sunOuter: "#b3443c",
    },
  },
  {
    id: "anaerobic",
    kind: "process",
    cardNumber: 4,
    name: "Anaerobic",
    subtitle: "Sealed Tank Ferment",
    categoryLabel: "Experimental",
    fermentation: "48–120h sealed",
    dryingTime: "18–25 days",
    clarityBadge: "Expressive",
    tastingNotes: ["Cinnamon", "Strawberry", "Cherry", "Vanilla"],
    cupProfile: { acidity: 4, sweetness: 5, body: 4 },
    brewTip: "Anaerobic beans are super soluble—brew cooler (88–90°C) with shorter contact time to tame funky spice.",
    story: "Oxygen-free stainless tanks steer microbes to craft explosive tropical aromatics, spiced fruit, and silky crema.",
    imageUrl: "/assets/images/processes/anaerobic.png",
    palette: {
      pennantBg: "#7b2d69",
      ribbonBg: "#1e4b59",
      ribbonShadow: "#0e262e",
      sunInner: "#f8dff0",
      sunMid: "#d18ebc",
      sunOuter: "#7d457c",
    },
  },
  {
    id: "wet-hulled",
    kind: "process",
    cardNumber: 5,
    name: "Wet-Hulled",
    subtitle: "Giling Basah",
    categoryLabel: "Earthy & Lush",
    fermentation: "Overnight hull",
    dryingTime: "5–8 days",
    clarityBadge: "Syrupy Body",
    tastingNotes: ["Earthy", "Herbal", "Dark chocolate", "Clove"],
    cupProfile: { acidity: 2, sweetness: 3, body: 5 },
    brewTip: "Embrace full immersion or coarser pour-over at 91°C for plush cocoa and forest-floor spice.",
    story: "Signature Indonesian method that strips parchment while beans are still moist—creating iconic heavy body.",
    imageUrl: "/assets/images/processes/wet-hulled.png",
    palette: {
      pennantBg: "#1d6a54",
      ribbonBg: "#3d3326",
      ribbonShadow: "#1e1912",
      sunInner: "#e6f2dd",
      sunMid: "#94ba88",
      sunOuter: "#496e4b",
    },
  },
  {
    id: "carbonic-maceration",
    kind: "process",
    cardNumber: 6,
    name: "Carbonic Maceration",
    subtitle: "CO₂ Pressurized",
    categoryLabel: "Sparkling Fruit",
    fermentation: "CO₂ flushed",
    dryingTime: "16–24 days",
    clarityBadge: "Effervescent",
    tastingNotes: ["Cherry", "Rose", "Strawberry", "Vanilla"],
    cupProfile: { acidity: 5, sweetness: 5, body: 3 },
    brewTip: "Cooler brew water (89–91°C) and a clean paper filter showcase sparkling wine-like aromatics.",
    story: "Borrowed from Beaujolais winemaking—whole cherries ferment under CO₂ pressure for bright, candied fruit.",
    imageUrl: "/assets/images/processes/carbonic-maceration.png",
    palette: {
      pennantBg: "#a62447",
      ribbonBg: "#224b6b",
      ribbonShadow: "#102436",
      sunInner: "#fce2eb",
      sunMid: "#de8ba9",
      sunOuter: "#8e3a60",
    },
  },
];

export const VARIETAL_CARDS: VarietalCard[] = [
  {
    id: "gesha",
    kind: "varietal",
    cardNumber: 1,
    name: "Gesha",
    subtitle: "Geisha · Floral Royalty",
    lineage: "heirloom",
    lineageLabel: "Heirloom",
    plantHabit: "Tall · sparse cherry",
    famousFor: "Jasmine perfume",
    rarityBadge: "Legendary",
    tastingNotes: ["Jasmine", "Peach", "Lemon", "Rose"],
    cupProfile: { acidity: 5, sweetness: 4, body: 2 },
    brewTip: "Brew light and cool (90–92°C) on a V60—never drown the florals.",
    story: "Ethiopian heirloom that conquered Panama competitions with ethereal jasmine and bergamot lift.",
    imageUrl: "/assets/images/varietals/gesha.png",
    palette: {
      pennantBg: "#8b4d8c",
      ribbonBg: "#2f5d4a",
      ribbonShadow: "#163328",
      sunInner: "#f7e8f4",
      sunMid: "#d9a8d0",
      sunOuter: "#8b4d8c",
    },
  },
  {
    id: "bourbon",
    kind: "varietal",
    cardNumber: 2,
    name: "Bourbon",
    subtitle: "Classic Sweet Line",
    lineage: "bourbon-family",
    lineageLabel: "Bourbon Family",
    plantHabit: "Medium · dense cherry",
    famousFor: "Caramel sweetness",
    rarityBadge: "Foundation",
    tastingNotes: ["Caramel", "Peach", "Brown sugar", "Vanilla"],
    cupProfile: { acidity: 3, sweetness: 5, body: 4 },
    brewTip: "Flat-bottom pour-over or immersion at 93°C for syrupy stone-fruit caramel.",
    story: "The French Bourbon island lineage—parent of countless modern cultivars and café classics.",
    imageUrl: "/assets/images/varietals/bourbon.png",
    palette: {
      pennantBg: "#b56b1d",
      ribbonBg: "#5c3416",
      ribbonShadow: "#2e190a",
      sunInner: "#fdf0c4",
      sunMid: "#eab85b",
      sunOuter: "#be7724",
    },
  },
  {
    id: "typica",
    kind: "varietal",
    cardNumber: 3,
    name: "Typica",
    subtitle: "Original Arabica Line",
    lineage: "typica-family",
    lineageLabel: "Typica Family",
    plantHabit: "Tall · elegant",
    famousFor: "Clean tea clarity",
    rarityBadge: "Heritage",
    tastingNotes: ["Black tea", "Honey", "Lemon", "Almond"],
    cupProfile: { acidity: 4, sweetness: 3, body: 2 },
    brewTip: "Chemex or Kalita at 94°C keeps Typica’s tea-like elegance crystalline.",
    story: "The foundational Arabica line that traveled from Yemen across the New World.",
    imageUrl: "/assets/images/varietals/typica.png",
    palette: {
      pennantBg: "#3d6b8a",
      ribbonBg: "#3d3326",
      ribbonShadow: "#1e1912",
      sunInner: "#eef4f8",
      sunMid: "#a8c4d4",
      sunOuter: "#4a738c",
    },
  },
  {
    id: "sl28",
    kind: "varietal",
    cardNumber: 4,
    name: "SL28",
    subtitle: "Kenya’s Blackcurrant Icon",
    lineage: "heirloom",
    lineageLabel: "Selection",
    plantHabit: "Drought-hardy",
    famousFor: "Berry snap",
    rarityBadge: "Icon",
    tastingNotes: ["Cherry", "Black tea", "Strawberry", "Herbal"],
    cupProfile: { acidity: 5, sweetness: 4, body: 3 },
    brewTip: "V60 at 1:16 and 94°C lights up SL28’s electric berry acidity.",
    story: "Scott Labs selection that defines Kenyan cup character—savory-sweet and sparkling.",
    imageUrl: "/assets/images/varietals/sl28.png",
    palette: {
      pennantBg: "#8b1e3f",
      ribbonBg: "#1c5a4f",
      ribbonShadow: "#0e2f29",
      sunInner: "#fce1e8",
      sunMid: "#d97a9a",
      sunOuter: "#8b1e3f",
    },
  },
  {
    id: "pacamara",
    kind: "varietal",
    cardNumber: 5,
    name: "Pacamara",
    subtitle: "Giant Cherry Hybrid",
    lineage: "hybrid",
    lineageLabel: "Hybrid",
    plantHabit: "Huge cherries",
    famousFor: "Floral bomb",
    rarityBadge: "Showpiece",
    tastingNotes: ["Cherry", "Jasmine", "Strawberry", "Rose"],
    cupProfile: { acidity: 4, sweetness: 5, body: 4 },
    brewTip: "Slightly coarser grind and 92°C keeps Pacamara’s florals sweet, not wild.",
    story: "Pacas × Maragogipe hybrid prized for massive cherries and competition-stage florals.",
    imageUrl: "/assets/images/varietals/pacamara.png",
    palette: {
      pennantBg: "#c4416b",
      ribbonBg: "#2c4c3e",
      ribbonShadow: "#15261f",
      sunInner: "#fce8ef",
      sunMid: "#e89ab4",
      sunOuter: "#c4416b",
    },
  },
  {
    id: "caturra",
    kind: "varietal",
    cardNumber: 6,
    name: "Caturra",
    subtitle: "Compact Bourbon Mutant",
    lineage: "bourbon-family",
    lineageLabel: "Bourbon Family",
    plantHabit: "Dwarf · high yield",
    famousFor: "Bright citrus",
    rarityBadge: "Workhorse",
    tastingNotes: ["Lemon", "Orange", "Caramel", "Almond"],
    cupProfile: { acidity: 4, sweetness: 4, body: 3 },
    brewTip: "Reliable on any pour-over at 93°C—lean into citrus with a finer grind.",
    story: "Natural Bourbon mutation that densified Latin American farms without losing sweetness.",
    imageUrl: "/assets/images/varietals/caturra.png",
    palette: {
      pennantBg: "#d4a017",
      ribbonBg: "#1d6a54",
      ribbonShadow: "#0e352a",
      sunInner: "#fff4d0",
      sunMid: "#e8c85a",
      sunOuter: "#b8860b",
    },
  },
  {
    id: "pink-bourbon",
    kind: "varietal",
    cardNumber: 7,
    name: "Pink Bourbon",
    subtitle: "Candy-Floral Modern Star",
    lineage: "bourbon-family",
    lineageLabel: "Bourbon Family",
    plantHabit: "Pink cherries",
    famousFor: "Candy florals",
    rarityBadge: "Specialty Star",
    tastingNotes: ["Rose", "Jasmine", "Peach", "Vanilla"],
    cupProfile: { acidity: 4, sweetness: 5, body: 3 },
    brewTip: "Cooler 90°C brew preserves Pink Bourbon’s perfume without candy-shop mud.",
    story: "Colombia’s pink-cherry sensation—competition darling with confectionary florals.",
    imageUrl: "/assets/images/varietals/pink-bourbon.png",
    palette: {
      pennantBg: "#d46a8c",
      ribbonBg: "#5c3416",
      ribbonShadow: "#2e190a",
      sunInner: "#fce8f0",
      sunMid: "#e8a0b8",
      sunOuter: "#d46a8c",
    },
  },
  {
    id: "catimor",
    kind: "varietal",
    cardNumber: 8,
    name: "Catimor",
    subtitle: "Hardy Cocoa Hybrid",
    lineage: "hybrid",
    lineageLabel: "Hybrid",
    plantHabit: "Disease-resistant",
    famousFor: "Cocoa spice",
    rarityBadge: "Resilient",
    tastingNotes: ["Dark chocolate", "Clove", "Toast", "Caramel"],
    cupProfile: { acidity: 2, sweetness: 4, body: 5 },
    brewTip: "Espresso or Moka Pot amplifies Catimor’s cocoa and spice; milk drinks shine.",
    story: "Caturra × Timor hybrid built for rust resistance—bold cups across Asia and Latin America.",
    imageUrl: "/assets/images/varietals/catimor.png",
    palette: {
      pennantBg: "#5b3a29",
      ribbonBg: "#3d3326",
      ribbonShadow: "#1e1912",
      sunInner: "#f0e4d4",
      sunMid: "#c4a078",
      sunOuter: "#7a5235",
    },
  },
];

export const ALL_COLLECTIBLE_CARDS: CollectibleCard[] = [
  ...ORIGIN_CARDS,
  ...PROCESS_CARDS,
  ...VARIETAL_CARDS,
];

const ORIGIN_BY_ID = new Map(ORIGIN_CARDS.map((card) => [card.id, card]));
const PROCESS_BY_ID = new Map(PROCESS_CARDS.map((card) => [card.id, card]));
const VARIETAL_BY_ID = new Map(VARIETAL_CARDS.map((card) => [card.id, card]));
const COLLECTIBLE_BY_ID = new Map(
  ALL_COLLECTIBLE_CARDS.map((card) => [card.id, card]),
);

export function getOriginCard(id?: string | null): OriginCard | undefined {
  if (!id) return undefined;
  return ORIGIN_BY_ID.get(id);
}

export function getProcessCard(id?: string | null): ProcessCard | undefined {
  if (!id) return undefined;
  return PROCESS_BY_ID.get(id);
}

export function getVarietalCard(id?: string | null): VarietalCard | undefined {
  if (!id) return undefined;
  return VARIETAL_BY_ID.get(id);
}

export function getCollectibleCard(
  id?: string | null,
): CollectibleCard | undefined {
  if (!id) return undefined;
  return COLLECTIBLE_BY_ID.get(id);
}

/**
 * Combines characteristic tasting notes from origin, process, and varietal
 * so brewers immediately get guided flavor notes when logging a cup.
 */
export function getSuggestedNotesForBrew(
  originId?: string | null,
  processId?: string | null,
  varietalId?: string | null,
): string[] {
  const origin = getOriginCard(originId);
  const process = getProcessCard(processId);
  const varietal = getVarietalCard(varietalId);
  const seen = new Set<string>();
  const merged: string[] = [];

  for (const note of [
    ...(origin?.tastingNotes ?? []),
    ...(process?.tastingNotes ?? []),
    ...(varietal?.tastingNotes ?? []),
  ]) {
    if (!seen.has(note)) {
      seen.add(note);
      merged.push(note);
    }
  }
  return merged;
}

export function getVariantMeta(tier: CollectibleVariantTier): VariantMeta {
  return VARIANT_META[tier];
}

export function summarizeCollectibleProgress(
  card: Pick<CollectibleCard, "id" | "kind">,
  logs: BrewLogEntry[],
): CollectibleProgress {
  const matching = logs.filter((entry) => {
    if (card.kind === "origin") return entry.originId === card.id;
    if (card.kind === "process") return entry.processId === card.id;
    return entry.varietalId === card.id;
  });

  const brewCount = matching.length;
  if (brewCount === 0) {
    return {
      brewCount: 0,
      bestRating: null,
      avgRating: null,
      lastTasteLabel: null,
      loggedNotes: [],
      brewersUsed: [],
      tier: "uncharted",
      nextTier: "first-press",
      brewsToNextTier: VARIANT_THRESHOLDS.firstPress,
      isUnlocked: false,
      isFoil: false,
      isHolo: false,
      isGold: false,
    };
  }

  let bestRating = 0;
  let ratingSum = 0;
  let hasBalancedFiveStar = false;
  const noteCounts = new Map<string, number>();
  const brewersSet = new Set<string>();

  for (const entry of matching) {
    if (entry.rating > bestRating) bestRating = entry.rating;
    ratingSum += entry.rating;
    if (entry.rating >= 5 && Math.abs(entry.taste) < 0.25) {
      hasBalancedFiveStar = true;
    }
    brewersSet.add(entry.brewer);
    for (const note of entry.notes) {
      noteCounts.set(note, (noteCounts.get(note) ?? 0) + 1);
    }
  }

  const avgRating = Number((ratingSum / brewCount).toFixed(1));
  const sortedByDate = [...matching].sort(
    (a, b) => new Date(b.brewedAt).getTime() - new Date(a.brewedAt).getTime(),
  );
  const lastTasteLabel = tasteLabel(sortedByDate[0].taste);

  const loggedNotes = [...noteCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 4)
    .map(([note]) => note);

  let tier: CollectibleVariantTier = "first-press";
  let nextTier: CollectibleVariantTier | null = "reserve";
  let brewsToNextTier = Math.max(0, VARIANT_THRESHOLDS.reserve - brewCount);

  if (
    brewCount >= VARIANT_THRESHOLDS.mythicGold ||
    (brewCount >= VARIANT_THRESHOLDS.holo && (hasBalancedFiveStar || avgRating >= 4.7))
  ) {
    tier = "mythic-gold";
    nextTier = null;
    brewsToNextTier = 0;
  } else if (brewCount >= VARIANT_THRESHOLDS.holo) {
    tier = "holo";
    nextTier = "mythic-gold";
    brewsToNextTier = Math.max(0, VARIANT_THRESHOLDS.mythicGold - brewCount);
  } else if (brewCount >= VARIANT_THRESHOLDS.reserve) {
    tier = "reserve";
    nextTier = "holo";
    brewsToNextTier = Math.max(0, VARIANT_THRESHOLDS.holo - brewCount);
  }

  return {
    brewCount,
    bestRating,
    avgRating,
    lastTasteLabel,
    loggedNotes,
    brewersUsed: [...brewersSet],
    tier,
    nextTier,
    brewsToNextTier,
    isUnlocked: true,
    isFoil: tier === "reserve" || tier === "holo" || tier === "mythic-gold",
    isHolo: tier === "holo" || tier === "mythic-gold",
    isGold: tier === "mythic-gold",
  };
}
