// Jonna (DiceBear) default avatar for employees without an uploaded photo.
// Same seed, same avatar forever: seed from a stable non-personal employee id.
// Outfits default to hospitality-friendly variants; background matches the portal brand tint.
// Docs: https://www.dicebear.com/styles/jonna/
const DICEBEAR_BASE = "https://api.dicebear.com/11.x/jonna/svg";

// Hospitality-friendly outfit pool used for default avatars.
const DEFAULT_OUTFITS = [
  "blazer",
  "polo",
  "shirt",
  "cardigan",
  "workVest",
  "apron",
  "tie",
  "bowTie",
];

// Hairstyles the default avatar draws from when gender is not set.
const NEUTRAL_HAIRS = [
  "bob",
  "curly",
  "wavy",
  "crop",
  "fade",
  "sidePart",
  "long",
  "curls",
];

// Default hairstyle pools used to guess gender only when no custom avatar is saved.
// This never appears as a visible label anywhere — it only affects the initial look.
const GENDER_HAIRS = {
  male: ["buzz", "crop", "fade", "sidePart", "quiff", "undercut", "shag", "curtains"],
  female: [
    "long",
    "bob",
    "ponytail",
    "braid",
    "spaceBuns",
    "lowBun",
    "twinBraids",
    "curlyBob",
  ],
};

const DEFAULT_BACKGROUND = "f5e6f7";

// Deterministic pick from a pool so the same employee always gets the same look.
const pickFromPool = (id, pool) => {
  let hash = 0;
  const str = String(id);
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return pool[Math.abs(hash) % pool.length];
};

const encodeList = (value) => {
  if (Array.isArray(value)) return value.join(",");
  return String(value);
};

// DiceBear's API accepts comma-separated option lists but rejects an encoded
// comma (%2C), so build the query string and keep commas literal.
const encodeParam = (value) =>
  encodeURIComponent(String(value)).replace(/%2C/g, ",");

export const buildJonnaAvatarUrl = (personOrId, custom = {}) => {
  const id =
    typeof personOrId === "object" && personOrId !== null
      ? personOrId.id ?? personOrId.user_id
      : personOrId;
  if (!id) throw new Error("buildJonnaAvatarUrl: employee id is required");

  const seed = `employee-${id}`;
  const gender =
    typeof personOrId === "object" && personOrId !== null
      ? personOrId.gender
      : undefined;

  // Only pick a gendered default hairstyle when no custom config is saved.
  const clothesVariant =
    custom.clothesVariant && typeof custom.clothesVariant !== "undefined"
      ? custom.clothesVariant
      : DEFAULT_OUTFITS.join(",");

  let hairVariant = custom.hairVariant;
  if (!hairVariant && gender) {
    const pool = GENDER_HAIRS[gender] || NEUTRAL_HAIRS;
    hairVariant = pickFromPool(id, pool);
  } else if (!hairVariant) {
    hairVariant = pickFromPool(id, NEUTRAL_HAIRS);
  }

  const params = {
    seed,
    ...custom,
    clothesVariant,
    hairVariant,
    backgroundColor: custom.backgroundColor ?? DEFAULT_BACKGROUND,
  };

  // Default to clean-shaven; only show facial hair when it was explicitly chosen.
  if (params.facialHairProbability === undefined) {
    params.facialHairProbability = custom.facialHairVariant ? 100 : 0;
  }
  // Accessories that only render by probability must be fully visible when the
  // employee explicitly picked a variant (glasses, earrings, hearing aid, etc.).
  const PROBABILITY_PAIRS = {
    glassesVariant: "glassesProbability",
    facialHairVariant: "facialHairProbability",
    earringsVariant: "earringsProbability",
    detailsVariant: "detailsProbability",
    eyebrowsVariant: "eyebrowsProbability",
    hearingAidVariant: "hearingAidProbability",
  };
  for (const [variantKey, probKey] of Object.entries(PROBABILITY_PAIRS)) {
    if (custom[variantKey] && params[probKey] === undefined) {
      params[probKey] = 100;
    }
  }

  const qs = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeParam(encodeList(value))}`)
    .join("&");

  return `${DICEBEAR_BASE}?${qs}`;
};

// Default avatar shown when there is no uploaded photo and no saved custom config.
// Gender comes from the loaded profile so the default look is stable per person.
export const defaultJonnaAvatarUrl = (person) => buildJonnaAvatarUrl(person);
