# Food Label Atlas: Requirements

| | |
|---|---|
| **Status** | ~~Draft for engineering review~~ 🟡 **v2: engineering review done, changes marked** |
| **Owner** | Gem (PM) |
| **Date** | December 22, 2026 |
| **Name** | Food Label Atlas |
| **Build approach** | Built with Claude Code after review |

---

## 0. Engineering review: what changed

**How to read this:** every change is marked 🟡 **[EM-n]**. ~~Struck text~~ is what it replaces. The untouched original is in `food-label-atlas-requirements.v1-original.md`.

**Verdict:** buildable as scoped, with the data rules fixed first. The review ran the October 2026 USDA file against this document. Counts marked "EM check" come from that first pass, which used USDA categories and word matching; Milestone 1 replaces them.

| # | Change | Why | Where |
|---|---|---|---|
| EM-1 | Accept both US market codes, name the date field, drop discontinued items | Newer records use `US`, not `United States`. Matching only the long form cuts products dated 2024 or later from 10,546 to 2,307 | DR-1 |
| EM-2 | Handle three more serving units | About 4,370 products use `MG`, `IU` or `MC`, for both solids and liquids | DR-4 |
| EM-3 | Add a check for impossible nutrition values | **The 292-calorie granola used as our main example is almost certainly bad data** | DR-7, 5.4, 11 |
| EM-4 | Stop rejecting valid low-calorie foods | The 25% rule flags about 20% of mustard, pickles and similar foods, often over tiny differences | DR-7 |
| EM-5 | Say what happens when a value is missing | Missing must never be treated as zero | DR-2 |
| EM-6 | Group near-identical products | About 5,800 repeats of the same brand and name survive DR-5 | DR-5 |
| EM-7 | Remove "may contain" text before matching | Otherwise a warning about walnuts counts as "has walnuts" | DR-8 |
| EM-8 | Separate product forms within a food | Freeze-dried snacks top "yogurt with most protein" | DR-6 |
| EM-9 | Add missing question patterns | Test questions 5, 13, 17 and 18, and our first user's question, did not fit the rules | 6.1 |
| EM-10 | Define "no added sugar" | The value is missing for 239 of 618 pasta sauces | DR-11 |
| EM-11 | Widen the allergy safeguards | "Gluten free" and "without peanuts" did not trigger anything | FR-25, FR-30 |
| EM-12 | Close three privacy gaps | "Diabetic" would pass the word cleaning and be stored against a visit | 9.4, FR-16 |
| EM-13 | Be plain about label age | 89% of usable labels are dated 2023 | FR-23 |
| EM-14 | Check AI food typing against people | Two AI passes can agree on the same mistake | 8.4 |
| EM-15 | Choose hosting and estimate costs | Closes decision 3 and open question 6. **Hosting replaced by EM-17** | 10 |
| EM-16 | **Soft launch with 10 foods, telemetry included, before building all 52** | Real searches should shape the other 42 foods | 11 |

| EM-17 | **Hosting is Vercel, and everything runs on localhost first** | Gem's decision, December 23, 2026. Replaces the Cloudflare choice in EM-15 | 10, 11 |
| EM-18 | **New main example: "peanut butter with only peanuts"** | Only ~~11 of 156~~ 11 of 126 peanut butters pass (EM-21). Replaces the granola example | 1, 5.2, 5.4 |
| EM-19 | **Remove the ingredient playground. Put one-tap filters in the search instead** | Gem's decision: changing counts tell people nothing without the products | 1, 2, 5.2, FR-14, 10 |
| EM-20 | **New look: draw the shelf.** Every product is a small shape, brands come first in lists, and results sit directly under the search | Gem approved the mocks on December 24, 2026 | 5.2, 5.3, 5.4, 5.6 |
| EM-21 | **Leave flavored nut butters out of the counts.** Plain "spreads" such as Skippy stay in | Gem's decision: 11 of 156 became 11 of 126. The 30 left out are flavors such as chocolate and honey, which nobody expects to be just peanuts. They still appear when someone asks for that flavor | 5.2, 5.4, DR-6 |
| EM-22 | **All 52 foods are built, on localhost** | Gem's decision, December 24, 2026: add the other 42 with the same rules. Replaces the order in EM-16, which held them until after the soft launch | 5.2, 8.2, 8.3, 11 |
| EM-23 | **Plain words filter on their own** | Gem typed "apricots" and "protein" on the dried fruit page and both were ignored. Brand search, already in 6.1, now works too. Health words such as "diabetic" are still never used. "Sausage" on the pizza page stays there; a full food name such as "yogurt" still switches food | 6.1 |
| EM-24 | **New home page example: "pasta sauce with no added sugar"** | Gem's choice on December 24, 2026, replacing the peanut butter example (EM-18) on the home page. 320 of 604 pass by the rule in DR-11. 37 of the 320 still list a sweetener, so the brands named on the page all have a sauce that lists none | 5.2 |
| EM-25 | **New colors: tomato and cream** | Gem chose it from four mocks on December 24, 2026. Main color `#A3341F`, warm amber `#E0B46C`, page `#FCF8F2`, panels `#F5ECE0`. It replaces navy and gold. Layout, fonts and wording stay the same. Red can read as "bad," so matches must always be explained in words and never described as a rating | 5.6 |
| EM-26 | **Telemetry built the same way as The Untold Clinical Trials** | Gem's request, December 24, 2026: events go to a private Google Sheet, a dashboard on localhost shows them day by day with an Excel download, and there is a trial run. This replaces Neon Postgres and the Vercel Function (EM-17) | 9, 10 |
| EM-27 | **Location is country only, from the browser's time zone** | Apps Script can't see where a request comes from. State and city would need a Vercel Function, which can be added later | 9.3, TR-25 |
| EM-28 | **Added: time on page and scroll depth (`leave`). Events with no visit number keep only the hour** | The first shows whether people read a page. The second stops an unknown word being matched to a visit by its time | 9.2 |
| EM-29 | **The feedback question (FR-21) is live on localhost** | "Did this answer your question?" appears under filtered results. "Answered" depends on it | FR-21 |
| EM-30 | **Live on Vercel, with all 52 foods** | Gem's decision, December 25, 2026. The site is at https://food-label-atlas-atlas.vercel.app, built by Vercel from the public GitHub repo. The Google Sheet is connected, and a test visit from the live site reached it. Closes the 10 or 52 foods question in EM-22 | 10, 11 |
| EM-31 | **Home page says what the site is for and who it is for, and shared links show an image** | Feedback from a visitor, December 25, 2026: the page was not intuitive. New headline "Check the label before you go to the store", a labeled search box with a "Find it" button, a sample answer in place of the jar wall, and three "who it's for" cards. Every page now has one share image, drawn from the data | 7, 10 |

**Gem's decisions, December 23, 2026**

1. **Soft launch (EM-16):** approved.
2. **Main example (EM-3):** feature a more compelling one. Now EM-18.
3. **Grouping near-identical products (EM-6):** approved.
4. **Hosting:** ~~Vercel, later. Build and test on localhost first (EM-17).~~ 🟡 **[EM-30]** Live on Vercel since December 25, 2026. Changes are still tested on localhost before they are pushed.

**Milestone 0 result:** passed. See `atlas/reports/milestone-0.md`.

🟡 **[EM-14]** **Food type check:** all 10 foods reached at least 19 of 20 after rule fixes, with one judgment call: two sweet loaves count as bread. Claude did this check; a person still needs to repeat it before launch. Typing uses rules only, with no AI passes for now.

🟡 **[EM-22]** **The other 42 foods:** hand check done by Claude, details and counts in `atlas/reports/hand-check-42.md`. A person still needs to repeat it before launch.

**Website:** Home, ~~10~~ 52 food pages and About run on localhost. ~~The feedback link (FR-21) waits for the telemetry milestone.~~ 🟡 **[EM-29]** The feedback question and telemetry are built. ~~The Google Sheet is not connected yet.~~ 🟡 **[EM-30]** The site is live on Vercel and the Google Sheet is connected.

---

## 1. Summary

Food Label Atlas is a free website that lets people explore what is in packaged food across a whole aisle, instead of one label at a time. It covers 52 foods in 10 aisles at launch and uses USDA label data.

People can do three things:

1. **See what is normal** for a food: typical calories, sugar, protein and ingredients.
2. ~~**Play with ingredients:** add or remove one and watch the numbers change.~~ 🟡 **[EM-19]** **Tap to filter:** add "low sugar" or "no coconut" in one tap and see the products.
3. **Ask in plain English:** 🟡 **[EM-18]** "peanut butter with only peanuts."

Everything runs in the visitor's browser. There is no AI call and no cost per question.

A private telemetry dashboard shows Gem what people ask, what fails and what to build next. It is never on the public site.

### Decisions for the reviewer

| # | Decision | Recommendation |
|---|---|---|
| 1 | Where the telemetry dashboard runs | On Gem's laptop, reading from a private store (section 9.7) |
| 2 | Whether to store the exact words people type | No. Store the filters we understood, plus unrecognized words after cleaning (section 9.4) |
| 3 | Which hosting and event store to use | ~~Any static host, plus a store with a free tier~~ 🟡 **[EM-17]** Vercel for the site and collector, Neon for the store (section 10) |

---

## 2. Problem and opportunity

A label answers "what is in this product?" It cannot answer:

- Is this a normal amount of sugar for granola?
- Which granolas have walnuts and pumpkin seeds?
- How much does the choice matter in this aisle?

Answering those means comparing hundreds of labels. In a quick test, a general web search for the walnut and pumpkin seed question returned mostly homemade recipes, not a ranked list of products.

Existing grocery tools such as Sifter and Instacart also filter products. Our difference is showing **how the whole aisle looks**, not only a product list, with no sign-up and no store to promote.

---

## 3. Goals and non-goals

### Goals

| Goal | How we will know |
|---|---|
| People get an answer to a real question | At least 60% of searches are *answered* (defined in section 9.6) |
| Plain English works without AI | At least 80% of searches have every meaningful word understood |
| The site teaches something | ~~At least 30% of food page visits use the ingredient playground~~ 🟡 **[EM-19]** At least 30% of food page visits tap a filter |
| Running cost stays near zero | $0 per question; only an optional domain fee |

These targets are starting proposals. Reset them after the first 500 searches.

### Non-goals for version 1

- An AI chatbot
- Accounts, saved lists or personalization
- Prices, stores, stock, photos or reviews
- Allergy, medical or diet-plan advice
- "Good" or "bad" scores for products
- Barcode scanning or a mobile app
- Food recalls

---

## 4. Users and their questions

| User | Typical question |
|---|---|
| **Curious shopper** | "Is 12 g of sugar a lot for granola?" |
| **Picky chooser** | "Granola with oats, walnuts and pumpkin seeds, fewest calories" |
| **Ingredient avoider** (by preference or belief) | "Pasta sauce without onion or garlic" |
| **Goal-driven eater** | "Yogurt with the most protein and least sugar" |
| **Content reader** | "What is really in maple granola?" |

**People with food allergies are not a target user.** The data is too old and incomplete to rely on. The site must say so (FR-24, FR-25).

---

## 5. Website experience

### 5.1 Pages

| Page | URL | Purpose |
|---|---|---|
| Home | `/` | Ask a question or pick a food |
| Aisle page | `/aisle/breakfast` | Lists the foods in an aisle, with one insight and the product count for each |
| Food page | `/granola` | Explore one food in depth |
| Results | `/granola?has=oats,walnuts&sort=kcal` | Matching products; part of the food page |
| Finding | `/granola/maple` | One shareable insight |
| About the data | `/about` | Source, limits, label dates, privacy |

The telemetry dashboard is not in this list because it is not part of the public site.

### 5.2 Home

> 🟡 **[EM-20]** **This replaces the sketch below.** Headline: "Find food with only the ingredients you want." Beside the ask box, one jar is drawn for each peanut butter, with the peanut-only ones dark and some of their brands named. 🟡 **[EM-24]** Now one jar for each pasta sauce, with the no-added-sugar ones dark and first. Then the ~~10~~ 52 foods as packages on shelves, grouped by aisle 🟡 **[EM-22]**, then one finding, drawn.

```
+--------------------------------------------------------------+
|  Food Label Atlas                            About the data  |
|                                                              |
|        What's really in the grocery aisle?                   |
|                                                              |
|  [ peanut butter with only peanuts                     Ask ] |
|                                                              |
|  Try:  (pasta sauce without onion or garlic)                 |
|        (yogurt with most protein)   (bread with most fiber)  |
|                                                              |
|  Browse by aisle                                             |
|  [Breakfast]  [Bakery]  [Snacks]  [Sweets]  [Dairy]          |
|  [Drinks]  [Pantry]  [Sauces]  [Frozen meals]  [Meat]        |
|                                                              |
|  Popular:  Granola  Cereal  Yogurt  Bread  Pasta sauce       |
|                                                              |
|  Worth knowing                                               |
|  +------------------+  +------------------+                  |
|  | Snack bars: sugar|  | Pasta sauce      |                  |
|  | runs 4 g to 36 g |  | without onion or |                  |
|  | per 100 g        |  | garlic           |                  |
|  +------------------+  +------------------+                  |
|                                                              |
|  Based on USDA label data. Always check the package.         |
+--------------------------------------------------------------+
```

### 5.3 Food page

> 🟡 **[EM-20]** **This replaces the order in the sketch below.** Ask box, filters, a chart with one square per product (matches are dark), the product list, what's normal, what's inside, one finding, other foods.

Shown with real granola numbers: labels dated 2023 or later, duplicates removed.

> 🟡 **[EM-3]** Treat the numbers in this picture as a layout example. They were calculated before the DR-7 fix. With the fix, the EM check gives about 393 granolas and a typical 436 calories.

```
+--------------------------------------------------------------+
|  Granola                            409 products, 2023-2026  |
|  [ ask about granola...                                Ask ] |
|  Or tap: (Low sugar 87) (With walnuts 28) (No coconut 211)   |
|                                                              |
|  1. WHAT'S NORMAL (per 100 g)              [per 100 g | serv]|
|     Calories   375 -----------|433|------------- 500         |
|     Sugar      10.7 g --------|21.8 g|--------- 28.9 g       |
|     Protein    typical 9.6 g      Fiber   typical 7 g        |
|     The bar covers the middle 80% of granolas.               |
|                                                              |
|  2. WHAT'S INSIDE (share of granolas listing it)             |
|     Oats        ##################  89%                      |
|     Canola oil  ###########         57%                      |
|     Honey       ##########          49%                      |
|     Almonds     ########            41%                      |
|     Coconut     #######             35%                      |
|                                                              |
|  3. WORDS VS. INGREDIENTS                                    |
|     20 granolas have "maple" in the name.                    |
|     2 of them don't list maple.                 [Share]      |
|                                                              |
|  4. PRODUCTS                          Sort: fewest calories  |
|     ...                                                      |
+--------------------------------------------------------------+
```

🟡 **[EM-19]** The "Play" section was removed from this sketch and the "Or tap" row was added. After a tap, matching products move directly under the search.

### 5.4 Search results

> 🟡 **[EM-20]** Each product row leads with the brand name, then the product, label date, a bar for the nutrient in question with a mark at the typical amount, and two more values. USDA placeholders such as "Not A Branded Item" show as "Brand not listed." Drawings are generic packages, never real brands or logos.

For "peanut butter with only peanuts" (🟡 **[EM-18]** was the granola question):

```
+--------------------------------------------------------------+
|  We looked for:                                              |
|  [Peanut butter x] [lists only peanuts x]          [+ add]   |
|                                                              |
|  11 of 126 peanut butters are just peanuts.                  |
|  75 list an added sugar. 42 list palm oil.                   |
|  [Also allow salt: 22]                                       |
|                                                              |
|  1. Smooth Organic Peanut Butter                             |
|     Brad's Organic                                           |
|     594 cal, 6.25 g sugar per 100 g      Label: Jun 2023     |
|  2. Smooth Peanut Butter                                     |
|     Brad's Naturals                                          |
|     594 cal, 6.25 g sugar per 100 g      Label: Jun 2023     |
|  3. All Natural Smooth Unsalted Peanut Butter                |
|     Teddie                                                   |
|     594 cal, 6.25 g sugar per 100 g      Label: Jun 2023     |
|                                                              |
|  Recipes change and products disappear. Check the package.   |
+--------------------------------------------------------------+
```

> 🟡 **[EM-18]** **Why this one:** everyone expects peanut butter to be peanuts, the answer is a surprise, and every one of the 11 labels was read by hand. All numbers come from the Milestone 0 data.

> 🟡 **[EM-3]** The original granola answer (10 of 409, from 292 calories) came from bad data. That brand's two granolas list only 63 to 65 g of protein, fat and carbs per 100 g, when a dry granola should be near 90 g. Both are now excluded.

Selecting a product expands it in place to show the full ingredient list with matched words highlighted, nutrition per 100 g and per serving, package size, label date and where it falls in the aisle.

### 5.5 States to design

| State | What the visitor sees |
|---|---|
| **No matches** | "No granola lists all of these." Then the closest option: "Remove pumpkin seeds to see 27." |
| **Word not understood** | "We didn't use: *healthy*." Results still show for the rest |
| **No food named** | "Which food?" with the closest foods as buttons, then all aisles |
| **Food not covered** | "We don't cover baby food yet," with the closest covered foods. Logged as a request |
| **Allergy or safety words** | The notice in FR-25 above any results |
| **Small group** | Counts instead of percentages when fewer than 30 products match |
| **Loading** | Page text shows first; numbers fill in |
| **Data failed to load** | Short message and a retry button |

### 5.6 Look and tone

> 🟡 **[EM-20]** Same ~~colors and~~ fonts. 🟡 **[EM-25]** Colors are now tomato and cream. No floating cards, statistics row, number grid or section numbers. The only movement is a package lifting slightly on hover.

- Plain and calm, more like a good reference book than a diet app.
- No red and green coding, and no "good," "bad," "clean," "guilty" or "toxic."
- Designed for phones first. The ask box and first insight fit on one phone screen.
- Meets WCAG 2.2 AA: keyboard use, visible focus, contrast, and charts that also have text values.

---

## 6. Search without AI

Fixed rules turn a sentence into filters. The same sentence always gives the same answer.

### 6.1 What it understands

| Pattern | Example | Becomes |
|---|---|---|
| Food name | granola, yoghurt, spaghetti sauce | Food |
| with, has, containing, and | with walnuts and oats | Must list each |
| without, no, minus | no garlic | Must not list |
| low, high | low sugar | Lowest or highest quarter **of that food**. 🟡 **[EM-9]** Include ties at the cutoff; if over a quarter of products are at zero, "low" means zero |
| under, over, less than, at least | under 10 g sugar | Number limit |
| most, least, lowest, highest, fewest | most protein, fewest ingredients | Sort order |
| two sorts together | most protein and least sugar | Rank on both, equal weight |
| brand | Quaker granola | Brand filter |
| 🟡 **[EM-9]** only | peanut butter with only peanuts | Every ingredient is in the list. "Peanuts, salt" does not match; offer "allow salt" as a button |
| 🟡 **[EM-9]** no added sugar, unsweetened | cereal with no added sugar | The rule in DR-11 |
| 🟡 **[EM-9]** kind of food | potato chips, Greek yogurt | A type within the food, from a reviewed list |
| 🟡 **[EM-23]** a plain word on a food page | apricots, sunsweet, almonds | Matches the product name or brand; for a known ingredient, the name or the ingredient list |
| 🟡 **[EM-23]** a nutrient on its own | protein, sugar | Protein and fiber rank most first, the others least first |
| 🟡 **[EM-9]** is X a lot | is 12 g of sugar a lot for granola | No filter. Show where the number falls in "What's normal" |
| 🟡 **[EM-9]** between | between 5 and 10 g sugar | Two number limits |

### 6.2 Rules

- **Synonyms:** "pepitas" means pumpkin seeds. The list is made once at build time with AI help, saved as a file and reviewed.
- **Groups:** "nuts" and "added sugar" expand to a published list of ingredients.
- **Scope of "no":** it applies until the next "with" or sort word. "No onion or garlic" removes both.
- **Spelling:** allow one wrong letter in words of five letters or more, and always show the corrected word in the button.
- **Every interpretation is visible** as a button the visitor can remove. Nothing is applied silently.
- **"No garlic" also flags vague ingredients.** Products listing "spices" or "natural flavors" are marked "could contain it" and are left out by default, with a switch to include them.

---

## 7. Requirements

**P0** = needed to launch. **P1** = soon after. **P2** = later.

### 7.1 Functional

| ID | Requirement | Priority |
|---|---|---|
| FR-1 | Home has one ask box, at least three example questions, all 10 aisles and five popular foods | P0 |
| FR-2 | A question can be asked from Home or any food page | P0 |
| FR-3 | A food page assumes that food if none is named; a different named food switches pages | P0 |
| FR-4 | All understood parts appear as removable buttons | P0 |
| FR-5 | Words not used are shown to the visitor | P0 |
| FR-6 | Results state the match count, the total and the typical value | P0 |
| FR-7 | Ranking uses values per 100 g | P0 |
| FR-8 | A switch shows values per serving without changing the ranking | P0 |
| FR-9 | Every product shows its label date | P0 |
| FR-10 | Products expand to show ingredients and nutrition | P0 |
| FR-11 | No-match pages suggest the single filter whose removal gives the most results | P0 |
| FR-12 | "What's normal" shows the middle value and the 10th to 90th percentile | P0 |
| FR-13 | "What's inside" shows at least the 10 most common ingredients | P0 |
| FR-14 | ~~The playground updates count and typical values after each change~~ 🟡 **[EM-19]** One-tap filters sit with the search. Each shows how many products would be left, and tapping one shows those products. Filters that would leave none are hidden | P0 |
| FR-15 | "Words vs. ingredients" shows findings that pass the rules in DR-9 | P0 |
| FR-16 | The page address holds all filters, so any result can be shared or bookmarked. 🟡 **[EM-12]** It holds understood filters only, never the typed sentence or unused words | P0 |
| FR-17 | Each finding has its own page and a share preview image | P1 |
| FR-18 | Compare two products side by side | P1 |
| FR-19 | "Where does mine land?" lets a visitor type their own label's numbers | P1 |
| FR-20 | Download the results as a CSV | P2 |
| FR-29 | Each aisle has a page listing its foods; every one of the 52 foods is within two taps of Home | P0 |
| FR-21 | A feedback link asks "Did this answer your question?" with yes or no | P0 |

### 7.2 Trust and safety

| ID | Requirement | Priority |
|---|---|---|
| FR-22 | Say "not listed," never "free from," "doesn't contain" or "safe" | P0 |
| FR-23 | Every page with products says: "Based on USDA label data. Recipes change. Check the package." 🟡 **[EM-13]** Food pages also say "Most labels here are from 2023," calculated from the data at each build | P0 |
| FR-24 | The About page explains that the site must not be used for allergies | P0 |
| FR-25 | If a question includes allergy, allergic, celiac, anaphylaxis, safe or similar, 🟡 **[EM-11]** including "gluten free," "dairy free," "nut free" and "intolerant," show this first: "This site can't tell you whether a food is safe for an allergy. Labels here may be old and may leave out cross-contact warnings. Use the current package and ask the manufacturer." | P0 |
| FR-26 | Make no claim that a food treats, prevents or causes a condition | P0 |
| FR-27 | A name mismatch says "doesn't list maple," not "fake" or "misleading" | P0 |
| FR-28 | A "Report a wrong label" link is on every product | P1 |
| FR-30 | 🟡 **[EM-11]** When a visitor leaves out a major US allergen (milk, egg, fish, shellfish, tree nuts, peanuts, wheat, soy, sesame), show one line above results: "Not listed is not the same as safe for an allergy." | P0 |

### 7.3 Performance

| ID | Requirement | Priority |
|---|---|---|
| NFR-1 | Each food's data is 0.5 MB or less compressed | P0 |
| NFR-2 | Main content appears within 2.5 seconds on a mid-range phone on 4G | P0 |
| NFR-3 | A filter change updates in under 200 ms | P0 |
| NFR-4 | Page text and headline numbers are in the HTML, so search engines can read them | P0 |
| NFR-5 | The public site works fully if telemetry is blocked or down | P0 |

---

## 8. Data

### 8.1 Source

USDA FoodData Central, Branded Foods, October 2026 release (JSON). It is public domain (CC0); credit USDA on the site.

| Fact from the file | Value |
|---|---|
| Products | 434,000 |
| With ingredients | 99% |
| With calories | 99% |
| With sugar | 94% |
| With *added* sugar | 33% |
| Labels dated 2024 or later | 3% |
| Labels dated 2023 or later | About 108,000 |

**Not in the data:** price, stores, photos, allergen flags, and claims such as "vegan" or "organic" as separate fields.

### 8.2 Foods covered

The file has 201 USDA categories with recent labels, holding about 93,800 different products once duplicates are removed. Many are near copies of each other, such as "Cookies & Biscuits" and "Biscuits/Cookies," so we merge them into foods people recognize.

**Launch: 52 foods in 10 aisles, about 70,330 products (75% of the total).**

| Aisle | Foods (products) |
|---|---|
| **Breakfast** | Granola (409), Breakfast cereal (2,297), Frozen waffles and pancakes (177), Breakfast sandwiches (310), Jams and spreads (672), Syrups (292) |
| **Bakery** | Bread (2,272), Cookies (3,853), Cakes and pastries (2,646), Baking mixes (995) |
| **Snacks** | Snack and granola bars (1,860), Chips and pretzels (2,419), Crackers (1,331), Nuts, seeds and popcorn (4,184), Dried fruit and trail mix (1,052) |
| **Sweets** | Candy (4,783), Chocolate (2,448), Ice cream and frozen desserts (3,419), Puddings and gelatin (373) |
| **Dairy** | Cheese (3,673), Yogurt (1,661), Milk (646), Plant-based milk (200), Cream (395) |
| **Drinks** | Juice (1,633), Soda (1,433), Energy and sports drinks (736), Iced tea (421), Drink mixes (834) |
| **Pantry** | Pasta and noodles (1,133), Rice (558), Beans (621), Soup (1,615), Canned vegetables and tomatoes (1,025), Canned fruit (450), Canned tuna and seafood (510), Nut and seed butters (401) |
| **Sauces and seasonings** | Pasta sauce (698), Salad dressing (984), Ketchup, mustard and BBQ sauce (985), Dips and salsa (1,304), Pickles and olives (1,877), Cooking sauces (1,169), Seasonings (1,816), Cooking oils (497) |
| **Frozen meals** | Pizza (780), Frozen dinners (1,539), Frozen appetizers (1,207), Frozen vegetables (664), Frozen fish and seafood (636) |
| **Meat** | Deli meats (932), Sausages, hot dogs and bacon (1,505) |

Counts are labels dated 2023 or later with duplicates removed, from USDA categories. They will change once DR-6 is applied.

> 🟡 **[EM-22]** **Built: 52 foods, 57,461 products after grouping, 48,577 counted by default.** The rest are other forms, such as dry soup mix, shown only when asked for. 20 foods differ from this table by more than 20%, mostly because our name rules are stricter than USDA categories; grouping repeats explains a smaller part. All 52 have at least 150 products. "Cream" is now "Cream and creamers." All counts are in `atlas/reports/hand-check-42.md`.

**Left out of launch**

| Food | Why |
|---|---|
| Baby food and formula | Only 176 products, and a wrong answer matters more |
| Alcohol | Labels rarely carry full nutrition |
| Supplements and meal replacements | Health claims, and few products |
| Plain water, gum, tea bags, coffee, sugar, plain flour | Little to compare |
| Unclear categories, such as "Other Snacks" and "Other Deli" | Products move into the right food through DR-6 |

Any food needs at least 150 products to get a page.

**First 10, built and tested before the rest**

These counts also require a sugar value and gram-based servings, so some are lower than in the table above.

| Food | Products | Typical sugar (g/100 g) | Low to high (10th-90th percentile) |
|---|---:|---:|---|
| Granola | 409 | 21.8 | 10.7-28.9 |
| Breakfast cereal | 1,259 | 23.3 | 0-40.0 |
| Snack and granola bars | 1,592 | 22.7 | 3.9-35.7 |
| Yogurt | 1,004 | 9.3 | 4.0-14.4 |
| Bread | 1,805 | 4.3 | 0-11.1 |
| Chips and pretzels | 2,349 | 3.6 | 0-8.8 |
| Crackers | 1,136 | 5.6 | 0-30.0 |
| Pasta sauce | 651 | 4.0 | 1.7-6.9 |
| Nut and seed butters | 368 | 9.4 | 3.1-50.0 |
| Salad dressing | 505 | 3.5 | 0-21.9 |
| **Total** | **11,078** | | |


These 10 are about 1.3 MB compressed. Each food loads only when it is opened, so adding foods does not slow the site.

### 8.3 Data rules

| ID | Rule |
|---|---|
| DR-1 | Use only labels dated 2023 or later, sold in the United States. 🟡 **[EM-1]** Accept `marketCountry` of `United States` **and** `US`. The label date is `availableDate`, not `publicationDate`. Drop products with a `discontinuedDate` (649 in the EM check) |
| DR-2 | Require a name, ingredients, calories and serving size. 🟡 **[EM-5]** Other nutrients may be missing. Leave such a product out of any sort, filter or typical value that uses that nutrient, show "not listed," and say how many were left out |
| DR-3 | Treat the main nutrient values as per 100 g or 100 ml. Per serving = value x serving size / 100 |
| DR-4 | Merge unit spellings: `g`, `GRM`, `GM` are grams; `ml`, `MLT` are milliliters. 🟡 **[EM-2]** `MG`, `IU` and `MC` are not real serving units here (Red Bull is listed as 250 `MG`). Keep the number and take grams or milliliters from the food type; list these in the build report |
| DR-5 | Merge duplicates: same company, same ingredients and same calories. Keep the newest label. 🟡 **[EM-6]** Then group products with the same brand and cleaned name into one row, showing the newest, with "3 versions" to expand. Counts and typical values use groups |
| DR-6 | Assign each product to our own food type using name and ingredients. USDA categories are too broad and sometimes wrong; one almond protein powder is filed under cookies. 🟡 **[EM-8]** Also record the form, such as spoonable, drinkable or freeze-dried. Rank only the food's main forms by default |
| DR-7 | Exclude from rankings and typical values any product where protein + fat + carbs exceed 105 g per 100 g, or calories differ by more than 25% from the estimate 4 x protein + 4 x carbs + 9 x fat. High-fiber and sugar-alcohol products can fail fairly, so list exclusions for review. 🟡 **[EM-4]** Ignore calorie differences of 20 or less per 100 g; 1,591 of 4,102 failures were this small. Count fiber and sugar alcohols as giving fewer calories, so high-fiber breads are not rejected. 🟡 **[EM-3]** For dry foods, also exclude products where protein + fat + carbs are **too low**. Start at 80 g per 100 g for granola and set each food's limit from its own data, since bread and fresh pasta hold more water |
| DR-8 | Split ingredient lists on commas outside brackets; keep sub-ingredients linked to their parent. 🟡 **[EM-7]** First remove allergen statements such as "may contain walnuts" and "contains: milk," but keep "contains 2% or less of," which introduces real ingredients |
| DR-9 | Publish a percentage only with 30 or more products. Below that, show counts. For a name mismatch, check spelling variants, sub-ingredients and "natural flavor" before publishing |
| DR-10 | Clean repeated names: "Pumpkin Spice Granola, Pumpkin Spice" becomes "Pumpkin Spice Granola" |
| DR-11 | 🟡 **[EM-10]** "No added sugar" means the added sugar value is 0. If the value is missing, it means no ingredient from the published added-sugar group, and the product is marked "based on ingredients" |

> 🟡 **[EM-22]** **Added for the 42 foods:**
> - Drinks are compared per 100 ml. Oils and syrups are labeled per 100 g or ml.
> - Dry and ready-to-eat forms are never ranked together.
> - Servings of 5 g or less round heavily, often to zero, so seasonings carry a note saying to treat values as rough. Cooking sprays are left out.
> - Lemon and lime juice concentrate do not count as added sugar. Neither does juice from concentrate in a juice.
> - "Without pork" also rules out bacon, ham, prosciutto, pancetta and lard, unless the label says turkey or beef.

DR-7 matters: the raw granola set includes one entry at 11 calories per 100 g, which would otherwise rank first.

> 🟡 **[EM-3]** The original rule catches that entry but misses a quieter error. If a serving size is wrong, every value shrinks together, so calories still agree with protein, fat and carbs. In the EM check, 27 of the 420 granolas that passed DR-7 were below 80 g. Several KIND granolas show 169 calories per 100 g for this reason. **These errors always land at the top of "fewest calories," our most likely question.**

### 8.4 Build steps

The build is automated and repeatable from one command:

1. Read the USDA file.
2. Apply DR-1 to DR-5.
3. Assign food types with AI, then run a second independent AI pass. Drop products where the two disagree. 🟡 **[EM-14]** Map clear USDA categories by rule first and use AI for the rest. A person checks 20 random products per food; at least 19 must be right.
4. Parse ingredients and apply synonyms.
5. Apply DR-7 checks.
6. Calculate typical values, ingredient shares and findings.
7. Write one data file per food and the page text.
8. Write a build report: counts at each step, exclusions with reasons, and changes since the last build.

**Stop the build** if a food loses more than 20% of its products from the previous build, or if fewer than 95% of products pass food type agreement. 🟡 **[EM-14]** Measure agreement before disagreements are dropped. The first build has no previous build, so compare it with the counts in section 8.2 and explain any gap over 20%.

### 8.5 Refresh

USDA publishes a new download about every six months. Rebuild after each one and show "Data updated [month, year]" on every page.

---

## 9. Telemetry (private, for Gem only)

### 9.1 What it must answer

1. What are people asking for?
2. Where does search fail, and which words does it miss?
3. Which foods should come next?
4. Do people use the ~~playground~~ 🟡 **[EM-19]** one-tap filters and insights, or only search?
5. Is anything broken or slow?
6. Where do visitors come from, and which posts or videos bring people who actually search?

### 9.2 Events

| Event | When | Details stored |
|---|---|---|
| `visit_start` | First page of a visit | Traffic source, location and device details (section 9.3) |
| `page_view` | A page opens | Page type, aisle, food |
| `search` | A question is asked | Food, filters understood, sort, match count, number of unused words, source (typed, example or link) |
| `unknown_word` | A word is not used | The cleaned word and food |
| `food_requested` | An uncovered food is named | Matched food name from a fixed list |
| `no_match` | Zero products | Filters, and which suggestion was offered |
| `filter_change` | A button is added or removed | Filter, added or removed, count before and after |
| ~~`play_step`~~ 🟡 **[EM-19]** `filter_tap` | ~~The playground is used~~ A one-tap filter is chosen | ~~Ingredient, added or left out,~~ Filter, count after |
| `product_open` | A product expands | USDA ID, position in list |
| `finding_view` | A finding is seen or opened | Finding ID |
| `share` | A share button is used | Page type, food |
| `feedback` | Yes or no is chosen | Answer and filters |
| `notice_shown` | The allergy notice appears | Nothing else |
| `error` | Something fails | Error type, page type |
| `performance` | Once per page | Load time, data load time |
| 🟡 **[EM-28]** `leave` | A page is left or hidden | Seconds on page, how far it was scrolled |

Every event also carries the time, the site version, the data version and a random visit ID. 🟡 **[EM-12]** The exceptions are `unknown_word` and `notice_shown`, which carry **no visit ID, location or device**.

### 9.3 Traffic source, location and device

Recorded once, with `visit_start`.

| Group | Details stored | Notes |
|---|---|---|
| **Platform** | One of: LinkedIn, YouTube, X (Twitter), Instagram, Facebook, Threads, TikTok, Reddit, WhatsApp, Hacker News, Product Hunt, Nanobits newsletter, Google, Bing, ChatGPT, Claude, Perplexity, other, unknown | Its own field, worked out by the rules below |
| **Source** | Referring site (domain only), channel, landing page | Channel is one of: search, social, video, newsletter, AI assistant, other site, direct or unknown |
| **Campaign** | Source, medium, campaign and post from tagged links | Tag every link shared on YouTube, LinkedIn, X and Nanobits |
| **Location** | Country~~, state or region, city~~ 🟡 **[EM-27]** | Approximate, from the ~~network address. A VPN makes it wrong~~ browser's time zone |
| **Device** | Phone, tablet or desktop; operating system; browser; screen size group | Names only, no version numbers |
| **Settings** | Browser language | |
| **Time** | Visitor's local hour and weekday | Shows when to post |

**How the platform is decided.** Use the first one that gives an answer, and store which one it was:

1. **Tagged link:** `utm_source=linkedin`
2. **Referring site:** for example `linkedin.com` or `lnkd.in` is LinkedIn; `youtube.com` or `youtu.be` is YouTube; `x.com`, `twitter.com` or `t.co` is X
3. **In-app browser:** some apps name themselves when they open a page. Read the name, then discard the rest
4. **Otherwise:** "unknown." Never guess

The list of sites and platforms lives in one settings file, so a new platform can be added without changing code. Referring sites that match nothing appear on the dashboard under "other," so they can be added.

Many apps hide where a click came from, so untagged links from them will show as "direct or unknown." **Tagged links are the only reliable way to tell which post or video worked.** Example: `?utm_source=youtube&utm_medium=video&utm_campaign=launch`. Remove the tags from the address bar after reading them, so a visitor who copies the link does not pass on the wrong platform.

New versus returning visitors is not measured, because it would require storing something on the visitor's device between visits.

### 9.4 Privacy rules

| ID | Rule | Priority |
|---|---|---|
| TR-1 | No cookies, accounts, fingerprinting, ad tools or third-party trackers | P0 |
| TR-2 | The visit ID is random, kept only for that browser tab, and never linked to a person | P0 |
| TR-3 | Use the IP address only to look up location, then discard it. Never store or log it. Do not store full browser details | P0 |
| TR-4 | Never store the exact question. People may type health or personal details | P0 |
| TR-5 | Clean unknown words before sending: single words only, letters only, 3 to 30 characters, no more than 5 per question. 🟡 **[EM-12]** Drop words on a health and personal-terms blocklist, such as "diabetic" or "pregnant," in the browser and again at the collector | P0 |
| TR-6 | For questions that trigger the allergy notice, send no `search` or `unknown_word` event, only `notice_shown` | P0 |
| TR-7 | Show an unknown word on the dashboard only after 3 separate visits used it. 🟡 **[EM-12]** Each browser tab sends a word at most once, so the count equals visits without storing a visit ID | P0 |
| TR-8 | Send nothing if the browser has Do Not Track or Global Privacy Control on | P0 |
| TR-9 | Delete individual events after 90 days; keep daily totals | P0 |
| TR-25 | Show a city only when it has 10 or more visits in the period; otherwise group it under its state or country | P0 |
| TR-26 | Show location and device as totals only. Never show one visit's location, device and searches together | P0 |
| TR-10 | Explain all of this in plain words on the About page | P0 |

### 9.5 Dashboard

```
+--------------------------------------------------------------+
|  PRIVATE: Food Label Atlas telemetry   Last 7 days | 30 | 90 |
|                                                              |
|  Visits      Searches     Answered     Fully understood      |
|  [n]         [n]          [n]%  /60    [n]%  /80             |
|                                                              |
|  WHERE VISITORS COME FROM                                    |
|  Platform        Visits   Searched   Answered   Trend        |
|  LinkedIn        [n]      [n]%       [n]%       [line]       |
|  YouTube         [n]      [n]%       [n]%       [line]       |
|  X (Twitter)     [n]      [n]%       [n]%       [line]       |
|  Google          [n]      [n]%       [n]%       [line]       |
|  Unknown         [n]      [n]%       [n]%       [line]       |
|  Select a platform to see its posts, videos and campaigns    |
|                                                              |
|  LOCATION               DEVICE              WHEN             |
|  [country] [n]          Phone   [n]%        [hour by weekday |
|  [state]   [n]          Desktop [n]%         heat map]       |
|                                                              |
|  SEARCHES PER DAY                  WHERE PEOPLE DROP OFF     |
|  [line chart]                      Visit -> Search -> Match  |
|                                    -> Open, refine or share  |
|                                                              |
|  FIX NEXT                          BUILD NEXT                |
|  Unknown words, by visits          Foods requested, by visits|
|  1. [word]        [n]              1. [food]          [n]    |
|                                                              |
|  NO-MATCH QUESTIONS                TOP FILTERS BY FOOD       |
|  [filters]        [n]              [filter]           [n]    |
|                                                              |
|  HEALTH    Load time [n] s    Errors [n]    Feedback [n]% yes|
+--------------------------------------------------------------+
```

| ID | Requirement | Priority |
|---|---|---|
| TR-11 | "Fix next" and "Build next" lists are at the top level | P0 |
| TR-12 | Filter by date range, food, platform, country and device | P0 |
| TR-27 | Compare sources by share of visits that searched and got an answer, not only by visits | P0 |
| TR-29 | Show platform as its own table, and open any platform to see its campaigns, posts, landing pages and foods viewed | P0 |
| TR-30 | Show the share of visits marked "unknown," with a reminder to tag links if it is above 30% | P1 |
| TR-28 | A small link builder creates tagged links, so campaign names stay consistent | P1 |
| TR-13 | Mark data and site releases on the charts | P1 |
| TR-14 | Exclude Gem's own visits with a browser setting | P0 |
| TR-15 | Filter known bots, and show how many were removed | P0 |
| TR-16 | Export any table as a CSV | P1 |
| TR-17 | Show a warning when event volume reaches 80% of the free limit | P0 |

### 9.6 Definitions

- **Answered search:** at least one match, **and** the visitor then opens a product, changes a filter, shares, or chooses "yes" on feedback.
- **Fully understood search:** no unused words, other than filler such as "show me."
- **Visit:** all events with the same visit ID.

A person may get the answer from the headline and leave, so "answered" will read low. Watch its direction more than its level.

### 9.7 How it stays private

```
Public website  --->  Collector  --->  Private store  --->  Dashboard
(anyone)              (write only)     (key needed)         (Gem's laptop)
```

| ID | Requirement | Priority |
|---|---|---|
| TR-18 | The dashboard is a separate app, not part of the public site or its build | P0 |
| TR-19 | In version 1 it runs on Gem's laptop and answers only on `localhost` | P0 |
| TR-20 | The key that reads data stays in a local settings file, never in the public code or a public repository | P0 |
| TR-21 | The public collector can only add events. It cannot read, change or delete them | P0 |
| TR-22 | The collector accepts only the event types listed here, limits their size and rate, and rejects the rest | P0 |
| TR-23 | No link to, or mention of, the dashboard address on the public site | P0 |
| TR-24 | If it moves to a private host later, it needs a login and must be hidden from search engines | P2 |

The collector itself has to be reachable from the internet because visitors' browsers send events to it. Only the stored data and the dashboard are private.

---

## 10. Technical approach

| Part | Approach |
|---|---|
| Public site | Static files, one page per food, one data file per food. 🟡 **[EM-17]** Runs on localhost until Gem approves a release, then on Vercel |
| Search | Runs in the browser, using shared rules and synonym files |
| Data build | Script run on Gem's computer, twice a year |
| AI | Used only during the build |
| Collector | 🟡 **[EM-17]** ~~A Vercel Function: one small serverless function that also turns the IP address into a rough location, then drops it~~ 🟡 **[EM-26]** A Google Apps Script web app that can only add rows |
| Event store | ~~Small database with a free tier~~ 🟡 **[EM-17]** ~~Neon Postgres, through Vercel. A local database file until then~~ 🟡 **[EM-26]** A private Google Sheet, copied to Gem's laptop. Test visits stay in a local file |
| Dashboard | Local web app |

### Cost

| Item | Expected cost |
|---|---|
| Each question | $0 |
| Hosting and event store | $0 while within free limits |
| Domain name | Optional yearly fee |
| AI during a build | ~~One-time cost per build; estimate it in Milestone 0~~ 🟡 **[EM-15]** Roughly $5 to $20 per full build: about 92,000 products, two passes, Claude Haiku 5.5 at $0.10 in and $0.50 out per million tokens. Confirm on a 1,000-product sample in Milestone 0 |

🟡 **[EM-17]** **Free limits, checked December 23, 2026.** Vercel Hobby, each month: 100 GB of data transfer, 1,000,000 page and file requests, and 1,000,000 function calls. Neon Free: 1 GB of storage. That is roughly 2,000 to 3,000 visits a day at about 10 requests and 10 events a visit. Vercel's Hobby plan is for personal, non-commercial use, so ads, sponsorship or sales would need a paid plan.

If traffic passes the free limits, telemetry should drop events before the public site is affected.

---

## 11. Milestones

Each milestone must pass before the next starts.

🟡 **[EM-17]** **Milestones 0 to 4 run on localhost only.** Nothing is deployed until Gem has tested it locally and says to go ahead. The first Vercel release is Milestone 5. The location and source parts of telemetry are tested locally with sample values, then again on a private Vercel preview.

| # | Milestone | Done when |
|---|---|---|
| **0** | **Prove the answers** | 20 test questions run on real data; at least 16 give useful, correct answers; at least 10 findings are worth sharing |
| **1** | **Data build** | The first 10 foods pass the data rules and the build report is clean |
| **2** | **Granola, complete** | One food works end to end on a phone, including search and ~~playground~~ 🟡 **[EM-19]** one-tap filters |
| **3** | **First 10 foods** | Their food pages and Home are complete |
| **4** | 🟡 **[EM-16]** **Telemetry** (was 5) | Events arrive, the dashboard runs locally, test clicks from LinkedIn, YouTube, X and Nanobits show the right platform, and privacy rules are tested |
| **5** | 🟡 **[EM-16]** **Soft launch, 10 foods** (new) | The launch checklist passes for 10 foods. The site is live but not promoted. Run it until 500 searches or 4 weeks, then reset the section 3 targets and reorder the remaining foods |
| **6** | 🟡 **[EM-16]** **All 52 foods** (was 4) | Every food passes the data rules, each has at least one checked finding, and aisle pages are complete. A food that fails is held back, not the launch |
| **7** | 🟡 **[EM-16]** **Full launch** (was 6) | The checklist below is complete |

> 🟡 **[EM-16]** **Why:** search rules are the riskiest part, and only real questions test them. The original order built 42 more foods before anyone used the first 10.

**If Milestone 0 fails:** with 10 to 15 good answers, cut to the foods that work. Below 10, stop and rethink.

> 🟡 **[EM-22]** **Now:** Gem chose to build all 52 foods before launch. ~~Whether the soft launch still starts with 10 foods or uses all 52 is open.~~ 🟡 **[EM-30]** The site went live with all 52. The usage tracking and feedback link still come before any launch.

### 20 test questions

> 🟡 **[EM-22]** One question was added for each of the 42 new foods, so the build now checks 62. They are in `atlas/build/questions.mjs`.

> 🟡 **[EM-9]** Save these with their expected answers as automated tests, run on every build. A question passes when the understood filters are right **and** a person has checked the top three products.
>
> EM check of thin or tricky ones: question 16 has 58 matches, 34 once vague "spices" are left out; question 18 has 11; question 10 has 287 of 333 strawberry yogurts listing strawberries.

1. Granola with oats, walnuts and pumpkin seeds, lowest calories
2. Granola without coconut
3. Granola under 10 g sugar
4. Cereal with the most fiber
5. Cereal with no added sugar
6. Snack bars with most protein and least sugar
7. Bars with no chocolate
8. Yogurt with most protein
9. Low sugar yogurt without sucralose or stevia
10. Strawberry yogurt that lists strawberries
11. Bread with high fiber and low sodium
12. Bread without high fructose corn syrup
13. Potato chips with the fewest ingredients
14. Chips without sunflower oil
15. Low sodium crackers
16. Pasta sauce without onion or garlic
17. Pasta sauce with no added sugar
18. Peanut butter with only peanuts
19. Almond butter without palm oil
20. Salad dressing with olive oil and low sugar

**Early check on question 1:** ~~10 of 409 granolas match, and the lowest is 292 calories per 100 g.~~ 🟡 **[EM-3]** 8 of about 393 match, and the lowest is 436. Milestone 0 result, after grouping: 7 of 348, still from 436.

### Launch checklist

- [ ] All P0 requirements pass
- [ ] 20 test questions pass on the live site
- [ ] 50 random products match the USDA file exactly
- [ ] Every published finding was checked against its product list
- [ ] No page says "free from" or "safe" about a product
- [ ] The allergy notice appears for 10 test phrases
- [ ] The site works with telemetry blocked
- [ ] 🟡 **[EM-3]** For each food, a person has checked the 10 lowest-calorie products against the USDA record and the brand's site
- [ ] 🟡 **[EM-12]** Test phrases with health words store none of those words
- [ ] Stored events contain no IP address
- [ ] The public code contains no private key
- [ ] The dashboard cannot be opened from another device
- [ ] Keyboard, screen reader and phone checks pass

---

## 12. Risks

| Risk | Why it matters | Response |
|---|---|---|
| **Labels are old** | In a check of 10 random products, 2 differed from the company's current site, 3 matched a store listing and 5 could not be confirmed. One old entry did not show pork fat or whey | Use 2023 or later, show dates, lead with patterns, keep warnings |
| **Someone uses it for an allergy** | Could cause real harm | FR-22 to FR-25; never market it for allergies |
| **"Spices" and "natural flavors" hide ingredients** | "No garlic" answers can be wrong | Mark as "could contain it" and leave out by default |
| **Rules miss how people talk** | Search feels broken | Show what was understood; use the "Fix next" list weekly |
| **Findings are dull** | No reason to share or return | Milestone 0 requires 10 good ones |
| 🟡 **[EM-3]** **Bad source values rank first** | Sorting pulls errors to the top, so a small error rate looks large | DR-7, plus a hand check of the top 10 per food |
| **A brand objects** | Name findings may feel like accusations | Neutral wording, visible source and date, report link |
| **Fake telemetry events** | The collector is public | Limits, fixed event types and bot filtering |

---

## 13. Open questions

| # | Question | Current assumption | Owner |
|---|---|---|---|
| 1 | Is Open Food Facts more current, and should it fill gaps? | Not in version 1. Its license must be checked first | Gem |
| 2 | Should "under 10 g sugar" mean per serving, as on a package? | Per 100 g, stated on the button | Gem |
| 3 | Which domain should we use? | Name is decided. Check domain availability and trademarks before launch | Gem |
| 4 | Will the code and cleaned data be public? | Yes, except telemetry | Gem |
| 5 | Do European privacy rules need a consent notice for this telemetry? | Check before promoting the site in Europe. 🟡 **[EM-12]** The per-tab visit ID is stored in the browser, so it may count even without cookies. Until this is answered, send no telemetry from the EU or UK | Gem |
| 6 | Which event store has the best free limits today? | ~~Compare in Milestone 0~~ 🟡 **[EM-17]** Closed: Neon Postgres | Engineering |

---

## Sources

- [USDA FoodData Central downloads](https://fdc.nal.usda.gov/download-datasets)
- [USDA FoodData Central API guide and license](https://fdc.nal.usda.gov/api-guide)

All counts come from the October 2026 Branded Foods file. They are first-pass results using word matching, and Milestone 1 will replace them.
