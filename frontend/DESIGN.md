# Traily design system: Outdoor Editorial

Adopted 2026-12-15. It replaces "Teren". Traily should look like a contemporary outdoor product
crossed with an editorial hiking journal.

References, for principles only. Do not copy their branding:
- Oura: editorial restraint, a warm ground, a light serif.
- Nike: bold type, with photographs doing the talking.
- Airbnb: functional search and discovery.

Every page uses this one system, from the public home to the admin panel. Change it here first,
then in code (`src/index.css` `@theme`).

## Principles

1. **The trail data is the content.** Length, ascent, highest point and duration always appear in
   that order, with tabular figures.
2. **Asymmetry over symmetry.** Photographs and type sit apart rather than stacked. Sections vary
   their composition: a lead item with smaller ones beside it, a register list, a dark band. Do not
   repeat the same card grid.
3. **Spend boldness in one place per view:** the serif display line, a photograph, or the forest
   band. Everything around it stays quiet.
4. **A trail without a photograph still looks intentional**, through its topographic surface (see
   Photography).
5. **Never invent data.** There is no elevation profile in the API, so graphics use only real
   fields. No fake statistics.
6. **The client talks only to the Engine.** No third-party fonts, tiles or images at runtime; fonts
   are self-hosted.

## Brand

- **Mark:** a forest disc holding one lime contour line drawn as a summit, with a lime dot at the
  top for the blaze of a marked trail. It lives in `src/components/ui/Logo.tsx` and
  `public/favicon.svg`.
- **Wordmark:** "Traily" in Fraunces 600, optical size 72, tracking −0.035em, in Forest on light
  grounds and Paper on dark ones. Mark it `translate="no"`.

## Colour

| Token | Name | Hex | Use |
|---|---|---|---|
| `paper` (= `bg`) | Papir | `#F3F0E7` | page background, cards on dark bands |
| `stone` (= `surface`) | Kamen | `#E4E2D5` | register section, no-photo surfaces, hover fills |
| `forest` (= `primary`) | Šuma | `#213B2C` | headings, primary actions, focus ring, the dark band |
| `forest-deep` | Šuma tamna | `#182C20` | primary hover |
| `moss` (= `field`) | Mahovina | `#798467` | field borders, contours, large rank numerals; **never body text** (3.5:1) |
| `lime` | Limeta | `#D1E478` | selective accent **on Forest only** (CTA, labels, units, unread badge with Forest text) |
| `ink` | Mastilo | `#20241F` | body text, footer ground |
| `ink-muted` | Mastilo 70 | `#535A4E` | secondary text (≥ 4.5:1 on Paper and Stone) |
| `line` | Linija | `#D2CFC1` | hairline dividers |
| `sky` | Nebo | `#2F5F7A` | weather icons only |
| `danger` | Greška | `#A3301F` | errors, destructive actions |
| `warning` | Upozorenje | `#7A5200` on `#F4E6C2` | stale forecast, strong wind |
| `success` | Uspeh | `#2E5A3C` on `#DFE6CF` | confirmations |

Rules:
- Lime never sits on Paper or Stone as text or as a thin line.
- On Forest, secondary text is Paper at 70–80% opacity.
- Colour never carries meaning alone: pair it with text or a shape.

Avoid:
- gradients and decorative washes;
- glassmorphism;
- violet;
- dark overlays on photographs;
- shadows except on floating layers (menu, dialog, filter sheet).

## Typography

| Role | Family | Notes |
|---|---|---|
| Display, headings, trail names, large figures | **Fraunces** (variable, opsz + wght) | weight 400, optical sizing auto, tracking −0.025em (`.display` class) |
| UI and body | **Manrope** (variable) | 500 normal, 600–700 for labels, buttons and figures; `tnum` for data |

Both fonts are self-hosted through `@fontsource-variable` and include latin-ext, which covers
č, ć, š, ž and đ.

Scale (px):

| Role | Size |
|---|---|
| Caption and labels | 12–13 |
| Body | 16 |
| Lead | 19 |
| Card titles | 22–36, by card size |
| h2 | 52, 40 on phones |
| Hero h1 | 54 on phones, 84 on tablets, up to 106 at ≥ 1024 (`clamp(78px, 7.1vw, 106px)`) |
| Figures in stat rows | 40–48 Fraunces |

Write in sentence case. Do not use:
- all-caps labels;
- middle-dot meta strings;
- arrows appended to buttons;
- one word accented inside a headline.

A short label above a heading is allowed only when it says why the content is there (for example
"Izdvojena staza" or "Na fotografiji"), set in lime on Forest.

## Spacing and layout

- **Grid:** 8 px (4 · 8 · 12 · 16 · 24 · 32 · 40 · 48 · 64 · 80 · 96).
- **Container:** max 1240 px. Side padding is 24 px, or 16 px on phones. Left and right edges are
  equal, except for a deliberate photo bleed to the viewport edge in the hero.
- **Section rhythm:** 80–96 px on desktop, 56–64 px on phones. A section starts with its h2. A
  section's header row may hold the h2 and one action aligned to its baseline.
- **Radius:**
  - 2 px: photographs and tags;
  - 4 px: fields and panels;
  - full (pill): buttons, chips and the search bar only;
  - a full circle: the avatar and the mark.
- No border-and-shadow cards. Content separates through hairlines, ground changes (Paper, Stone,
  Forest) and space.

## Photography

- Use authentic landscape and trail photographs only. Do not cover them with dark overlays and do
  not put captions under them. Credits go in one footer line.
- **Hero:** the photograph is set apart from the type, on the right at ≥ 1024 bleeding to the
  viewport edge, and below the search on phones. A Forest data card may overlap its edge.
- **Ratios:**
  - lead card 3:2;
  - side card 4:5;
  - register thumbnail 4:3;
  - form side photo 4:5.
- **No photo:** a Stone surface with contour lines generated from the trail's own values (seeded by
  trail id, density from `highest_point_m`), plus the mountain range name.
- **Contours as graphics:** `ContourField` draws faint Moss lines behind the hero, and Lime lines at
  low opacity on the Forest band. It is never placed under body text at a contrast that could
  hurt legibility.
- Load images lazily, except the hero, with fixed dimensions so there is no layout shift.

## Signature elements

- **Visinski lenjir:** a vertical altitude scale marking `highest_point_m` and the span of
  `total_ascent_m`. It has Paper and Forest tones.
- **Hero data card:** a Forest card over the hero photograph naming the place shown and giving its
  real trail figures. It links to the trail.
- **Register:** search results line up their figures in columns so trails compare at a glance.

## Components

- **Navigation**
  - Sticky Paper bar: mark and wordmark, text links, search, bell, avatar, and the primary pill
    "Objavi stazu".
  - The active link is Forest and bold, with a 2 px underline.
  - The bell's unread badge is Lime with Forest text.
  - On phones: a full-screen menu with Fraunces links, and a bottom bar with four items. The
    active item is Forest with a top bar.
- **Search:** a white pill bar with labelled segments (Staza ili vrh, Planinski masiv) and a Forest
  submit button. Difficulty chips sit below it. On phones the segments stack inside a 24 px-radius
  box.
- **Trail cards**
  - *Lead card:* photo 3:2 with the difficulty tag, a rank numeral in Moss Fraunces (only where the
    list really is a ranking), meta line, Fraunces title, stat row, then rating and author after a
    hairline.
  - *Side card:* photo 4:5 on the left, data on the right.
  - *Register row:* thumbnail, title block and stat columns.
  - The whole card is one link. On hover the title underline draws in and the photo zooms 1.03.
- **Stat row:** small labels, values in Manrope 700 Forest, each cell behind a 2 px Forest/15 rule.
  The large variant uses 40–48 px Fraunces figures, with units in Moss (Paper) or Lime (Forest).
- **Difficulty:** text plus a shape: laka ●, srednja ■, zahtevna ◆.
- **Buttons:** pill-shaped, 44 px minimum height, verb + object labels.

  | Variant | Look | Where |
  |---|---|---|
  | primary | Forest | light grounds |
  | secondary | Forest outline | light grounds |
  | tertiary | text link | anywhere |
  | lime | Lime with Forest text | primary on the Forest band |
  | ghost-paper | Paper outline | the Forest band |

  Use one primary per view.
- **Forms:** white fields with a Moss border and 4 px radius, label above, help or error below
  (linked with `aria-describedby`). Choices are pill chips that turn solid Forest when selected.
- **Featured trail band:** a Forest ground with Lime contours. It holds a large Fraunces title, the
  record and rating column, the large stat row, the altitude ruler with details, and the route as
  a numbered sequence on a vertical line.
- **Weather panel ("Uslovi na vrhu")**
  - A Paper card. The current temperature is large Fraunces, readings are in a hairline list, and
    three days sit side by side.
  - Strong wind gets a warning tag.
  - `stale` shows the warning band "Podaci možda nisu aktuelni".
  - `unavailable` shows a neutral message and never breaks the page.
- **Tables (user and admin):** hairline rows, a Stone header, tabular numbers, row actions at the
  end.
- **States, for every data view:**
  - a skeleton while loading;
  - an empty state with an action;
  - an error with retry;
  - a success message;
  - "Funkcija još nije dostupna" for routes that return 501.

## Motion

Motion is used only in answer to an action:
- hover and press on buttons;
- the title underline and the photo zoom (1.03) on linked cards;
- opening menus, sheets and dialogs.

There is one entrance on the home hero. Respect `prefers-reduced-motion`. No scroll-triggered
reveals and no parallax.

## Responsive

- **Breakpoints:** 390 · 768 · 1024 · 1440.
- **Home hero:** one column on phones (type, search, photo); type and photo side by side at
  ≥ 1024. The hero stays short enough that trails show on the first screen at 1440 × 900.
- **Popular:** the lead card and side cards sit side by side at ≥ 1024 and stack below.
- **Register:** filters in a horizontal bar at ≥ 1024, a bottom sheet below.
- **Touch targets** are at least 44 px. Nothing scrolls sideways at 320 px.

## Accessibility

WCAG 2.2 AA:
- text contrast at least 4.5:1, and Moss only for large or non-text elements;
- a visible focus ring: 2 px Forest on light grounds, Lime on Forest;
- a skip link;
- semantic landmarks;
- one `h1` per page, with heading levels in order;
- menus and dialogs reachable by keyboard;
- a live region for results and real-time notifications.
