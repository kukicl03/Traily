# Traily design system: Outdoor Editorial

**Status:** approved 2026-12-15. It replaces "Teren"; do not go back to it.

The implemented home page (`http://localhost:5173/`) is the **visual reference** for every page:
public pages, account, journals, notifications and administration. Read this file before
building any interface. Change it here first, then in code. Tokens live in the `@theme` block of
`src/index.css`; use only those, never raw hex or ad-hoc sizes.

Traily should look like a contemporary outdoor product crossed with an editorial hiking journal.

References, for principles only. Do not copy their branding:
- Oura: editorial restraint, a warm ground, a light serif.
- Nike: bold type, with photographs doing the talking.
- Airbnb: functional search and discovery.

## 1. Principles

1. **The trail data is the content.** Length, ascent, highest point and duration always appear in
   this order, with tabular figures.
2. **Asymmetry over symmetry.** Type and photographs sit apart, never text on a darkened photo.
   Each section on a page uses a different composition: a lead item with smaller ones beside it, a
   register list, a dark band, a split with a photograph.
3. **Spend boldness in one place per view:** the display line, a photograph, or the Forest band.
   Everything around it stays quiet.
4. **Grounds separate content, not boxes.** Paper, Stone and Forest grounds, hairlines and space do
   the separating. There are no card shadows and no border-plus-shadow cards.
5. **Never invent data or statistics.** Graphics use only real API fields; there is no elevation
   profile in the API.
6. **Self-contained:** no runtime requests to third-party hosts for fonts, maps or images.

### What to avoid

These are the commonest signs of a generated page. Do not use:

| Area | Avoid |
|---|---|
| Hero | a full-screen stock photo with a dark overlay and huge white text |
| Effects | glassmorphism, gradients, decorative washes, violet |
| Cards | a grid of identical rounded cards with the same shadow; a generic bento grid |
| Labels | ALL-CAPS eyebrow labels on every heading; numbered 01/02/03 markers on things that are not a sequence |
| Text | meta strings joined with middle dots, `→` appended to buttons, one word accented in a headline |
| Pages | SaaS template sections, filler copy, fake numbers |
| Motion | animations without a reason, fade-ins on scroll |

## 2. Brand

- **Mark** (`LogoMark`): a Forest disc holding one Lime contour line drawn as a summit, plus a Lime
  dot that recalls the blaze of a marked trail. It is also the favicon (`public/favicon.svg`).
  Keep a clear space of at least ½ the mark's size around it. Never recolour, outline or rotate it.
- **Wordmark** (`Logo`): "Traily" in Fraunces 600, optical size 72, tracking −0.035em, Forest on
  light grounds (`tone="ink"`) and Paper on Forest or Ink (`tone="paper"`). Mark it
  `translate="no"`.
- **Voice:** plain, specific Serbian (Latin script), sentence case. Buttons are a verb plus an
  object: "Zabeleži prelazak", "Sačuvaj prelazak", "Objavi stazu". Error messages say what
  happened and how to fix it, without apologising.

## 3. Colour

### Palette

| Token | Name | Hex | Role |
|---|---|---|---|
| `paper` | Papir | `#F3F0E7` | page ground; cards on dark bands |
| `stone` | Kamen | `#E4E2D5` | alternate section ground, no-photo surfaces, hover fills, avatar |
| `forest` | Šuma | `#213B2C` | headings, primary actions, focus ring, the dark band |
| `forest-deep` | Šuma tamna | `#182C20` | primary hover |
| `moss` | Mahovina | `#798467` | field borders, contours, large rank numerals |
| `lime` | Limeta | `#D1E478` | selective accent **on Forest only** |
| `lime-hover` | Limeta tamnija | `#C3D76A` | hover of the lime button |
| `ink` | Mastilo | `#20241F` | body text, footer ground |
| `ink-muted` | Mastilo 70 | `#535A4E` | secondary text |
| `line` | Linija | `#D2CFC1` | hairline dividers |

### Semantic tokens

| Token | Value | Use |
|---|---|---|
| `bg` | = paper | page background |
| `surface` | = stone | panels |
| `primary` | = forest | actions and links |
| `primary-hover` | = forest-deep | |
| `field` | = moss | form field borders |
| `sky` | `#2F5F7A` | weather icons only |
| `danger` | `#A3301F` | errors, destructive actions |
| `warning` | `#7A5200` on `warning-bg` `#F4E6C2` | stale forecast, strong wind |
| `success` | `#2E5A3C` on `success-bg` `#DFE6CF` | confirmations |
| `sky-bg` | `#DFE5E0` | reserved for weather surfaces |

### Contrast rules

- `ink` and `ink-muted` pass AA on Paper and Stone.
- Paper text on Forest is about 10:1; Lime on Forest is about 8:1.
- `moss` is about 3.5:1, so use it **only** for non-text elements and display text of 24 px or more.
- Lime never appears on Paper or Stone as text or as a thin line. On light grounds use Forest
  instead (the unread badge pairs Lime with Forest text and a Paper ring).
- On Forest, secondary text is Paper at 70–80% opacity, and hairlines are Paper at 20–25%.
- Colour never carries meaning alone: add text, a shape or an icon.

## 4. Typography

| Role | Family | Settings |
|---|---|---|
| Display: headings, trail names, large figures | **Fraunces** (variable, opsz + wght, `opsz.css`) | `.display` class: weight 400, optical sizing auto, tracking −0.025em |
| UI and body | **Manrope** (variable) | 500 body; 600 buttons and meta; 700 labels and figures; `tnum` for every number |

Both fonts are self-hosted through `@fontsource-variable` and include latin-ext, which covers
č, ć, š, ž and đ.

| Token or class | Size / line height | Use |
|---|---|---|
| `text-label` | 12 | field labels inside the search bar, stat labels, tab bar |
| `text-caption` | 13 / 1.45 | meta, help, error text, badges |
| `text-small` | 15 | chips, nav links, compact figures |
| `text-body` | 16 / 1.6 | body |
| `text-lead` | 19 / 1.5 | intro paragraphs |
| card titles | 21–36 Fraunces | 21–24 register row, 22–25 side card, 30–36 lead card |
| `text-h3` | 26 / 1.18 | sub-headings; 28–30 Fraunces inside panels |
| `SectionHeading` | `text-h2-sm` 40 → `text-h2` 52 at ≥ 768, line height 1.02 | every section h2 on light grounds |
| hero `h1` | 54 phone, 84 tablet, `clamp(78px, 7.1vw, 106px)` at ≥ 1024, line height 0.95 | one per page |
| large figures | 40–48 Fraunces (stat row), 56 (record), 64–76 (temperature) | |

Rules:
- Use sentence case and keep text lines to about 72 characters.
- Headings use `text-wrap: balance` and paragraphs use `pretty` (both global).
- A short label above a heading is allowed only when it gives a reason ("Izdvojena staza",
  "Na fotografiji"), in Lime on Forest, `text-caption` bold.

## 5. Spacing and layout

- **Grid:** 8 px (4 · 8 · 12 · 16 · 24 · 32 · 40 · 48 · 64 · 80 · 96).
- **Container** `.wrap`: max 1240 px content, side padding 16 px on phones and 24 px from 768.
  Left and right edges are equal. The only exception is the hero photograph, which bleeds to the
  viewport edge at ≥ 1024.
- **Section rhythm:** 56–64 px vertical padding on phones, 80–96 px on desktop. A section that
  follows the hero starts at 40–48 px so content shows above the fold.
- **Section header:** `SectionHeading` with an optional one-line intro; one action aligned to the
  bottom on the right at ≥ 768, stacked below on phones.
- **Layouts that are in use, so reuse them before inventing:**
  - asymmetric split 7 : 5 (lead card | side list);
  - 5 : 6 (sticky photo | form);
  - content | 380–500 px side column (detail | weather, record);
  - full-width register list.
- Use grid columns `minmax(0, …)` so long Serbian words never force horizontal scrolling.

## 6. Radius and borders

| Radius | Use |
|---|---|
| `rounded-tag` 2 px | photographs, difficulty tags, small badges |
| `rounded-ui` 4 px | form fields, panels (weather card), dashed helper boxes |
| `rounded-pill` | buttons, chips, the search bar, icon buttons, tag pills on Forest |
| `rounded-full` | avatar, logo disc, step numbers, unread badge |

Borders:
- Hairlines are 1 px `line` on light grounds and `paper/20` on Forest.
- Outlines of interactive elements are `forest/25–40`, and full `forest` on hover.
- Stat cells use a 2 px `forest/15` rule on the left.
- `shadow-float` is the only shadow, for floating layers only (filter sheet, menus, dialogs).

## 7. Photography and image treatment

- Use authentic landscape and trail photographs only. No dark overlays, no tints, no captions under
  images. Credits go in one footer line.
- **Ratios:**

  | Use | Ratio |
  |---|---|
  | hero | 4:3 phone, 16:9 tablet, fills its column at ≥ 1024 |
  | lead card | 3:2 |
  | side card | 4:5 |
  | register thumbnail | 4:3 |
  | form side photo | 4:5 |

- Inside a linked card the photo zooms to 1.03 on hover, within its frame.
- Every `<img>` has `width`, `height` and `alt`, and is `loading="lazy"` except the hero
  (`fetchPriority="high"`). The alt text describes the place; decorative card photos use `alt=""`
  because the title is the link text.
- **No photograph:** `TopoSurface`, a Stone ground with contours generated from the trail itself
  (seed = trail id, density = `highest_point_m`) plus the mountain range name.
- **Hero data card:** a Forest card overlapping the photo's edge that names the pictured place with
  its real trail figures and links to the trail. Detail pages may reuse the pattern once.

## 8. Topographic graphics

- `ContourField` (`src/components/ui/ContourField.tsx`) is decorative only (`aria-hidden`):
  - Moss at opacity ≤ 0.32 on Paper;
  - Lime at about 0.16 on Forest.
- Place it absolutely behind a section, partly off-canvas. Interactive elements on top of it have
  an opaque ground (for example the `compact` chips).
- Use at most two contour fields per page. Never put them behind dense body text, never animate
  them, never use them as a pattern fill.
- Geometry comes from `src/lib/contours.ts`, the same generator as `TopoSurface`.

## 9. Icons

- Use **lucide-react** only, outline style, default stroke. Sizes:

  | Size | Use |
  |---|---|
  | 14 px (`size-3.5`) | inline in captions |
  | 16 px (`size-4`) | in buttons and chips |
  | 20 px (`size-5`) | navigation |
  | 24 px (`size-6`) | menu toggle and weather days |

- Icons are `aria-hidden`; their meaning is always in visible text or in an `sr-only` label (icon
  buttons have `aria-label`).
- Weather icons are `sky`. Success icons are Forest, or Lime on Forest. Error icons are `danger`.
- Do not use filled, duotone or emoji icons, and do not draw imitations of brand logos.

## 10. Components

These components are shared. Use them before writing markup; extend a component rather than
copying it.

| Component | File | Notes |
|---|---|---|
| `Logo`, `LogoMark` | `ui/Logo.tsx` | the brand |
| `SiteHeader` | `layout/SiteHeader.tsx` | navigation |
| `SiteFooter` | `layout/SiteFooter.tsx` | Ink footer |
| `MobileTabBar` | `layout/MobileTabBar.tsx` | phone navigation |
| `Button`, `ButtonLink` | `ui/Button.tsx` | all buttons |
| `TextField`, `SelectField`, `ChoiceGroup`, `Checkbox` | `ui/Field.tsx` | all form controls |
| `ChoiceChip` | `ui/Chip.tsx` | single-choice pill (densities `default` and `compact`) |
| `SectionHeading` | `ui/SectionHeading.tsx` | section h2 on light grounds |
| `Avatar` | `ui/Avatar.tsx` | photo, or initials when there is none or it does not load |
| `ContourField` | `ui/ContourField.tsx` | decorative contours |
| `TrailCard`, `TrailCardCompact`, `TrailRow`, `TrailMedia`, `RatingInline` | `trail/TrailCard.tsx` | trail listings |
| `TrailStats` | `trail/TrailStats.tsx` | the four figures, `compact` / `medium` (beside a side column, trail page) / `large`, `paper` / `forest` tone; "Najviša tačka" shortens to "Vrh" in phone-width rows; `medium` says "Ukupan uspon" |
| `DifficultyBadge`, `DifficultyShape`, `DifficultyLegend` | `trail/Difficulty.tsx` | difficulty |
| `AltitudeRuler` | `trail/AltitudeRuler.tsx` | altitude scale, `paper` / `forest` tone; always with the note "Visinska skala, ne profil staze." |
| `TopoSurface` | `trail/TopoSurface.tsx` | no-photo surface |
| `WeatherPanel` | `weather/WeatherPanel.tsx` | summit weather; `band` (home, Paper) and `page` (trail page, Sky ground). `WeatherCard` and `WeatherMessage` are its frame and its message, for loading and failures |
| `WeatherWarning` | `weather/WeatherWarning.tsx` | severe weather note by `StormKind`: icon, kind in words, detail; also for `storm_warning` notifications |
| `TrailHeader`, `TrailActions`, `TrailWeather`, `TrailRoute`, `TrailPreparation`, `TrailMarks`, `TrailTransits`, `TrailComments` | `features/trail/*` | sections of the trail page; `TrailTransits` and `TrailComments` carry their own forms and the actions on the user's own rows |
| `UserPhoto` | `features/trail/UserPhoto.tsx` | optional photo of a comment or crossing; opens in a new tab, disappears when broken |
| `TextAreaField` | `ui/Field.tsx` | multi-line text, same shell as `TextField` |
| `Dialog`, `ConfirmDialog` | `ui/Dialog.tsx` | native `<dialog>` modal: Paper, hairline, `rounded-ui`, `shadow-float`, Ink/40 backdrop; Fraunces `text-h3` title; actions right-aligned (stacked on phones); `error` slot above the actions; confirm focuses "Odustani" first; `placement="sheet"` = full-width bottom sheet, 20 px top corners |
| `Pagination` | `ui/Pagination.tsx` | pill page buttons, current page solid Forest; phones show arrows + "Strana X od Y" |
| `StatePanel`, `EmptyState`, `ErrorState`, `NotAvailable` | `feedback/*` | the states of section 11: hairline above, Fraunces `text-h3`, one sentence, one action |
| `Skeleton`, `SkeletonText`, `LoadingRegion`, `TrailRowsSkeleton` | `feedback/Skeleton.tsx` | pulse blocks, Stone on Paper, Paper on Stone and Forest (`on`); the region carries `aria-busy` and the spoken status |
| `SuccessStatus`, `FormAlert` | `feedback/SuccessStatus.tsx` | inline success (`success-bg`) and form-level error (`danger` hairline on white) |
| `QueryState` | `feedback/QueryState.tsx` | maps a query to loading / error / 501 / empty / success |
| `PageMessage` | `feedback/PageMessage.tsx` | whole-page message (404, no access, route error) with one h1 and one action; no error code is shown |
| `AppToaster` | `app/AppToaster.tsx` | Sonner, loaded for signed-in users only, unstyled + tokens: Paper toast, hairline, `shadow-float`; real-time events only, through `showRealtimeToast`. Crossings 6 s; a storm stands on `warning-bg` with a `warning` border for 20 s |
| `NotificationBell` | `features/notifications/NotificationBell.tsx` | 44 px bell; unread badge Lime, Forest text, Paper ring. From 768 px a 400 px panel (Paper, `shadow-float`), on phones a link to the page |
| `NotificationRow` | `features/notifications/NotificationRow.tsx` | Kind in words, trail as the title, one line of text, time; unread dot Lime on Forest; a storm on `warning-bg` |
| `useDisclosure` | `ui/useDisclosure.ts` | Open panel under a button: Esc returns the focus, closes on outside press and blur (bell, account menu) |
| `PasswordField` | `ui/Field.tsx` | `TextField` shell with a 44 px show/hide toggle inside the right edge (`aria-pressed`, "Prikaži lozinku" / "Sakrij lozinku", `Eye` / `EyeOff`) |
| `AccountMenu` | `layout/AccountMenu.tsx` | header disclosure (≥ 768): avatar + first name, panel Paper / hairline / `shadow-float` with name, email, role, the links of `accountLinks` (`layout/navigation.ts`) with icons, current page on Stone, then "Odjavi se" under a hairline |
| `AuthSplit` | `features/auth/AuthSplit.tsx` | auth page layout of section 12: form column max 440 px, photo 4:5 `rounded-tag` from 1024 (sticky on registration), no overlay or caption |
| `NoticeBand` | `features/auth/NoticeBand.tsx` | `warning-bg` band with a `warning` icon and bold title (lockout, expired session); a `status` region |
| `TrailRegister` | `features/trails/TrailRegister.tsx` | filters, count, order, active filters, rows and pages on Stone; `preview` (home, 6 rows) / `full` (`/staze`) |
| `SearchField`, `ChoiceFields`, `RangeFields` | `features/trails/TrailFilterFields.tsx` | register controls, shared by the bar and the sheet; limits are paired "Od" / "Do" fields with a unit |
| `ButtonLinkTo` | `ui/Button.tsx` | `ButtonLink` styles on a router `Link` (in-app navigation) |
| `TrailForm` | `features/trail-form/TrailForm.tsx` | one form for creating and editing a trail, see section 12; `StepsField` is its reorderable list, `TrailFormReview` its preview |
| `ImagePicker` | `features/uploads/ImagePicker.tsx` | one optional photograph: choose, 3:2 preview, replace, remove, retry; 501 is a Stone note, not an error |
| `OwnerActions` | `features/trail/OwnerActions.tsx` | "Izmeni stazu" and "Obriši stazu" as quiet Paper links beside the author on the Forest band |
| `RatingControl` | `features/trail/RatingControl.tsx` | five native radios drawn as stars (Forest fill, Moss outline) with "4 od 5" in words; sent only with "Sačuvaj ocenu" |
| `TransitDialog`, `TransitForm`, `TrailPicker` | `features/transits/*` | record or edit a crossing; asks before closing with unsaved input; from the journal the trail is chosen first |
| `JournalEntry`, `JournalTotals` | `features/transits/*` | one crossing with the day set large; the whole journal in one Fraunces sentence |
| `SavedList` | `features/saved/SavedList.tsx` | favourites and followed trails: count, pages, "Ukloni" with "Vrati" |
| `HighestPeak` | `features/authors/HighestPeak.tsx` | the one large figure of a profile, `paper` / `forest` (Lime) |
| `PersonalFields`, `FieldGroup` | `features/auth/PersonalFields.tsx` | personal data and address, on registration and the profile |
| `RestoredDraft` | `feedback/RestoredDraft.tsx` | says that unsent input was brought back, with a way to discard it |
| `DeleteTrailDialog` | `features/trails/DeleteTrailDialog.tsx` | `ConfirmDialog` that says what goes with the trail and stays open with the reason on failure |

### Navigation

- **Header:** a sticky Paper bar, 64 px tall (76 px from 768). A hairline appears once the page has
  scrolled.
  - Left: logo, then text links in `text-small`, `ink-muted`: Staze, Popularne, and "Moji prelasci"
    (own journal) for members or "Prelasci" (the section on the home page) for guests.
  - The current page is Forest and bold with a 2 px underline offset 10 px (`aria-current="page"`).
  - Right, by session (phase 2):
    - guest: search, secondary "Prijava" and primary "Registracija" (≥ 768);
    - member: search, `AccountMenu`, and the primary pill "Objavi stazu" only for authors and
      admins (≥ 768);
    - while the session is being checked: search only (no flash of guest buttons).
  - The bell with its unread badge (Lime, Forest text, Paper ring) stands left of the account, for
    signed-in users only.
- **Below 1024:** a menu button opens a full-screen Paper menu with Fraunces 34 px links, then
  the account block (member: avatar, name, role, `accountLinks` in two columns, "Objavi stazu" if allowed, "Odjavi se"; guest:
  "Registracija" primary and "Prijava" secondary). Tab cycles inside it; Esc closes it.
- **Phones (< 768):** a bottom tab bar. Guests: Staze, Pretraga, Prijava, Registracija. Members:
  Staze, Pretraga, Prelasci (own journal), Nalog (opens the full-screen menu). The active item is Forest and bold, with a 3 px Forest bar at
  the top.
- **Footer:** an Ink ground with the Paper logo, link columns headed in Lime, and one credits line.
  "Za planinare" holds the own journal, favourites and followed trails for members; "Nalog" the own
  profile and notifications, or login and registration for guests. On a short page the footer stays at
  the bottom of the window.
- **Admin:** keeps the same header and adds a left side menu inside its section (Paper links; the
  active one in Forest with a 2 px left rule). There is no separate admin theme.
  - 768–1023: the same links in a row with a 2 px underline; phones: they replace the bottom tab bar.
  - The number of waiting requests is a Lime badge beside "Zahtevi".
  - No footer and no "Objavi stazu" here. Page headings are smaller (32 px, 40 px from 768).

### Buttons

Buttons are pill-shaped, at least 44 px tall, `px-5`, Manrope 600. Hover changes the fill; pressing
moves them down 1 px. Pressing a button inside a form leaves the focus in the field: otherwise the
field's error appears first, the button moves away and the click is lost.

| Variant | Ground | Look |
|---|---|---|
| `primary` | light | Forest fill, Paper text |
| `secondary` | light | Forest/40 outline, Forest text |
| `tertiary` | any | text link with an underline on hover |
| `lime` | Forest | Lime fill, Forest text: the primary action on dark bands |
| `ghost-paper` | Forest | Paper/40 outline |
| `inverse` | dark photo or band | Paper fill, Forest text |

Use one primary per view. Toggles use `aria-pressed` and change both label and icon
("Dodaj u omiljene" / "U omiljenim").

### Form controls

- **Fields:** a white ground, 1 px Moss border, `rounded-ui`, at least 48 px tall.
  - The label sits above in `text-caption` bold; "(opciono)" marks optional fields.
  - Help or error text goes below, linked with `aria-describedby`.
  - Focus: a Forest border plus a 2 px `forest/25` ring.
  - Invalid: a `danger` border and an error message with a `CircleAlert` icon.
  - Units are shown as a suffix inside the field (km, h, min).
- **Choices:** `ChoiceGroup` / `ChoiceChip` are native radios drawn as pills. When selected they are
  solid Forest with Paper text. Multi-select uses `Checkbox`.
- **Search bar:** a white pill containing labelled segments ("Staza ili vrh", "Planinski masiv")
  and a Forest submit button. The focused segment gets an inset 2 px Forest ring. On phones the
  segments stack in a 24 px-radius box.
- **File picker:** a pill outline label "Izaberi fotografiju" with an `ImagePlus` icon. It becomes
  "Zameni fotografiju" once there is one; "Ukloni fotografiju" is a tertiary button beside it. The
  photograph itself is shown above, formats and the size limit below.

### Trail cards

The whole card is one link, and the trail name is the link text. Hover draws the title's underline
and zooms the photo. Keyboard focus shows a 2 px Forest ring around the card.

- **Lead card** (`TrailCard`): photo 3:2 with the difficulty tag top-left, then:
  - a rank numeral in Moss Fraunces 64, **only where the list is a real ranking**;
  - the meta line ("Masiv, tip");
  - the Fraunces title;
  - the compact `TrailStats`;
  - a hairline, then rating, favourites and author.
- **Side card** (`TrailCardCompact`): photo 4:5 on the left; meta, rank, title, difficulty, stats
  (≥ 768) and rating on the right.
- **Register row** (`TrailRow`): thumbnail, title block, and stats in a 440 px column at ≥ 1024 so
  figures line up from row to row. Rows are separated by hairlines. A row's own action ("Ukloni",
  "Prekini praćenje") comes after the figures on phones, never between them and the title.

### Difficulty

Difficulty is always shown as text plus a shape:

| Value | Shape |
|---|---|
| laka | circle ● |
| srednja | square ■ |
| zahtevna | diamond ◆ |

The badge is a Paper (on photos) or Stone tag with Forest text. Inline (`DifficultyShape` plus
label) it is Forest bold `text-caption`. Never encode difficulty by colour.

### Weather

- `WeatherPanel` is a Paper card titled "Uslovi na vrhu" (Fraunces) with the height of the highest
  point.
  - The current temperature is large Fraunces Forest with readings for wind, precipitation and
    visibility in a hairline list.
  - Three days sit side by side: day, `sky` icon, condition, min / max, wind.
  - Wind at or above 60 km/h (the backend `STORM_WIND_KMH` default) gets a warning tag with an icon
    and an `sr-only` "jak vetar".
  - Severe weather: one `WeatherWarning` per kind, which names every day it is expected on.
- **States:**
  - `live` shows the update time and the 30-minute refresh note.
  - `stale` shows a warning band "Podaci možda nisu aktuelni…" with the saved time.
  - `unavailable` shows a neutral `CloudOff` message.
- Weather failures never break the rest of the page. The client never calls a weather API.

### Altitude ruler

`AltitudeRuler` marks `highest_point_m` with a diamond and the `total_ascent_m` span as a band, on
500 m ticks. It has `paper` and `forest` tones.

## 11. States

Every data view implements all four states.

| State | Treatment |
|---|---|
| Loading | Skeletons shaped like the real content (`animate-pulse`, Paper or Stone blocks), plus `aria-busy` on the region and a live status ("Tražimo staze…"). No full-page spinners. |
| Empty | A Fraunces headline that says what is missing, one sentence on what to do, and an action ("Poništi filtere", "Objavi prvu stazu"). No illustrations. |
| Error | A plain message mapped from the API `code` (never raw server text), plus a "Pokušaj ponovo" action. Form errors sit under their own fields, and focus moves to the first one. |
| Success | Inline confirmation with `CircleCheck` on `success-bg` in a `role="status"` region, worded with the same verb as the action ("Prelazak je sačuvan."). Toasts only for real-time events. |
| Not implemented (501) | A neutral panel "Funkcija još nije dostupna" explaining that the feature is coming, never an error. |

## 12. Rules for future pages

Every new page:
- starts from this file and the existing components;
- has one `h1`;
- puts its boldness in one place;
- uses Paper as the base ground.

| Page | Direction |
|---|---|
| **Prijava / Registracija** | Split layout: form on Paper on the left (max 440 px), a trail photograph on the right at ≥ 1024. Fraunces h1, a single primary button. Lockout (423) shows a countdown in a warning band; remaining attempts are shown under the password field. |
| **Detalj staze** (built) | Forest band with breadcrumb, title, difficulty, author, the two actions and `medium` stats. A 420 px side column (photo 3:2, `WeatherPanel` `page`, marks) runs over the lower edge of the band onto Paper: the one bold move of the page. On Paper: route as a numbered sequence with the altitude ruler, then preparation. Crossings on Stone with the record set large beside the list, then comments with the average rating at the side. On phones: header, photo over the band edge, weather, marks, route. No map and no elevation profile (the API has no track). |
| **Kreiranje / izmena staze** (built) | One page, seven numbered sections, hairlines between them, column up to 720 px. From 1024 a sticky list of the sections on the left says what each still needs ("još 3", "proverite unos", "popunjeno", "opciono"); it turns `danger` only after an attempt to publish. The section being read has a Stone ground and a 3 px Forest bar (`aria-current="location"`); a finished one has a solid Forest checkmark, which below 1024 stands beside the section heading. Section spacing 32 + 48 px (28 + 40 on phones). The bold move is the altitude ruler that draws itself beside the summit fields. The last section is a preview of everything entered, formatted; "Nije uneto" and "Proverite unos" are buttons that lead to the field. Sticky action bar (static in windows up to 480 px tall): fields left, as a link to the next open one, "Odustani", "Objavi stazu" / "Sačuvaj izmene" (above the tab bar on phones). The header's own "Objavi stazu" is left out on this page. |
| **Moje staze** (built) | Register rows on Paper: photo 4:3, range and type, name, difficulty, length, rating; "Izmeni" and "Obriši" at the end (under the figures on phones). Search and order only, newest first. The empty state invites to the first trail. |
| **Profil autora** (built) | Forest band with contours: avatar, name, country, two plain figures, and the highest summit reached in Lime Fraunces 136 (84 on phones) as the bold move. Trails below as register rows, 12 a page. |
| **Moj profil** (built) | Who is signed in on the left (sticky from 1024): avatar 112, name, role, highest summit (authors), journal totals, links. The form on the right, up to 600 px. Says which data others can see. |
| **Dnevnik prelazaka** (built) | A field notebook: crossings under their month, the day in Fraunces 80 as the bold move, trail, duration, distance, weather and the photograph (own, otherwise the trail's). Totals of the whole journal in one sentence. "Izmeni" and "Obriši" under each entry. |
| **Omiljene / praćene** (built) | Favourites: lead and side card composition when there are 3 or more; register rows otherwise. Followed: register rows beside "Šta donosi praćenje". The empty state links to the register. |
| **Postani autor** (built) | What the role brings as a hairline list; the state of the request on a Stone panel at the side, right after the introduction on phones. |
| **Obaveštenja** | A list on Paper under its days (Danas, Juče, date), with the filter Sva / Nepročitana; storms stand on `warning-bg`: unread items have a Lime-on-Forest dot and bold text, plus a "Označi sve kao pročitano" tertiary button. New real-time items arrive at the top with a live region and no animation beyond a fill fade. |
| **Administracija** | Same header plus a side menu. Tables use hairline rows, a Stone header, `tnum` and row actions at the end. Totals are plain figures from the API (never invented). The role request list updates live. "Odbij" opens a dialog with a required reason field. The PDF report shows a spinner without a percentage and then a download button. On phones the role and date move under the name. Only authors and administrators get a role tag (icon and word); "Planinar" is plain text. A list filtered by state does not repeat the state in its rows. |

## 13. Motion

Motion is used only in answer to an action:
- button hover and press;
- card title underline and photo zoom (1.03, 500 ms);
- opening menus, sheets and dialogs.

There is one entrance on the home hero (`hero-enter`, 700 ms), with no other load animation.
`prefers-reduced-motion` disables all of it (global rule in `index.css`). No scroll reveals,
parallax, carousels or auto-advancing content.

## 14. Responsive

- **Breakpoints:** 390 (base) · `md` 768 · `lg` 1024 · `xl` 1440. Do not use `sm:`.
- **Mobile first.** One column on phones, full-width primary buttons in forms, and the bottom tab
  bar (keep 56 px of space at the bottom of `main`).
- Splits stack with the text first and the photo after.
- **Register filters:** a horizontal bar at ≥ 1024, a bottom sheet (`Filteri`) below. On `/staze` the
  name field stays on the page at every width, length / ascent / duration open from the bar, and each
  active filter is a Forest pill with an X (click removes it), followed by "Poništi filtere".
- **Touch targets** are at least 44 × 44 px. Nothing scrolls sideways at 320 px.
- Check every page at 1440 × 900, 1280 × 800, 390 × 844 and 320.

## 15. Accessibility

WCAG 2.2 AA:
- Contrast per section 3.
- **Focus:** visible on every control. 2 px Forest with a 2 px offset on light grounds; Lime on
  Forest. Cards show a ring through `has-focus-visible`.
- **Structure:**
  - a skip link "Preskoči na sadržaj";
  - landmarks (`header`, `nav` with `aria-label`, `main`, `footer`);
  - one `h1`, and heading levels never skip.
- **Forms:**
  - every field has a visible label;
  - errors are announced and linked to their fields;
  - focus goes to the first error;
  - radios and checkboxes stay native.
- **Keyboard:**
  - menus and dialogs open and close by keyboard; Esc closes and returns focus;
  - dialogs trap focus (still to be added to the mobile menu).
- **Live regions** for result counts, saved states and real-time notifications.
- `lang="sr-Latn"`. Proper names that must not be translated use `translate="no"`.
