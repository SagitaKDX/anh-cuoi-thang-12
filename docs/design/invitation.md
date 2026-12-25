# Thiệp cưới: hướng C, "Nắng cuối ngày"

This file is the design record of the page in `public/`. It replaces the lacquer-door design.

## Concept

The couple's golden-hour photographs carry the design. Everything else is paper or light. The page has one accent, vermilion ink (đỏ son).

- Light is the signature: a soft sun, a frond shadow, a beam across the lens, fine grain, a slow push-in.
- There are no boxes inside boxes, no thick borders, no slabs of red and no drawn copies of hard objects.
- It must read as a Vietnamese wedding: Song Hỷ, "Lễ Thành Hôn", the formal family wording, the lunar date, trầu cau.
- The Song Hỷ is always whole and upright. Do not split, mirror, rotate or crop it.

## Palette (`css/tokens.css`)

| Role | Token | Value |
|---|---|---|
| Page, sheet | `--ivory`, `--sheet` | #f8f0e1, #fdf7ea |
| Text, soft text | `--ink`, `--ink-soft` | #3b2a1f, #69533f |
| Accent: seal, key words, button, focus | `--son` | #a62e1b |
| Dusk, night | `--dusk`, `--night` | #5f3a25, #2c1a10 |
| Text on dusk and night | `--cream` | #fff4e0 |
| Hairlines only, never text | `--gold`, `--gold-low`, `--gold-bright` | #b98a3f, #8f6a2e, #f1d696 |

The block "Light" holds the gradient stops. The number in a name is the opacity in percent.

## Type

- Cormorant Garamond: italic for names and headings, letterspaced capitals for labels.
- Be Vietnam Pro: body text, facts, form. Body text is 16 px or more on phones. Notes are 16 px.
- All numerals are lining. Use Be Vietnam Pro where "00" can read as "oo".
- `fonts/fonts.css` keeps the Vietnamese letters out of the latin-ext ranges, so a Vietnamese guest does not load those files.

## Cover and film (`css/opening-album.css`, `js/thiep-moi.js`)

The cover is the wide river photograph at dusk, with the names in its sky and one round of ink to press. The film is one shot: 4.1 s on phones, 3.5 s on wide screens.

1. The camera walks towards the couple and dusk turns to day.
2. A beam of low sun crosses the lens. Behind it stands the close embrace, still soft.
3. Focus arrives on the faces. Ivory mist rises.
4. The names, the date and the button follow one another. On wide screens the seal is pressed last. Phones show no seal in the hero, because the header has one.

`--film` is the length of the film. The animation `cover-clock` ends it, so do not remove it.

## Sections

| Section | Focal idea | Material |
|---|---|---|
| Hero | the embrace, the stepped names on its melt | photograph |
| `#families` | the invitation sheet with the large Song Hỷ and the painted trầu cau | paper, frond shadow |
| Date | the month in window light, one brushed ring around the 3 | light |
| `#celebration` | the place name in a low sun, then the evening on one gold line | light |
| Story | the large title over the bouquet of the day the families met, then four chapters on the page | photograph |
| `#album` | three photographs, each at its own size | photographs |
| `#rsvp` | one sheet, with a small print of the flowers under its edge | paper, frond shadow |
| `#wishes` | ruled leaves, one wish on each | paper, frond shadow |
| Footer | the ridge sinks into the night, the seal, the thanks | photograph, dusk |

The river photograph appears on the cover, in the album and, as a ridge only, in the footer. Do not add it to another section.

The red bar is only for "Xác nhận tham dự" and the submit button. Other buttons use `.btn-line`.

## Breakpoints

- Phone first. 600 px: the names stand on one line of the sheet and the trầu cau stands above them; larger sky in the footer. 700 px: sheet padding. 900 px: page layout.
- 1200 px: the couplet stands beside the sheet.
- The cover and the hero use `(min-width: 600px) and (min-aspect-ratio: 1/1)` for the wide layout. The image preload and the `sizes` attributes use the same query. Change them together.

## Behaviour rules

- The page starts open, without cover and without music, in three cases: a URL hash, sessionStorage `thiep-da-mo`, or no JavaScript.
- No request goes to another host before the guest taps. Music starts only after an opening tap or a press of the music button. Skip, Escape and replay start none.
- The header has no ground over the footer (`is-dusk`). It turns to cream on night when the words of the footer pass under it (`is-night`).
- The countdown leaves at the start of the ceremony. One line takes its place.
- The music line shows after the film. It leaves after some seconds or when the guest scrolls.
- "Gửi câu trả lời qua tin nhắn" opens the share sheet of the phone. Without a share sheet it copies the text. The page itself sends nothing.
- `index.html` links `tokens.css` and `base.css` before `thiep-moi.css`. There is no `@import`.
- iOS 15 has no `dialog` before 15.4 and no `overflow: clip` before 16. Keep `dialog:not([open]) { display: none; }` and the `overflow: hidden` line before each `overflow: clip`.
- A reply and a wish stay on the device of the guest. The page says so in every place where it matters.
- The start states of the reveals exist only under `html.js.moments`. With reduced motion there are plain fades and no ambient motion.
- Motion uses transform and opacity only. Arrivals take 0.9 to 1.8 s. Nothing bounces, snaps or flashes.
- While the cover waits, the parts below the hero are hidden and their background pictures do not load.
- The Content-Security-Policy holds the sha256 hash of the inline head script. If the script changes, calculate the hash again. `style="..."` attributes are blocked.
- A section with a photograph uses `overflow: clip`, not `hidden`. `hidden` stops the slow photo pan.
- Print gives the whole card on 8 A4 pages, without the reply form, the header and the music.
- The repository is public. Add no phone number, street address, bank detail or parents' names.

## Pictures

`public/art/` holds the graded copies and the rendered light and paper. The originals stay in `public/photos/` and `public/couple-photo.jpg`. `og-cover.jpg` (1200×630) shows no people.
