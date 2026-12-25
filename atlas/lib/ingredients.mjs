// Reads ingredient lists and matches ingredient ideas ("oats", "added sugar") against them.
// Shared by the data build, the tests and, later, the browser.

const ALLERGEN = 'milk|dairy|eggs?|fish|shellfish|crustacean|tree nuts?|nuts?|peanuts?|almonds?|cashews?|walnuts?|pecans?|hazelnuts?|pistachios?|macadamias?|coconuts?|wheat|gluten|soy(?:beans?)?|sesame';

/** DR-7b: drop allergen statements, keep "contains 2% or less of", which lists real ingredients. */
export function stripStatements(text) {
  return text
    // "Vegetable oil (may contain one or more of: corn, sunflower)" lists real possible ingredients, not a warning.
    .replace(/\b(?:may )?contains?\s+(?:one or more|any|either)(?:\s+more)?(?:\s+of)?(?:\s+the)?(?:\s+following)?(?:\s+oils?)?\s*:?/gi, ' ')
    .replace(/\b(?:contains|less than|and)?\s*(?:contains\s+)?(?:less than\s+)?\d+(?:\.\d+)?\s*%\s*(?:or less|or fewer)?\s*(?:of\s+)?(?:each\s+)?(?:of\s+)?(?:the\s+following)?\s*:?/gi, m => (/contain|less/i.test(m) ? ', ' : m))
    .replace(/[([]\s*may (?:also )?contain[^)\]]*[)\]]/gi, ' ')
    .replace(/\b(?:may (?:also )?contain|manufactured (?:in|on)|made (?:in|on) (?:a|shared|equipment)|produced (?:in|on)|processed (?:in|on)|packaged (?:in|on)|allergens?(?: information)?\s*:)[^.]*(?:\.|$)/gi, '. ')
    .replace(new RegExp(`\\bcontains\\s*:[^.]*(?:\\.|$)`, 'gi'), '. ')
    .replace(new RegExp(`(^|[.)\\]*]\\s*)contains\\s+(?:${ALLERGEN})\\b[^.]*(?:\\.|$)`, 'gi'), '$1. ');
}

const OPEN = '([{', CLOSE = ')]}';

/** Splits on commas outside brackets and keeps sub-ingredients linked to their parent (DR-8). */
export function parseIngredients(text) {
  const parse = s => {
    const items = [];
    let depth = 0, name = '', inner = '';
    const push = () => {
      const clean = name.toLowerCase().replace(/[*†‡+•|"]/g, ' ').replace(/^\s*(?:ingredients?|and|or)\s*:?\s+/i, '').replace(/\s+/g, ' ').replace(/^[\s.:;-]+|[\s.:;-]+$/g, '');
      const sub = inner ? parse(inner) : [];
      if (/^(?:other |all )?ingredients?$/.test(clean)) { name = ''; items.push(...sub); inner = ''; return; }
      if (clean) items.push(sub.length ? { name: clean, sub } : { name: clean });
      else items.push(...sub);
      name = ''; inner = '';
    };
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (OPEN.includes(ch)) { if (depth++ > 0) inner += ch; else if (inner) inner += ', '; continue; }
      if (CLOSE.includes(ch)) { if (depth > 0 && --depth > 0) inner += ch; continue; }
      if (depth > 0) { inner += ch; continue; }
      if (ch === ',' || ch === ';' || (ch === '.' && !/\d/.test(s[i + 1] ?? '')) || (ch === ':' && name.trim())) { push(); continue; }
      name += ch;
    }
    push();
    return items;
  };
  return parse(stripStatements(text));
}

/** True when the label has lost its commas, so its ingredients can be searched but not counted. */
export const missingCommas = items => items.some(it => it.name.split(/ and\/or | or /).some(s => s.split(' ').length >= 9 || (s.match(/\borganic\b/g) ?? []).length > 1));

/** How many ingredients a shopper would count. Blends of oil or enriched flour are one ingredient; other mixes count their parts. */
export function countIngredients(items) {
  return items.reduce((n, it) => {
    if (it.sub && !/\boils?\b|\bflour\b|\bshortening\b|\bvitamins?\b/.test(it.name)) return n + countIngredients(it.sub);
    return n + (/flavo|glycerides|and\/or|\boils?\b.*\boils?\b/.test(it.name) ? 1 : it.name.split(/ (?:and|&) /).length);
  }, 0);
}

/** Every ingredient and sub-ingredient name, with oil blends expanded: "vegetable oil (corn, canola)" also gives "corn oil". */
export function flatten(items, parent = '') {
  const out = [];
  for (const it of items) {
    const inOil = /\boils?\b/.test(parent) && !/\boils?\b/.test(it.name) && /^(?:(?:high|mid|oleic|expeller|pressed|organic|refined|partially|hydrogenated|and|or|and\/or)[\s-]+)*(?:rapeseed|canola|corn|sunflower|safflower|soybean|soy|palm|palm kernel|cottonseed|peanut|olive|coconut|avocado|rice bran|sesame|grapeseed)(?:\b.*)$/.test(it.name) && !/lecithin/.test(it.name);
    out.push({ name: inOil ? `${it.name} oil` : it.name, leaf: !it.sub });
    if (it.sub) out.push(...flatten(it.sub, it.name));
  }
  return out;
}

const c = (id, label, words, match, extra = {}) => ({ id, label, words, match, ...extra });
const oil = x => new RegExp(`\\b${x}(?: (?:seed|kernel|fruit))?(?: ?(?:and\\/or|and|or|&|\\/) ?[a-z ]+)? oils?\\b|\\boils? of ${x}\\b`);

/** Reviewed list. `words` are what people type, `match` is what labels print. */
export const CONCEPTS = [
  c('oats', 'oats', ['oats', 'oat', 'oatmeal', 'rolled oats'], /\boats?\b|\boatmeal\b/),
  c('walnuts', 'walnuts', ['walnuts', 'walnut'], /\bwalnuts?\b/, { allergen: 'tree nuts' }),
  c('almonds', 'almonds', ['almonds', 'almond'], /\balmonds?\b/, { allergen: 'tree nuts' }),
  c('cashews', 'cashews', ['cashews', 'cashew'], /\bcashews?\b/, { allergen: 'tree nuts' }),
  c('pecans', 'pecans', ['pecans', 'pecan'], /\bpecans?\b/, { allergen: 'tree nuts' }),
  c('hazelnuts', 'hazelnuts', ['hazelnuts', 'hazelnut'], /\bhazelnuts?\b|\bfilberts?\b/, { allergen: 'tree nuts' }),
  c('peanuts', 'peanuts', ['peanuts', 'peanut'], /\bpeanuts?\b(?! (?:oil|flavor))/, { allergen: 'peanuts' }),
  c('nuts', 'nuts', ['nuts', 'nut'], /\b(?:walnuts?|almonds?|cashews?|pecans?|hazelnuts?|filberts?|pistachios?|macadamias?|peanuts?|brazil nuts?|pine nuts?|tree nuts?)\b(?! oil)/, { allergen: 'tree nuts', group: true }),
  c('pumpkin-seeds', 'pumpkin seeds', ['pumpkin seeds', 'pumpkin seed', 'pepitas', 'pepita'], /\bpumpkin (?:seeds?|kernels?)\b|\bpepitas?\b/),
  c('sunflower-seeds', 'sunflower seeds', ['sunflower seeds', 'sunflower seed'], /\bsunflower (?:seeds?|kernels?)\b(?! oil)/),
  c('chia', 'chia seeds', ['chia seeds', 'chia'], /\bchia\b/),
  c('flax', 'flax seeds', ['flax seeds', 'flaxseed', 'flax'], /\bflax ?(?:seeds?|meal)?\b/),
  c('coconut', 'coconut', ['coconut', 'coconuts'], /\bcoconuts?\b/),
  c('raisins', 'raisins', ['raisins', 'raisin'], /\braisins?\b/),
  c('cranberries', 'cranberries', ['cranberries', 'cranberry'], /\bcranberr(?:y|ies)\b/),
  c('strawberries', 'strawberries', ['strawberries', 'strawberry'], /\bstrawberr(?:y|ies)\b(?! flavor)/),
  c('blueberries', 'blueberries', ['blueberries', 'blueberry'], /\bblueberr(?:y|ies)\b(?! flavor)/),
  c('chocolate', 'chocolate', ['chocolate', 'cocoa', 'cacao'], /\bchocolate\b|\bcocoa\b|\bcacao\b/),
  c('honey', 'honey', ['honey'], /\bhoney\b(?! (?:flavor|roasted flavor))/),
  c('maple', 'maple', ['maple', 'maple syrup'], /\bmaple\b(?: syrup\b)?(?! flavor)/),
  c('onion', 'onion', ['onion', 'onions'], /\bonions?\b/, { vague: 'seasoning' }),
  c('garlic', 'garlic', ['garlic'], /\bgarlic\b/, { vague: 'seasoning' }),
  c('olive-oil', 'olive oil', ['olive oil'], oil('olive'), { vague: 'oil', plain: /\b(?:extra|virgin|cold|pressed|extracted|refined|pomace|light|tasting|composed|blend|italian|greek|imported|unrefined)\b/g }),
  c('avocado-oil', 'avocado oil', ['avocado oil'], oil('avocado'), { vague: 'oil', plain: /\b(?:extra|virgin|cold|pressed|refined|unrefined)\b/g }),
  c('sunflower-oil', 'sunflower oil', ['sunflower oil'], oil('sunflower'), { vague: 'oil' }),
  c('palm-oil', 'palm oil', ['palm oil', 'palm'], /\bpalm\b(?! sugar)|\bpalmolein\b/, { vague: 'oil' }),
  c('canola-oil', 'canola oil', ['canola oil', 'canola', 'rapeseed oil'], /\bcanola\b|\brapeseed\b/, { vague: 'oil' }),
  c('soybean-oil', 'soybean oil', ['soybean oil'], oil('soy(?:a )?(?:bean)?'), { vague: 'oil' }),
  c('hfcs', 'high fructose corn syrup', ['high fructose corn syrup', 'hfcs'], /\bhigh fructose corn syrup\b|\bhfcs\b/),
  c('sucralose', 'sucralose', ['sucralose', 'splenda'], /\bsucralose\b|\bsplenda\b/),
  c('stevia', 'stevia', ['stevia'], /\bstevia\b|\bsteviol\b|\breb(?:audioside)?[ -]?[a-m]\b/),
  c('sweeteners', 'low-calorie sweeteners', ['artificial sweeteners', 'artificial sweetener', 'sweeteners'], /\bsucralose\b|\bsplenda\b|\baspartame\b|\bacesulfame\b|\bsaccharin\b|\bneotame\b|\bstevia\b|\bsteviol\b|\bmonk ?fruit\b|\berythritol\b|\ballulose\b/, { group: true }),
  c('added-sugar', 'added sugar', [], /\bsugars?\b(?! alcohol)|\bsyrups?\b|\bhoney\b|\bdextrose\b|\bfructose\b|\bglucose\b|\bsucrose\b|\bmaltose\b|\bmolasses\b|\bagave\b|\bcane juice\b|(?<!\b(?:lemon|lime) )\bjuice concentrates?\b|\bnectar\b|\bjaggery\b/, { group: true }),
  c('salt', 'salt', ['salt'], /\bsalt\b/),
  c('milk', 'milk', ['milk', 'dairy'], /\b(?<!coconut |almond |oat |soy |cashew |rice )milk\b(?!fat free)|\bwhey\b|\bcasein(?:ate)?\b|\bcream\b(?! of)|\bcheese\b|\bbutter(?:milk)?\b(?<!(?:peanut|almond|cashew|cocoa|nut|seed) butter)/, { allergen: 'milk', group: true }),
  c('egg', 'egg', ['egg', 'eggs'], /\beggs?\b/, { allergen: 'egg' }),
  c('wheat', 'wheat', ['wheat'], /\bwheat\b/, { allergen: 'wheat' }),
  c('soy', 'soy', ['soy', 'soybeans'], /\bsoy(?:a|beans?)?\b/, { allergen: 'soy' }),
  c('sesame', 'sesame', ['sesame', 'tahini'], /\bsesame\b|\btahini\b/, { allergen: 'sesame' }),
  c('sugar', 'sugar', ['cane sugar'], /\bsugar\b(?! alcohol)/),
  c('corn-syrup', 'corn syrup', ['corn syrup'], /\bcorn syrup\b/),
  c('molasses', 'molasses', ['molasses'], /\bmolasses\b/),
  c('dextrose', 'dextrose', ['dextrose'], /\bdextrose\b/),
  c('maltodextrin', 'maltodextrin', ['maltodextrin'], /\bmaltodextrin\b/),
  c('natural-flavor', 'natural flavor', ['natural flavor', 'natural flavors'], /\bnatural (?:[a-z]+ (?:and|&) [a-z]+ )?flavou?r/),
  c('spices', 'spices', ['spices', 'spice'], /\bspices?\b/),
  c('corn', 'corn', ['corn'], /\bcorn\b(?! (?:syrup|starch|oil))|\bcornmeal\b/),
  c('rice', 'rice', ['rice'], /\brice\b(?! (?:syrup|bran oil))/, { plain: /\b(?:long|short|medium|grain|brown|white|black|red|basmati|jasmine|sushi|parboiled|precooked|hom|mali|thai|indian)\b/g }),
  c('potatoes', 'potatoes', ['potatoes', 'potato'], /(?<!sweet )\bpotato(?:es)?\b(?! starch)/),
  c('tomatoes', 'tomatoes', ['tomatoes', 'tomato'], /\btomato(?:es)?\b/),
  c('basil', 'basil', ['basil'], /\bbasil\b/),
  c('black-pepper', 'black pepper', ['black pepper'], /\bblack pepper\b/),
  c('vinegar', 'vinegar', ['vinegar'], /\bvinegar\b/),
  c('yeast', 'yeast', ['yeast'], /\byeast\b(?! extract)/),
  c('cinnamon', 'cinnamon', ['cinnamon'], /\bcinnamon\b/),
  c('vanilla', 'vanilla', ['vanilla'], /\bvanilla\b(?! flavor)/),
  c('citric-acid', 'citric acid', ['citric acid'], /\bcitric acid\b/),
  c('msg', 'MSG', ['msg', 'monosodium glutamate'], /\bmonosodium glutamate\b/),
  c('xanthan-gum', 'xanthan gum', ['xanthan gum'], /\bxanthan\b/),
  c('pectin', 'pectin', ['pectin'], /\bpectin\b/),
  c('soy-lecithin', 'soy lecithin', ['soy lecithin'], /\bsoy(?:a|bean)? lecithin\b/, { allergen: 'soy' }),
  c('corn-oil', 'corn oil', ['corn oil'], oil('corn'), { vague: 'oil' }),
  c('cottonseed-oil', 'cottonseed oil', ['cottonseed oil'], /\bcottonseed\b/, { vague: 'oil' }),
  c('butter', 'butter', ['butter'], /\bbutter\b(?<!(?:peanut|almond|cashew|cocoa|cacao|nut|seed|shea|sunflower|apple) butter)/, { allergen: 'milk' }),
  c('cheese', 'cheese', ['cheese'], /\bcheeses?\b/, { allergen: 'milk' }),
  c('cream', 'cream', ['cream'], /\bcream\b(?! of)(?<!(?:coconut|cashew) cream)/, { allergen: 'milk' }),
  c('beef', 'beef', ['beef'], /\bbeef\b/),
  // Bacon and ham are pork unless the label says turkey, beef or another kind.
  c('pork', 'pork', ['pork'], /\bpork\b|(?<!\b(?:turkey|beef|chicken|duck|lamb|vegan|plant-based|meatless|imitation) (?:[a-z]+ )?)\b(?:bacon|ham|prosciutto|pancetta|guanciale|lard)\b(?! (?:flavor|type|style|seasoning))/),
  c('chicken', 'chicken', ['chicken'], /\bchicken\b/),
  c('turkey', 'turkey', ['turkey'], /\bturkey\b/),
  c('bacon', 'bacon', ['bacon'], /\bbacon\b/),
  c('ham', 'ham', ['ham'], /\bham\b/),
  c('pepperoni', 'pepperoni', ['pepperoni'], /\bpepperoni\b/),
  c('shrimp', 'shrimp', ['shrimp'], /\bshrimps?\b/, { allergen: 'shellfish' }),
  c('beans', 'beans', ['beans', 'bean'], /(?<!(?:vanilla|cocoa|cacao|coffee|soy|soya|guar|locust|carob|green) )\bbeans?\b(?! gum)/),
  c('chickpeas', 'chickpeas', ['chickpeas', 'garbanzo beans'], /\bchick ?peas?\b|\bgarbanzos?\b/),
  c('lentils', 'lentils', ['lentils'], /\blentils?\b/),
  c('mushrooms', 'mushrooms', ['mushrooms', 'mushroom'], /\bmushrooms?\b/),
  c('spinach', 'spinach', ['spinach'], /\bspinach\b/),
  c('broccoli', 'broccoli', ['broccoli'], /\bbroccoli\b/),
  c('carrots', 'carrots', ['carrots', 'carrot'], /\bcarrots?\b/),
  c('peas', 'peas', ['peas'], /(?<!chick )\bpeas\b/),
  c('celery', 'celery', ['celery'], /\bcelery\b/),
  c('lemon', 'lemon', ['lemon', 'lemons'], /\blemons?\b/),
  c('lime', 'lime', ['lime', 'limes'], /\blimes?\b/),
  c('ginger', 'ginger', ['ginger'], /\bginger\b/),
  c('turmeric', 'turmeric', ['turmeric'], /\bturmeric\b/),
  c('apples', 'apples', ['apples', 'apple'], /\bapples?\b/),
  c('bananas', 'bananas', ['bananas', 'banana'], /\bbananas?\b/),
  c('oranges', 'oranges', ['oranges', 'orange'], /\boranges?\b(?! (?:b|\d))/),
  c('peaches', 'peaches', ['peaches', 'peach'], /\bpeach(?:es)?\b/),
  c('pears', 'pears', ['pears', 'pear'], /\bpears?\b/),
  c('pineapple', 'pineapple', ['pineapple'], /\bpineapples?\b/),
  c('mango', 'mango', ['mango', 'mangoes'], /\bmango(?:e?s)?\b/),
  c('cherries', 'cherries', ['cherries', 'cherry'], /\bcherr(?:y|ies)\b(?! (?:flavor|pepper))/),
  c('raspberries', 'raspberries', ['raspberries', 'raspberry'], /\braspberr(?:y|ies)\b(?! flavor)/),
  c('dates', 'dates', ['dates'], /\bdates?\b/),
  c('coffee', 'coffee', ['coffee'], /\bcoffee\b/),
  c('tea', 'tea', ['tea'], /\bteas?\b/),
  c('caffeine', 'caffeine', ['caffeine'], /\bcaffeine\b/),
  c('aspartame', 'aspartame', ['aspartame'], /\baspartame\b/),
  c('erythritol', 'erythritol', ['erythritol'], /\berythritol\b/),
  c('carrageenan', 'carrageenan', ['carrageenan'], /\bcarr?ageenan\b/),
  c('guar-gum', 'guar gum', ['guar gum'], /\bguar\b/),
  c('gelatin', 'gelatin', ['gelatin'], /\bgelatin\b/),
  c('nitrites', 'nitrites or nitrates', ['nitrites', 'nitrite', 'nitrates', 'nitrate', 'sodium nitrite'], /\bnitr[ia]tes?\b/),
  c('sulfites', 'sulfites', ['sulfites', 'sulfite', 'sulfur dioxide'], /\bbi?sul(?:f|ph)ites?\b|\b(?:meta)?(?:bi)?sul(?:f|ph)ites?\b|\bsul(?:f|ph)ur dioxide\b/),
  c('phosphates', 'phosphates', ['phosphates', 'phosphate'], /phosphates?\b/),
  c('caramel-color', 'caramel color', ['caramel color', 'caramel coloring'], /\bcaramel colou?r/),
  c('sodium-benzoate', 'sodium benzoate', ['sodium benzoate'], /\bsodium benzoate\b/),
  c('potassium-sorbate', 'potassium sorbate', ['potassium sorbate'], /\bpotassium sorbate\b/),
  c('tuna', 'tuna', ['tuna'], /\btuna\b/, { allergen: 'fish', plain: /\b(?:light|white|solid|chunk|albacore|skipjack|yellowfin|wild|caught|pack|fish)\b/g }),
  c('water', 'water', ['water'], /\bwater\b/, { group: true }),
  c('modified-starch', 'modified starch', ['modified starch', 'modified corn starch', 'modified food starch'], /\bmodified (?:[a-z]+ )?starch\b/),
  c('enriched-flour', 'enriched flour', ['enriched flour', 'white flour'], /\benriched\b.*\bflour\b/),
  c('coconut-oil', 'coconut oil', ['coconut oil'], oil('coconut'), { vague: 'oil' }),
  c('peanut-oil', 'peanut oil', ['peanut oil'], oil('peanut'), { vague: 'oil' }),
  c('hydrogenated', 'hydrogenated oil', ['hydrogenated oil', 'hydrogenated oils'], /\bhydrogenated\b/),
  c('artificial-colors', 'artificial colors', ['artificial colors', 'artificial color', 'artificial coloring', 'food dye', 'food dyes', 'dyes', 'food coloring'], /\b(?:red|yellow|blue|green)\s*(?:no\b\s*|#\s*)?\d+\b|\bfd ?& ?c\b|\bartificial colou?r|\b(?:red|yellow|blue|green) no$/, { group: true }),
  c('oil', 'oil', ['oil', 'oils'], /\boils?\b/, { group: true }),
];
export const CONCEPT_BY_ID = new Map(CONCEPTS.map(x => [x.id, x]));

/** Ingredients that may hide something else, so "no garlic" cannot be confirmed. */
const VAGUE = {
  seasoning: /\bspices?\b|\bnatural (?:[a-z]+ (?:and|&) [a-z]+ )?flavo|\bseasonings?\b|\bflavorings?\b/,
  oil: /^(?:refined |partially hydrogenated |hydrogenated |non-?gmo |organic )*vegetable oils?$/,
};

/** An ingredient the reviewed list does not have, matched as the exact word on the label. */
export function literalConcept(word) {
  const stem = word.replace(/ies$/, 'y').replace(/(?<!s)s$/, '');
  const esc = stem.replace(/[^a-z0-9 -]/g, '').replace(/y$/, '(?:y|ies)');
  return { id: `word:${word}`, label: word, words: [word], match: new RegExp(`\\b${esc}(?:e?s)?\\b`) };
}

export const lists = (product, concept) => product.parts.some(p => concept.match.test(p.name));
export const mayHide = (product, concept) => Boolean(concept.vague) && product.parts.some(p => p.leaf && VAGUE[concept.vague].test(p.name));

const PLAIN = /\b(?:dry|roasted|organic|raw|blanched|unblanched|valencia|runner|spanish|virginia|select|selected|fresh|freshly|ground|whole|usda|us|u s|grade|no|a|1|100%?|deluxe|premium|high|hi|oleic|natural|naturally|pure|unsalted|shelled|toasted|steamed|sprouted|grown|california|georgia|and|the|of|made|from|with)\b|[^a-z]+/g;
/** "Only peanuts": nothing on the label except peanuts and plain describing words. */
export function listsOnly(product, concepts) {
  return product.parts.length > 0 && product.parts.every(p => {
    let rest = p.name;
    for (const k of concepts) rest = rest.replace(new RegExp(k.match.source, 'g'), ' ');
    if (rest === p.name) return false;
    for (const k of concepts) if (k.plain) rest = rest.replace(k.plain, ' ');
    return rest.replace(PLAIN, '') === '';
  });
}
