import { MORE_FOODS } from './foods-more.mjs';
// The first 10 foods (BRD 8.2). `category` + `name` decide what belongs, `skip` removes look-alikes,
// `otherForm` marks forms that are kept but not ranked by default (DR-6).
// `minMass` is the least protein + fat + carbs per 100 g a real product can have (DR-7).
const FIRST_FOODS = [
  { id: 'granola', name: 'Granola', one: 'granola', many: 'granolas', words: ['granola', 'granolas'], minMass: 80,
    category: /^(Cereal|Processed Cereal Products|Snack, Energy & Granola Bars)$/, name_: /granola|muesli/i,
    skip: /raisin bran|bran ?& ?raisin|\bflakes\b|\bbars?\b|\bbites?\b|yogurt|\bkit\b|parfait|cookies?\b|squares|\bbakes\b|\bballs?\b/i, otherForm: /soft baked|muesli/i, kinds: { muesli: /muesli/i } },
  { id: 'cereal', name: 'Breakfast cereal', one: 'cereal', many: 'cereals', words: ['breakfast cereal', 'breakfast cereals', 'cereal', 'cereals'], minMass: 75,
    category: /^(Cereal|Processed Cereal Products)$/, name_: /cereal|flakes|puffs|o's\b|oatmeal|\boats\b|crisps?\b|crunch|squares|shredded|bran\b|grits|cheerios|chex|muesli/i, nameOnlyFor: /^Processed/,
    skip: /granola|\bbars?\b|treats?\b|\bbites?\b|cookies? (?:&|and) cre.*bar|fiber one 70|brownie|snack mix|crispbread|crackers?\b/i, otherForm: /oatmeal|\boats\b|hot cereal|grits|porridge|cream of|farina|muesli/i,
    kinds: { oatmeal: /oatmeal|\boats\b/i } },
  { id: 'bars', name: 'Snack and granola bars', one: 'bar', many: 'bars', words: ['snack bars', 'snack bar', 'granola bars', 'granola bar', 'protein bars', 'protein bar', 'bars', 'bar'], minMass: 70,
    category: /^(Snack, Energy & Granola Bars|Processed Cereal Products)$/, name_: /\bbars?\b/i,
    skip: /frozen|ice cream|\bchips\b|crisps\b.*bag|powder/i, kinds: { 'protein bars': /protein/i, 'granola bars': /granola/i } },
  { id: 'yogurt', name: 'Yogurt', one: 'yogurt', many: 'yogurts', words: ['yogurt', 'yogurts', 'yoghurt', 'yoghurts'], minMass: 0, maxMass: 45,
    category: /^(Yogurt|Yogurt\/Yogurt Substitutes.*)$/, mustList: /cultur|yogh?urt|bulgaricus|acidophilus|thermophilus|probiotic/i, skip: /pretzel|raisin(?:s|ets)?\b.*covered|covered|dip\b|pudding|gelatin/i,
    otherForm: /freeze|dried|\bbark\b|melts|drink|smoothie|kefir|\bshake|tubes?\b|squeeze|pouch|\bbites\b|probiotic shot|lassi/i, kinds: { 'greek yogurt': /greek/i } },
  { id: 'bread', name: 'Bread', one: 'bread', many: 'breads', words: ['bread', 'breads'], minMass: 45,
    category: /^(Breads & Buns|Bread)$/, mustName: /bread|\bloaf\b|loaves|sourdough|\brye\b|pumpernickel|toast|ciabatta|focaccia|brioche|challah|boule|baguette|bagel|\bbuns?\b|\brolls?\b|pita|naan|tortilla|wraps?\b|muffin|croissant/i, skip: /dippin|waffle|mini loaf|\bmix\b|sandwich(?:es)?$|matzo|\bjam\b|jelly|burrito|\bwith (?:dip|cheese dip)|pizza|crackers?\b|cookie|cake|donut|pretzel/i,
    otherForm: /crumbs?|croutons?|stuffing|garlic bread|toast(?:s|ed)?\b(?!.*bread)|tortilla|\bwraps?\b|pita|naan|flat ?bread|lavash|pockets?\b|dough|crostini|bagel|\bbuns?\b|\brolls?\b|muffin|croissant|banana|pumpkin|zucchini|sweet bread|breadsticks?|baguette/i,
    kinds: { 'bagels': /bagel/i, 'buns': /\bbuns?\b/i } },
  { id: 'chips', name: 'Chips and pretzels', one: 'chips product', many: 'chips and pretzels', words: ['chips', 'chip', 'crisps', 'pretzels', 'pretzel'], minMass: 80,
    category: /^(Chips, Pretzels & Snacks|Snacks)$/, name_: /chips?\b|crisps?\b|pretzel|tortilla|puffs|curls/i, nameOnlyFor: /^Snacks$/,
    maxSodium: 4000, notFirst: /^(?:ingredients:\s*)?[^,(]*\bcheese\b/i, mustName: /chips?\b|crisps?\b|pretzel|tortilla|puffs?\b|curls?\b|fries|straws?\b|cheetos|doritos|fritos|pringles|lay'?s|ruffles|tostitos|takis|popchips|funyuns|potato (?:snacks?|stix|scoops)|corn snacks?|tostones|totopos/i, skip: /\bpeas\b|seeds$|freeze[- ]dried|fruit(?:[- ]flavored)? snacks?|gumm(?:y|ies)|jerky|cookies?|chocolate chip|\bdip\b|salsa|popcorn|\bnuts?\b/i, kinds: { 'potato chips': /(?<!sweet )potato (?:chips?|crisps?)|(?<!sweet )potato(?!.*sweet potato).*chips/i, 'tortilla chips': /tortilla/i, pretzels: /pretzel/i } },
  { id: 'crackers', name: 'Crackers', one: 'cracker', many: 'crackers', words: ['crackers', 'cracker'], minMass: 75,
    category: /^(Crackers & Biscotti|Flavored Snack Crackers|Biscuits\/Cookies)$/, name_: /cracker|crisp|matzo|saltine|wafer|crispbread|thins/i, nameOnlyFor: /^Biscuits/,
    mustName: /cracker|crisps?\b|matzoh?|matzah|saltine|\bthins?\b|crispbread|goldfish|cheez-?it|\britz\b|triscuit|crostini|melba|\brusk|flats\b|wafers?\b|toasts?\b/i,
    skip: /\bspread\b|\bcones?\b|candy|crouton|nutella|croissant|biscotti|cookies?|sandwich cookie|graham.*(?:chocolate|s'mores)|\bkit\b/i, otherForm: /meal\b|farfel|crumbs?|crust|graham|animal/i },
  { id: 'pasta-sauce', name: 'Pasta sauce', one: 'pasta sauce', many: 'pasta sauces', words: ['pasta sauce', 'pasta sauces', 'spaghetti sauce', 'tomato sauce', 'marinara sauce', 'marinara'], minMass: 0,
    category: /^(Prepared Pasta & Pizza Sauces|Sauces\/Spreads\/Dips\/Condiments)$/, name_: /pasta sauce|spaghetti sauce|marinara|alfredo|vodka sauce|arrabbiata|pesto|bolognese/i, nameOnlyFor: /^Sauces/,
    skip: /pizza|calcots|apple ?sauce|preserves|\bjam\b|seasoning|\bmix\b|enchilada|taco|\bkit\b/i, otherForm: /pesto|tapenade|bruschetta|passata|\b(?:crushed|peeled|chopped|diced|strained|ground|stewed) tomatoes|tomato (?:puree|paste)|\bpaste$|tomatoes with|tomatoes$/i, kinds: { marinara: /marinara/i } },
  { id: 'nut-butter', name: 'Nut and seed butters', one: 'nut butter', many: 'nut and seed butters', words: ['nut butter', 'nut butters', 'seed butter', 'nut and seed butters'], minMass: 80,
    category: /^(Nut & Seed Butters|.*Spreads.*|Nuts\/Seeds.*)$/, name_: /\b(?:peanut|almond|cashew|sunflower|sun|walnut|pecan|hazelnut|nut|seed|pistachio|soy) ?butters?\b|tahini/i,
    skip: /\bcups?\b.*(?:chocolate|candy)|cookie|cracker|pretzel|\bbars?\b|jelly|sandwich|granola|brownie|filled|covered|trail|\bpowder|powdered/i, 
    // Other forms here are flavors, and stay out of peanut butter counts too. Plain "spreads" such as Skippy count (EM-21).
    flavored: true, otherForm: /choco|cocoa|honey|maple|cinnamon|vanilla|dessert|caramel|bee's knees/i,
    kinds: { 'peanut butter': /peanut butter/i, 'almond butter': /almond butter/i, 'cashew butter': /cashew butter/i } },
  { id: 'dressing', name: 'Salad dressing', one: 'salad dressing', many: 'salad dressings', words: ['salad dressing', 'salad dressings', 'dressing', 'dressings', 'vinaigrette'], minMass: 0,
    category: /^(Salad Dressing & Mayonnaise|Sauces\/Spreads\/Dips\/Condiments)$/, name_: /dressing|vinaigrette/i,
    skip: /mayo|aioli|tartar|\bmix\b|sandwich|\bkit\b|slaw$|stuffing/i, kinds: { ranch: /ranch/i, vinaigrette: /vinaigrette/i } },
];
/** Foods are matched in this order, so the first 10 keep the products they already had. */
export const FOODS = [...FIRST_FOODS, ...MORE_FOODS];
/** How the shelf is arranged. */
export const AISLES = [
  ['Breakfast', ['cereal', 'granola', 'waffles', 'breakfast-sandwiches', 'jam', 'syrup']],
  ['Bakery', ['bread', 'cookies', 'cakes', 'baking-mixes']],
  ['Snacks', ['chips', 'crackers', 'bars', 'nuts', 'dried-fruit']],
  ['Sweets', ['candy', 'chocolate', 'ice-cream', 'pudding']],
  ['Dairy', ['cheese', 'yogurt', 'milk', 'plant-milk', 'cream']],
  ['Drinks', ['juice', 'soda', 'energy-drinks', 'iced-tea', 'drink-mixes']],
  ['Pantry', ['pasta', 'rice', 'beans', 'soup', 'canned-vegetables', 'canned-fruit', 'canned-seafood', 'nut-butter']],
  ['Sauces and seasonings', ['pasta-sauce', 'dressing', 'condiments', 'dips', 'pickles', 'cooking-sauces', 'seasonings', 'oils']],
  ['Frozen meals', ['pizza', 'frozen-dinners', 'frozen-appetizers', 'frozen-vegetables', 'frozen-seafood']],
  ['Meat', ['deli-meat', 'sausages']],
];

export function foodFor(p) {
  for (const f of FOODS) {
    if (!f.category.test(p.category) || f.skip?.test(p.name)) continue;
    if (f.name_ && (!f.nameOnlyFor || f.nameOnlyFor.test(p.category)) && !f.name_.test(p.name)) continue;
    if (f.mustName && !f.mustName.test(p.name)) continue;
    if (f.notFirst?.test(p.ingredients)) continue;
    if (f.mustList && !f.mustList.test(p.name + ' ' + p.ingredients)) continue;
    return f;
  }
  return null;
}
export const FOOD_BY_ID = new Map(FOODS.map(f => [f.id, f]));
