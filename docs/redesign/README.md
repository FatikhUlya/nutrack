# NUTRACK redesign: audit, UX strategy, design system and QA

Scope: the whole Next.js app (login, Beranda, Progres, Makanan Saya, Profil, and every logging flow).
Visual reference: `Downloads/New UI UX` (12 images: lavender, minimal, orb motif, floating pill nav).
App copy is Indonesian; this document is in English.

---

## 1. UI/UX audit (before the redesign)

Each finding is a **Finding** (seen in the code or behaviour) unless marked **Assumption**.

### Critical: blocked or misleading core tasks
| # | Issue | Evidence | Fix |
|---|---|---|---|
| C1 | **Manual entry unreachable from Home.** The only way to log without a photo was hidden inside search. | `LogActionModal` offered scan and search only. | A single log sheet offers Scan, Search and Manual, plus Weight. |
| C2 | **Saved foods unreachable on mobile.** `/saved` was missing from the bottom nav. | `BottomNav` had 3 items, no Saved. | Labelled nav: Beranda, Progres, **Makanan**, Profil, plus a centre "Catat" button. |
| C3 | **Entries could not be edited.** Only delete was possible. | No edit path in `MealDetailModal`. | Edit and delete with **undo** (toast action). `updateFoodEntry` now also syncs `meal_type` and `consumption_date`. |
| C4 | **Fake data shown as real:** "108 kcal burned" was hard-coded. | `CalorieSummaryCard`. | Removed. No data source exists for burned calories. |
| C5 | **The scanner saved items the user had not confirmed.** Hidden detections were logged. | `FoodScannerModal`. | Every detected item is listed with an include toggle and a portion stepper. |

### High
| # | Issue | Fix |
|---|---|---|
| H1 | The "Save to favourites" checkbox in manual entry did nothing. | Now calls `storage.createSavedFood`. |
| H2 | The "Recently had" list was a fixed array, not history. | Real "Terakhir dicatat" list built from `getAllFoodEntries`. |
| H3 | Dead "⋯" buttons, and a scanner serving-unit `<select>` that changed nothing. | Removed. |
| H4 | Clicking a Stats bar both drilled down and navigated away to Home. | Drill-down stays inside Progres. An explicit "Buka di Beranda" button appears on the day scope. |
| H5 | Deleting a saved food had no confirmation. | `ConfirmationDialog`. |
| H6 | Animation classes `fade-in`, `slide-up` and `toast-in` were used but never defined, so modals and toasts popped in abruptly. | Defined in Tailwind (`fade-in`, `sheet-up`, `pop-in`, …). |
| H7 | Dialog width came from a dynamic `sm:${size}` class that Tailwind never generated, so every dialog had the same width. | Static size map. |
| H8 | Nested dialogs: Escape closed all of them. Two scroll locks fought each other. Focus was not restored on close. | Escape stack, shared scroll-lock counter, focus restore. |
| H9 | The meal "nutrition grade" (A–E) came from an undocumented heuristic and read like a medical judgement. | Removed. Status is now shown against the user's own target. |

### Medium
- M1: Mixed English and Indonesian labels. Everything is now Indonesian.
- M2: 856 hard-coded hex colours (an old neon palette). Everything now uses tokens. Hex remains only in `theme.ts` and the food illustration SVGs.
- M3: Semantic colours failed WCAG AA on light surfaces. They were darkened: success `#0E7A4B`, warning `#9A5C00`, danger `#C9353B`.
- M4: `maximumScale: 1` blocked pinch-zoom. It is removed. Inputs are 16 px on mobile, so iOS no longer auto-zooms.
- M5: When no personal target existed, the app used a default target without saying so. A "Target standar" badge now links to Profil.
- M6: The reset copy said "profile stays safe", but `clearAllData` also deletes saved foods, and in local mode the local profile too. The copy now states what is deleted.
- M7: Icon-only navigation had no text labels. All navigation is now labelled.

### Low
- L1: Unused components (`ProgressBar`, `ProgressRing`, `MealSection`, `MacroBreakdownCard`) were deleted.
- L2: There were no empty states on Progres or Makanan Saya. Added.
- L3: Voice search was shown in browsers without SpeechRecognition support. It is now shown only when supported.

---

## 2. Users

### Proto-personas (Assumptions: no user research was available)
- **Rani, 29, office worker, losing weight.** Logs on her phone in short moments. Needs speed (photo or recent food), a clear "how much is left today", and reassurance rather than judgement.
- **Dimas, 24, gym-goer, building muscle.** Cares about protein and weekly consistency more than single days. Often uses a laptop.
- **Admin / coach.** Creates accounts (the app has no self sign-up) and helps users set targets.

### Findings from the product itself
- Accounts are admin-created (`CreateUserModal`; the login page has no sign-up).
- Targets come from body data (BMR → TDEE → goal) in Profil, so an incomplete profile means wrong numbers.
- Data is local-first with cloud sync. Logging must work offline and feel instant.

### Core jobs
1. **Log what I ate in under 10 seconds.** The primary job.
2. Know how much I have left today: calories first, macros second.
3. See whether I am consistent over a week or a month.
4. Track my weight trend.
5. Keep my targets correct when my body or goal changes.

---

## 3. Revised journeys

**Log a meal (mobile).** Tap the centre **Catat** → the sheet pre-selects the meal by time of day → choose **Scan foto / Cari makanan / Input manual** → confirm portions → toast with **Urungkan** (undo). One sheet, with back navigation between steps instead of stacked modals.

**Fix a mistake.** Tap a meal on Beranda → detail → edit or delete → undo available.

**Check progress.** Progres → Nutrisi or Berat badan → Hari, Minggu, Bulan or Tahun. Tapping a bar drills down within Progres. "Buka di Beranda" jumps to that day's diary.

**First run.** Beranda shows a "Target standar" badge, and the next-step card says "Lengkapi profil" → Profil → live target preview → save.

---

## 4. Sitemap and navigation

```
/login                 Masuk (no app chrome)
/          Beranda     week strip · daily summary · next step · meals · weight
/stats     Progres     ?tab=berat → weight tab · Hari/Minggu/Bulan/Tahun
/saved     Makanan     Makanan Saya (saved foods) · quick log
/profile   Profil      body data & goal · target preview · password · reset · admin: create user
[global]   Catat       log sheet → scan / search / manual / weight / edit
```
- **Below 1024 px:** a floating, labelled pill bottom nav with a raised centre **Catat** button.
- **1024 px and up:** a sidebar with a "Catat makanan" primary button and the account at the bottom.

---

## 5. Feature prioritisation

| Feature | User value | Effort | Decision |
|---|---|---|---|
| Unified log sheet (scan, search, manual) | High | Medium | **Improved**: core job |
| Edit entry + undo | High | Low | **Added** |
| Recent foods in search | High | Low | **Improved** (real data) |
| Week strip with day rings | High | Low | **Added** |
| Next-step recommendation | Medium | Low | **Added** (rule-based, no AI claims) |
| Saved foods + quick log | Medium | Low | **Retained**, now reachable |
| Weight logging + trend | Medium | Low | **Retained**, logging moved into the sheet |
| Progres drill-down | Medium | Medium | **Improved** |
| Meal nutrition grade | Low, risky | — | **Removed** (H9) |
| "Calories burned" | — | — | **Removed** (no data source) |
| Scanner serving select | — | — | **Removed** (did nothing) |
| Saved-food picker inside the manual form | Low | — | **Removed**: search already lists Makanan Saya |

---

## 6. Design system

Source of truth: [`src/lib/theme.ts`](../../src/lib/theme.ts), consumed by [`tailwind.config.ts`](../../tailwind.config.ts) and by chart/SVG code.

### Colour
| Token | Value | Use |
|---|---|---|
| `primary` | `#6C3BFF` | CTAs, active nav, focus |
| `primary-400` | `#A085FF` | Soft accents, chart "below target" |
| `primary-100` / `primary-50` | `#E8DFFF` / `#F5F1FF` | Tinted surfaces, chips |
| `ink` | `#1F2024` | Text (`ink-soft` / `muted` / `faint` for hierarchy) |
| `blue` / `cyan` | `#598DFD` / `#3DBBFF` | Orb gradient, info, fat macro |
| `canvas` / `surface` | lavender-white / `#FFFFFF` | Page / cards |
| `success` / `warning` / `danger` | `#0E7A4B` / `#9A5C00` / `#C9353B` | AA-safe text; `*-soft` backgrounds, `*-bright` for charts |
| Macros | protein `#F5A524`, carbs `#EC4899`, fat `#598DFD` | Always paired with a text label |

### Type
Manrope (`next/font`, variable `--font-manrope`).

| Token | Size / line height | Weight |
|---|---|---|
| `display` | 40/44 | 800 |
| `h1` | 30/36 | 800 |
| `h2` | 22/28 | 700 |
| `h3` | 17/24 | 700 |
| `body` | 15/22 | 400 |
| `sm` | 14/20 | 400 |
| `caption` | 13/18 | 400 |
| `label` | 12/16 | 600 |
| `micro` | 11/14 | 600 |

Numbers use `.tabular`.

### Shape, depth and atmosphere
- **Radius:** cards 24–28 px; buttons, chips and nav are pills; inputs 16 px.
- **Shadows:** `card`, `raised`, `modal`, `glow` (primary CTA), `nav`, `focus` (3 px primary ring).
- **Atmosphere:** `.ambient` / `.ambient-strong` (radial lavender + blue glows), `.grain` (SVG noise), `.orb` (brand and AI motif: lavender → violet → cyan sphere).
- **Motion:** `fade-in`, `sheet-up`, `pop-in`, `breathe`, `spin-slow`. All are disabled under `prefers-reduced-motion`.

### Breakpoints
| Range | Layout |
|---|---|
| < 640 px | Single column; dialogs are bottom sheets |
| 640–1023 px | Centred dialogs; 2-column grids |
| ≥ 1024 px | Sidebar; Beranda uses a 2-column grid with a right rail (next step, weight) |

### Components ([`src/components/ui`](../../src/components/ui))
| Component | Variants / notes |
|---|---|
| `Button` | primary · secondary · outline · ghost · danger; sm/md/lg; `isLoading` |
| `IconButton` | plain · soft · outline · primary; `label` is required (accessible name) |
| `Card`, `SectionHeader` | tone plain · tinted |
| `Field`, `Input`, `NumberInput`, `Textarea`, `Select` | left icon, unit suffix, error and hint text, `aria-describedby` |
| `Dialog`, `ConfirmationDialog` | sheet on mobile; sizes; `layer` base/top; Escape stack; focus restore |
| `Toast` (provider) | success/error/info; optional action (undo) |
| `Badge` | neutral · primary · success · warning · danger · info |
| `ProgressRing`, `ProgressBar` | — |
| `SegmentedControl`, `ChipGroup` | radio semantics |
| `Stepper`, `EmptyState`, `Skeleton`, `Logo` | — |

### States
Every interactive element has hover, `focus-visible` (the `focus` ring), active (`scale-[0.98]`), disabled (50 % opacity, no pointer) and loading where it is async. Every list and chart has an empty state.

---

## 7. How the references were translated
- **Lavender ambient backgrounds with grain:** the `.ambient` and `.grain` layers on the app canvas and the login page.
- **Glossy orb:** the brand mark (`Logo`), the loading state and the Scan foto card, which ties "AI" to one recognisable shape.
- **Floating pill navigation:** the mobile bottom nav. Unlike several references, it keeps **text labels** (required by the brief).
- **Rings and soft cards:** the daily remaining-kcal ring and the per-day rings in the week strip.
- **Not copied:** brand names, logos, illustrations and screen layouts from the references.

---

## 8. QA report (9 Dec 2026)

| Check | Result |
|---|---|
| `tsc --noEmit` | Pass |
| `next lint` | Pass: 0 warnings |
| `jest` | 33/33 pass |
| `next build` | Pass: all routes compile, no warnings |
| Headless Chrome, 390×844 and 1440×900, seeded user and empty user, every route plus the log and search sheets | **0 runtime errors / console errors** |

**Defects found in browser QA and fixed:**
1. The macro area chart drew days with no data as 0 g, a false dip to zero. Those days are now gaps.
2. The weight log was assumed to be sorted. `getWeightLog` now sorts ascending on read, so "Terkini" is always the newest entry.
3. Meal rows were misaligned when a meal was empty (the chevron slot collapsed), and "Makan Siang" truncated at 390 px. The chevron slot is now kept, and the unit is hidden on mobile.

**Accessibility:**
- Labelled navigation with `aria-current`.
- Visible focus rings.
- Dialogs use `role="dialog"`, `aria-modal`, Escape, and focus restore.
- Chips and segments use radio semantics.
- Colour is never the only signal: statuses carry text badges and macros carry labels.
- Semantic text colours meet AA.
- Reduced-motion is respected.

**Not tested:**
- Real Supabase login and sync (QA ran in local mode).
- The camera on real iOS and Android devices.
- Screen readers (NVDA/VoiceOver).
- Safari.

---

## 9. Known limitations
- **No calories-burned data source**, so energy balance shows intake only.
- **Popular food values are legacy data** and have not been checked against a nutrition database.
- **`clearAllData` scope:** it deletes saved foods as well as entries (and the local profile in local mode). The copy now says so, but the behaviour is unchanged.
- **Date handling:** `getDailyNutritionForRange` parses `YYYY-MM-DD` with `new Date(str)`, which treats it as UTC. Days can shift for users west of UTC. Not changed in this redesign.
- **Toasts:** at most 3 are shown at a time. Older ones are dropped.
- **Mobile table:** the Rincian table on Progres scrolls horizontally on phones.
- **Builds need network access:** `next/font` downloads Manrope at build time.
