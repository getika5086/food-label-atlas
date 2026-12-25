// One finding for each of the 42 foods added after the first 10. Every number comes from running the linked page's
// own search, so a finding always matches the page it opens. `ok` must hold, or the build stops: headlines make claims.
import { fromParams } from '../lib/url.mjs';
import { run } from '../lib/search.mjs';
import { load } from './load.mjs';
const ask = (food, params) => { const r = run(fromParams(params, food), load(food)); return { n: r.results.length, of: r.total }; };
const share = (food, params, head, text, ok, of) => () => {
  const r = ask(food, params), base = of ? ask(food, of).n : r.of;
  if (!ok(r.n / base)) throw new Error(`Finding no longer true: ${food}, ${r.n} of ${base}`);
  return { big: `${r.n} of ${base}`, head, text: text(r.n.toLocaleString('en-US'), base.toLocaleString('en-US')), url: `/${food}${params}` };
};
const most = x => x > .5, few = x => x < .5, some = x => x > .1;
export const FINDINGS_MORE = {
  waffles: share('waffles', '?has=palm-oil', 'Palm oil is not the usual oil in waffles', (n, of) => `${n} of ${of} frozen waffles and pancakes list palm oil.`, few),
  'breakfast-sandwiches': share('breakfast-sandwiches', '?has=added-sugar', 'Breakfast sandwiches have sugar in them too', (n, of) => `${n} of ${of} list an added sugar, though the amounts are often small.`, x => x > .8),
  jam: share('jam', '?noaddedsugar=1', 'Jam without added sugar is rare', (n, of) => `Only ${n} of ${of} jams and spreads have no added sugar.`, x => x < .15),
  syrup: share('syrup', '?has=maple', 'Most syrup is not maple syrup', (n, of) => `Only ${n} of ${of} syrups list maple.`, few),
  cookies: share('cookies', '?has=palm-oil', 'Palm oil is in most cookies', (n, of) => `${n} of ${of} cookies list palm oil. ${ask('cookies', '?has=butter').n} list butter.`, most),
  cakes: share('cakes', '?has=artificial-colors', 'Many cakes and pastries are colored', (n, of) => `${n} of ${of} list an artificial color, such as Red 40 or Yellow 5.`, some),
  'baking-mixes': share('baking-mixes', '?has=palm-oil', 'Palm oil is common in baking mixes', (n, of) => `${n} of ${of} baking mixes list palm oil.`, x => x > .3),
  'dried-fruit': share('dried-fruit', '?kind=dried-mango&noaddedsugar=1', 'Dried mango is split on added sugar', (n, of) => `${n} of ${of} products with dried mango have no added sugar.`, x => x > .4 && x < .6),
  nuts: share('nuts', '?kind=cashews&has=oil', 'Most cashews come with oil', (n, of) => `${n} of ${of} products with cashews list an oil.`, most),
  chocolate: share('chocolate', '?kind=dark-chocolate&has=milk', 'Dark chocolate often has milk', (n, of) => `${n} of ${of} dark chocolate products list milk.`, most),
  candy: share('candy', '?has=artificial-colors', 'Most candy is artificially colored', (n, of) => `${n} of ${of} candies list an artificial color, such as Red 40 or Yellow 5.`, most),
  'ice-cream': share('ice-cream', '?name=vanilla&no=vanilla', 'Vanilla, by name', (n, of) => `${n} of ${of} frozen desserts with "vanilla" in the name don't list vanilla itself. Many list "natural flavor" instead.`, some, '?name=vanilla'),
  pudding: share('pudding', '?has=artificial-colors', 'More than half are artificially colored', (n, of) => `${n} of ${of} puddings and gelatins list an artificial color.`, most),
  cheese: share('cheese', '?has=modified-starch', 'Added starch is unusual in cheese', (n, of) => `Only ${n} of ${of} cheeses list a modified starch.`, x => x < .15),
  'plant-milk': share('plant-milk', '?has=carrageenan', 'Carrageenan is now rare in plant-based milk', (n, of) => `Only ${n} of ${of} plant-based milks list it.`, x => x < .15),
  milk: share('milk', '?kind=chocolate-milk&has=carrageenan', 'Chocolate milk usually has a thickener', (n, of) => `${n} of ${of} chocolate milks list carrageenan, which is made from seaweed.`, most),
  cream: share('cream', '?kind=coffee-creamer&no=milk', 'Some coffee creamers have no milk', (n, of) => `${n} of ${of} coffee creamers don't list milk or cream.`, some),
  'iced-tea': share('iced-tea', '?has=sweeteners', 'Low-calorie sweeteners are common in iced tea', (n, of) => `${n} of ${of} iced teas list one, such as sucralose or stevia.`, x => x > .3),
  'energy-drinks': share('energy-drinks', '?has=sucralose', 'Sucralose is in half of energy and sports drinks', (n, of) => `${n} of ${of} list it.`, x => x > .45 && x < .6),
  juice: share('juice', '?noaddedsugar=1', 'More than half of juices have no added sugar', (n, of) => `${n} of ${of} juices and juice drinks have none. Juice from concentrate is not counted as added sugar.`, most),
  soda: share('soda', '?kind=ginger-ale&no=ginger', 'Ginger ale, often without ginger', (n, of) => `${n} of ${of} ginger ales don't list ginger. It may be part of "natural flavor."`, most),
  'drink-mixes': share('drink-mixes', '?has=sweeteners', 'Half of drink mixes use a low-calorie sweetener', (n, of) => `${n} of ${of} list one, such as sucralose, aspartame or stevia.`, x => x > .45 && x < .55),
  pasta: share('pasta', '?has=salt', 'Dry pasta rarely has salt', (n, of) => `Only ${n} of ${of} dry pastas and noodles list it.`, x => x < .15),
  rice: share('rice', '?only=rice', 'Most plain rice is just rice', (n, of) => `${n} of ${of} list nothing but rice. Many of the others add vitamins.`, most),
  beans: share('beans', '?kind=baked-beans&has=added-sugar', 'Baked beans nearly always have added sugar', (n, of) => `${n} of ${of} baked beans list an added sugar.`, x => x > .9),
  soup: share('soup', '?has=added-sugar', 'Most soup has some added sugar', (n, of) => `${n} of ${of} soups list an added sugar, though the amounts are often small.`, most),
  'canned-vegetables': share('canned-vegetables', '?has=salt', 'Most canned vegetables have salt', (n, of) => `${n} of ${of} canned vegetables and tomatoes list it.`, most),
  'canned-fruit': share('canned-fruit', '?kind=applesauce&noaddedsugar=1', 'Applesauce without added sugar is easy to find', (n, of) => `${n} of ${of} applesauces have no added sugar.`, most),
  'canned-seafood': share('canned-seafood', '?kind=canned-tuna&has=soy', 'Some canned tuna has soy', (n, of) => `${n} of ${of} canned tunas list soy, often in the broth or the oil.`, some),
  condiments: share('condiments', '?kind=ketchup&has=hfcs', 'Ketchup is split on corn syrup', (n, of) => `${n} of ${of} ketchups list high fructose corn syrup.`, x => x > .3 && x < .7),
  dips: share('dips', '?kind=hummus&has=olive-oil', 'Most hummus has no olive oil', (n, of) => `Only ${n} of ${of} hummus products list olive oil.`, few),
  pickles: share('pickles', '?kind=pickles&has=artificial-colors', 'Some pickles are artificially colored', (n, of) => `${n} of ${of} pickles list an artificial color, such as Yellow 5.`, some),
  'cooking-sauces': share('cooking-sauces', '?kind=soy-sauce&has=wheat', 'Soy sauce is often made with wheat', (n, of) => `${n} of ${of} soy sauces list wheat.`, x => x > .4),
  seasonings: share('seasonings', '?kind=taco-seasoning&has=added-sugar', 'Taco seasoning often has added sugar', (n, of) => `${n} of ${of} taco seasonings list an added sugar.`, most),
  oils: share('oils', '?kind=olive-oil&has=canola-oil', 'A few olive oils are blends', (n, of) => `${n} of ${of} products with "olive" in the name also list canola oil.`, x => x > 0 && x < .15),
  pizza: share('pizza', '?has=added-sugar', 'Nearly every frozen pizza has added sugar', (n, of) => `${n} of ${of} pizzas list an added sugar, though the amounts are often small.`, x => x > .9),
  'frozen-appetizers': share('frozen-appetizers', '?has=soy', 'Soy is in most frozen appetizers', (n, of) => `${n} of ${of} list soy in some form.`, most),
  'frozen-dinners': share('frozen-dinners', '?has=added-sugar', 'Most frozen dinners have some added sugar', (n, of) => `${n} of ${of} list an added sugar, though the amounts are often small.`, most),
  'frozen-vegetables': share('frozen-vegetables', '?has=salt', 'Most frozen vegetables have no salt', (n, of) => `Only ${n} of ${of} list it.`, x => x < .25),
  'frozen-seafood': share('frozen-seafood', '?kind=shrimp&has=phosphates', 'Most frozen shrimp is not just shrimp', (n, of) => `${n} of ${of} frozen shrimp products list a phosphate, which helps shrimp hold water.`, most),
  'deli-meat': share('deli-meat', '?name=uncured&has=celery', '"Uncured" often means celery', (n, of) => `${n} of ${of} deli meats named "uncured" list celery powder or juice, a natural source of nitrites.`, most, '?name=uncured'),
  sausages: share('sausages', '?kind=bacon&has=added-sugar', 'Most bacon has sugar in it', (n, of) => `${n} of ${of} bacons list an added sugar, though the amounts are usually small.`, most),
};
