# The other 42 foods: hand check and counts

December 24, 2026. October 2026 USDA file.

**Claude did this check, not a person.** A person still needs to repeat it before launch: `node build/sample.mjs <seed> <food>`.

## How it was done

Random samples of 20 product names per food, in repeated rounds. At least 19 of 20 must belong. After each round the rules were fixed and a new sample was drawn. Claude also looked at the lowest- and highest-calorie products of every food, because mistakes collect there.

The last full sample of all 42 foods found strays in ten foods. Those were fixed and sampled again. A search through every seasoning and soup with an unusual name then removed about 100 more products.

Examples of what was moved or removed: frozen vegetables from canned vegetables, hummus, canned tomatoes and tofu from seasonings, corned beef hash from soup, banana chocolate chip muffins from frozen appetizers, guava paste from cooking sauces, dairy drinks from plant milk.

Expect a few strays to remain. Seasonings, cooking sauces, frozen appetizers and frozen dinners are the loosest groups.

## Counts for all 52 foods

"BRD" is the early estimate in section 8.2. "On the site" is what a food's page counts by default. Other forms, such as canned soup versus dry mix, appear only when asked for.

| Food | BRD | Found | Excluded (DR-7) | Grouped as repeats | Products | Other forms | On the site | Products vs BRD |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Breakfast cereal | 2,297 | 1,657 | 74 | 109 | 1,474 | 450 | 1,024 | -36% |
| Granola | 409 | 403 | 33 | 14 | 356 | 8 | 348 | -13% |
| Frozen waffles and pancakes | 177 | 182 | 1 | 2 | 179 | 0 | 179 | +1% |
| Breakfast sandwiches | 310 | 267 | 6 | 27 | 234 | 143 | 91 | -25% |
| Jams and spreads | 672 | 616 | 36 | 15 | 565 | 53 | 512 | -16% |
| Syrups | 292 | 248 | 12 | 14 | 222 | 125 | 97 | -24% |
| Bread | 2,272 | 1,999 | 47 | 123 | 1,829 | 1,093 | 736 | -19% |
| Cookies | 3,853 | 2,783 | 84 | 281 | 2,418 | 0 | 2,418 | -37% |
| Cakes and pastries | 2,646 | 2,460 | 56 | 228 | 2,176 | 0 | 2,176 | -18% |
| Baking mixes | 995 | 851 | 54 | 16 | 781 | 0 | 781 | -22% |
| Chips and pretzels | 2,419 | 2,351 | 82 | 211 | 2,058 | 0 | 2,058 | -15% |
| Crackers | 1,331 | 1,325 | 66 | 42 | 1,217 | 45 | 1,172 | -9% |
| Snack and granola bars | 1,860 | 1,854 | 44 | 132 | 1,678 | 0 | 1,678 | -10% |
| Nuts, seeds and popcorn | 4,184 | 2,752 | 131 | 210 | 2,411 | 216 | 2,195 | -42% |
| Dried fruit and trail mix | 1,052 | 1,098 | 28 | 75 | 995 | 295 | 700 | -5% |
| Candy | 4,783 | 3,469 | 160 | 381 | 2,928 | 0 | 2,928 | -39% |
| Chocolate | 2,448 | 2,956 | 100 | 524 | 2,332 | 161 | 2,171 | -5% |
| Ice cream and frozen desserts | 3,419 | 3,043 | 183 | 86 | 2,774 | 978 | 1,796 | -19% |
| Puddings and gelatin | 373 | 314 | 24 | 16 | 274 | 101 | 173 | -27% |
| Cheese | 3,673 | 3,356 | 70 | 203 | 3,083 | 578 | 2,505 | -16% |
| Yogurt | 1,661 | 1,605 | 29 | 93 | 1,483 | 207 | 1,276 | -11% |
| Milk | 646 | 529 | 28 | 78 | 423 | 145 | 278 | -35% |
| Plant-based milk | 200 | 267 | 3 | 8 | 256 | 0 | 256 | +28% |
| Cream and creamers | 395 | 581 | 20 | 37 | 524 | 75 | 449 | +33% |
| Juice | 1,633 | 1,989 | 76 | 136 | 1,777 | 266 | 1,511 | +9% |
| Soda | 1,433 | 1,018 | 22 | 147 | 849 | 19 | 830 | -41% |
| Energy and sports drinks | 736 | 735 | 53 | 57 | 625 | 187 | 438 | -15% |
| Iced tea | 421 | 557 | 15 | 73 | 469 | 73 | 396 | +11% |
| Drink mixes | 834 | 1,084 | 138 | 79 | 867 | 337 | 530 | +4% |
| Pasta and noodles | 1,133 | 993 | 41 | 25 | 927 | 331 | 596 | -18% |
| Rice | 558 | 610 | 18 | 23 | 569 | 289 | 280 | +2% |
| Beans | 621 | 906 | 18 | 84 | 804 | 168 | 636 | +29% |
| Soup | 1,615 | 1,528 | 21 | 96 | 1,411 | 729 | 682 | -13% |
| Canned vegetables and tomatoes | 1,025 | 1,020 | 18 | 71 | 931 | 298 | 633 | -9% |
| Canned fruit | 450 | 618 | 16 | 63 | 539 | 191 | 348 | +20% |
| Canned tuna and seafood | 510 | 494 | 21 | 42 | 431 | 25 | 406 | -15% |
| Nut and seed butters | 401 | 298 | 7 | 16 | 275 | 69 | 206 | -31% |
| Pasta sauce | 698 | 721 | 13 | 37 | 671 | 67 | 604 | -4% |
| Salad dressing | 984 | 812 | 20 | 28 | 764 | 0 | 764 | -22% |
| Ketchup, mustard and BBQ sauce | 985 | 582 | 51 | 22 | 509 | 0 | 509 | -48% |
| Dips and salsa | 1,304 | 1,273 | 43 | 59 | 1,171 | 3 | 1,168 | -10% |
| Pickles and olives | 1,877 | 1,357 | 129 | 40 | 1,188 | 133 | 1,055 | -37% |
| Cooking sauces | 1,169 | 1,418 | 92 | 31 | 1,295 | 0 | 1,295 | +11% |
| Seasonings | 1,816 | 1,594 | 121 | 48 | 1,425 | 159 | 1,266 | -22% |
| Cooking oils | 497 | 462 | 100 | 7 | 355 | 48 | 307 | -29% |
| Pizza | 780 | 1,021 | 16 | 29 | 976 | 0 | 976 | +25% |
| Frozen dinners | 1,539 | 1,484 | 25 | 35 | 1,424 | 169 | 1,255 | -7% |
| Frozen appetizers | 1,207 | 1,126 | 18 | 58 | 1,050 | 320 | 730 | -13% |
| Frozen vegetables | 664 | 845 | 22 | 32 | 791 | 237 | 554 | +19% |
| Frozen fish and seafood | 636 | 611 | 23 | 40 | 548 | 0 | 548 | -14% |
| Deli meats | 932 | 898 | 18 | 58 | 822 | 42 | 780 | -12% |
| Sausages, hot dogs and bacon | 1,505 | 1,440 | 34 | 78 | 1,328 | 51 | 1,277 | -12% |
| **Total** | **70,330** | | | | **57,461** | | **48,577** | |

## Gaps over 20%

Breakfast cereal (-36%), Breakfast sandwiches (-25%), Syrups (-24%), Cookies (-37%), Baking mixes (-22%), Nuts, seeds and popcorn (-42%), Candy (-39%), Puddings and gelatin (-27%), Milk (-35%), Plant-based milk (+28%), Cream and creamers (+33%), Soda (-41%), Beans (+29%), Nut and seed butters (-31%), Salad dressing (-22%), Ketchup, mustard and BBQ sauce (-48%), Pickles and olives (-37%), Seasonings (-22%), Cooking oils (-29%), Pizza (+25%).

The BRD counts came straight from USDA categories, before near-identical products were grouped (EM-6) and before foods were sorted by name and ingredients (DR-6). In the 16 foods that came in low, about 6,700 fewer products were found than the BRD expected, about 1,000 were excluded by DR-7, and about 1,400 were grouped as repeats. So most of the gap comes earlier: the name rules are stricter than USDA categories, and duplicates are removed first. How much each of those two contributes was not measured. Higher counts are probably products that USDA files under other categories.

Cooking oils is the only food with more than 20% excluded. Most of those are sprays, whose tiny servings round to zero calories.
