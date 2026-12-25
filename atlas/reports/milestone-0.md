# Milestone 0: prove the answers

**Result: passed.** December 23, 2026. First 10 foods, October 2026 USDA file.

| Test | Needed | Result |
|---|---|---|
| Test questions understood correctly | 16 of 20 | 20 of 20 |
| Top three answers fit the question | 16 of 20 | 20 of 20, after fixing the problems below |
| Findings worth sharing | 10 | 12 candidates |
| Slowest search | under 200 ms | under 5 ms on this laptop; test on a phone in Milestone 2 |

Claude read the top answers against the USDA ingredient text. Nobody has yet compared them with current packages or brand websites.

## Findings

| Finding | Numbers | Labels read so far |
|---|---|---|
| **Most peanut butter is not just peanuts** | 11 of 126 list only peanuts; 22 if salt is allowed; 75 list an added sugar. Leaves out 30 flavored ones, such as chocolate and honey | All 11, plus every near-miss |
| Strawberry cereals that don't list strawberries | 20 of 37 | All 20 |
| Strawberry yogurts that don't list strawberries | 29 of 241 | All 29. One H-E-B label lists pineapple, so its record looks mixed up; remove it before publishing |
| Dressings that list olive oil but put another oil first | 123 of 157 | 14 |
| "Wheat bread" that doesn't start with whole wheat | 79 of 91 | 14 |
| Pasta sauces with no onion, garlic or vague "spices" | 10 of 604 | All 10. A tomato paste and a jar of tomatoes with olives were removed |
| "Veggie" chips and snacks that start with potato | 30 of 77 | 6 |
| Granolas with less sugar than the typical cereal | 312 of 348 | Calculated from nutrition values |
| Cereals that are at least 30% sugar | 425 of 1,024 | Calculated from nutrition values |
| Breads that list an added sugar | 612 of 736 | None yet |
| Crackers that list an added sugar | 781 of 1,172 | None yet |
| Protein bars with more sugar than protein | 100 of 427 | 5 |

Every finding needs a full check of its product list before it is published.

## Problems found and fixed

- Labels whose only "ingredients" text is an allergy warning are excluded. They would have matched every "without" question.
- "Vegetable oil (may contain one or more of: corn, sunflower)" lists real possible oils, so it is no longer dropped as a warning.
- Labels with missing commas or brackets can be searched but are not ranked on "fewest ingredients."
- "Low sodium" now ranks by sodium, not calories.
- Look-alikes were moved out: muesli and raisin bran from granola, canned tomatoes from pasta sauce, fruit snacks from chips.

## Hand check of food types (December 23, 2026)

Claude read 20 random products per food and judged whether each belongs. At least 19 of 20 must be right. The BRD asks for a person to do this check; that has not happened yet.

| Food | First check | After the rules were fixed |
|---|---|---|
| Granola, cereal, bars, yogurt, nut butters, dressing | 20 each | Not needed |
| Pasta sauce | 19 | 20 |
| Crackers | 18 | 20 |
| Bread | 16 | 20, counting two sweet loaves as bread; 18 without them |
| Chips and pretzels | 18 | 20 |

A bread, chip or cracker must now say so in its own name. Cheese-only crisps are no longer chips.

## Website on localhost

Home, 10 food pages and About, checked at desktop and phone width. 52 of 52 tests pass. Not built yet: the "Did this answer your question?" link (it needs the usage tracking milestone). Not checked yet: a real phone, a screen reader, and full keyboard use.

Full answers: [milestone-0-answers.md](milestone-0-answers.md). Excluded products and reasons: [excluded.csv](excluded.csv).
