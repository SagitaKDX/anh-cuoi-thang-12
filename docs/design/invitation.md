# Wedding invitation design

## Scope

`public/index.html` is the invitation and the whole site. `public/thiep-moi.html` only redirects old links to the home page. The page is static HTML, CSS and JavaScript modules. The build copies `public/` to `dist/` without a bundler.

This document describes the design "Song Hỷ mở cửa" of 25 December 2026. It replaces the ivory paper and envelope design of 21 December 2026.

## The idea

A pair of red lacquer doors, held shut by one gilded Song Hỷ, opens onto the couple's sunset photograph. Behind the doors, everything is a pair that meets on the centre axis.

The material is sơn son thếp vàng: red lacquer, gold leaf and dó paper. The page alternates lacquer bands and paper sheets.

| Part | Piece | Ground |
| --- | --- | --- |
| Cover (`#envelope`) | the closed doors, the medallion, the couplet, the board "Lễ Thành Hôn" | red lacquer |
| Hero | the doorway photograph; a red name board on phones, two red leaves on desktop | paper |
| Families (`#families`) | the printed invitation sheet between two couplet boards | paper on red lacquer |
| Date | the tear-off calendar leaf with the lunar date, the countdown, two calendar actions | deep lacquer |
| Celebration (`#celebration`) | the schedule: a gold line on phones, a four-leaf door set on desktop | red lacquer |
| Story | four chapters tied by a twin red thread that ends in a seal | paper |
| Album (`#album`) | three framed prints | dark amber lacquer with gold flecks |
| Reply (`#rsvp`) | the form | paper |
| Guest book (`#wishes`) | a thread-bound book with ruled lines | aged paper |
| Footer | the doors, closed again, with the whole medallion | deep lacquer |

Rules that keep the idea:

- The Song Hỷ is always whole. Do not split, mirror, rotate or crop it.
- The gold metal gradient belongs to the medallion only. Other gold is a flat colour.
- Text on paper never animates.
- A band that carries small text has no gloss.
- There is one primary button style, `.btn-lacquer`. `.btn-gold` is the outline style, for use on lacquer.
- All photographs are the couple's own images.

## Information preserved

- Bride: Đỗ Thị Thanh Thư (nhà gái, Bắc Ninh). Groom: Lã Tiến Anh (nhà trai, TP. Hòa Bình).
- Wedding: Sunday, 3 January 2027, 17:00 (UTC+07:00), in TP. Hòa Bình. The lunar date is 26/11 of the year Bính Ngọ, day Nhâm Ngọ, month Canh Tý.
- Schedule: 17:00 đón khách, 17:30 nghi lễ thành hôn, 18:15 chung vui, 19:30 lời cảm ơn.
- The page says that the venue address and the gift details are still to come. The map link opens Hòa Bình, not an invented venue.
- The page says that the love story is an illustration.
- The two invented sample wishes are gone. The guest book shows only the wish that the guest saves on the device.

## Tokens

`css/tokens.css` is the only file with literal colours, except the few inside SVG data URIs, which cannot read a variable. The contrast table is at the top of the file.

| Token | Value | Use |
| --- | --- | --- |
| `--son` | #B4211A | red lacquer; headings and links on paper |
| `--son-tham` | #8C1612 | deep lacquer: header, date band, footer |
| `--vang-nhat` | #F8E7B4 | small text on red |
| `--vang-sang` | #F3D683 | names, figures and headings on red |
| `--vang-quy` | #D9A93F | gold leaf: lines only, or text from 24 px |
| `--phan-hong` | #F4D6B8 | secondary text on red |
| `--giay-do`, `--giay-diep`, `--giay-cu` | #F4E9D0, #FBF5E4, #E7D5AE | dó paper, light paper, aged paper |
| `--muc`, `--muc-nhat` | #2B1711, #6A4A3B | ink and soft ink |
| `--canh-gian` | #49160D | the album wall |

A ground class (`.lacquer`, `.lacquer-deep`, `.amber`, `.paper`, `.paper-light`, `.paper-aged`) sets the role tokens `--g-text`, `--g-strong`, `--g-soft`, `--g-line`, `--g-link` and `--g-focus`. Components read the role tokens. A component thus has the right colours on each ground.

Type: Cormorant Garamond for names, inscriptions, figures and headings; Be Vietnam Pro for reading text and controls. Body text is 17 px. The smallest text in use is 15 px. Capitals with letter-spacing are for carved inscriptions only, from 17 px.

## Primitives

The table at the top of `css/thiep-moi.css` lists each class and where it can go: `.band`, `.moulding`, `.cast`, `.frame`, `.carved`, `.written`, `.role`, `.fact`, `.note`, `.btn`, `.link`, `.hairline`, `.rule-flower`, `.coin`, `.seal`. The motifs (Song Hỷ, medallion, betel leaf, areca, lemon flower, seal) are one inline SVG sprite in `index.html`.

## Layout breakpoints

| Width | Change |
| --- | --- |
| under 600 px | the two full names on the sheet stack on the centre axis, with the coin between them (32 px each); from 600 px they stand side by side |
| 600 px | the gutter grows to 32 px; the album, the form and the celebration use two columns |
| 900 px | the desktop hero with two leaves; the schedule as one four-leaf door set; the date band in columns; the celebration, the story, the album and the reply stand on the centre axis; the replay button shows its label |
| 1100 px | the album takes its widest composition: three prints in one staggered group |
| 1200 px | the calendar leaf moves to the centre axis, with the heading on its left and the countdown on its right |
| 1408 px | the music button leaves the header and becomes a coin at the bottom right |

A phone on its side (height under 480 px) has its own cover and hero: the picture on the left, the words and actions on the right, all in one view. The page works from 320 px.

## Motion

Each verb belongs to one material. An element opts in with `data-verb`. `js/scroll-moments.js` adds `.is-shown` once, then `.is-done` when the animation has ended. The keyframes and base states are in `css/scroll-moments.css`.

| `data-verb` | Material | Movement |
| --- | --- | --- |
| `hinge` | lacquer pieces | swings in about one edge (`data-hinge="left"`, `"right"` or `"top"`) |
| `polish` | photographs | an amber veil clears and one gloss band crosses |
| `gild` | gold inscriptions on lacquer | appears in three steps |
| `stamp` | seals and the Song Hỷ print | presses down once |
| `leaf` | the calendar | yesterday's leaf tears away |

- `data-progress` gives an element `--progress` from 0 to 1 as it passes the reading line at 80% of the viewport height. `data-progress="keep"` holds the highest value. The red thread of the story uses it.
- Dispatch `thiep:scan` on `document` after you add an element with a verb.
- The opening: a tap presses the medallion, the medallion rises to the lintel, the doors swing, the light clears into the photograph, and the view passes through the door. The guest can skip it with "Xem thiệp ngay" and replay it from the header.
- Only the rim of the music button repeats without end, and only while music plays. On the closed cover, a light crosses the medallion three times and stops.
- The hidden start states exist only under `html.moments`, which `js/scroll-moments.js` sets when it runs, and only on a screen. With `prefers-reduced-motion: reduce`, with scripting off, with a script that did not load, or on paper, every piece is in its final state.

The page has no reading rail. The red thread, the couplet boards and the music coin already use the margins.

## Files

| File | Content |
| --- | --- |
| `css/tokens.css`, `css/base.css` | tokens; page defaults, focus ring |
| `css/thiep-moi.css` | the Hallmark record, the primitives, the header and the hero |
| `css/opening-album.css`, `js/thiep-moi.js` | the cover, the opening and its state machine |
| `css/portrait-depth.css`, `js/portrait-depth.js` | the hero photograph |
| `css/scroll-moments.css`, `js/scroll-moments.js` | the motion verbs and `data-progress` |
| `css/wedding-ornaments.css` | the motifs |
| `css/phan-le.css`, `js/ngay-cuoi.js` | the sheet, the date band, the countdown, the celebration |
| `css/phan-chuyen.css` | the story |
| `css/photo-album.css`, `js/photo-album.js` | the album |
| `css/phan-hoi-am.css`, `js/hoi-am.js`, `js/mung-cuoi.js`, `js/nhac-nen.js` | the form, the guest book, the footer, the gift dialog, the music |
| `le-thanh-hon.ics` | the calendar file |
| `og-cover.jpg` | the link preview, 1200 x 630: the closed cover, without people |
| `icons/song-hy.svg` | the site icon |

If the cover, the names or the date change, make a new `og-cover.jpg`.

## Behaviour

- **Reply.** The form saves the answer and the wish in the local storage of the browser. Nothing goes to the couple. The line under the lead, the notice, the button, the message and the guest book say so.
- **Music.** "I Do" (911 ft Đức Phúc) plays through the official YouTube player. Nothing loads from YouTube before the guest opens the doors or presses a music control. A skip never starts the music. The player comes from `www.youtube-nocookie.com`. The music pauses while the tab is hidden. If the guest turns it off, it stays off on that device (local storage `thiep-tat-nhac`).
- **Countdown.** It counts to `2027-01-03T17:00:00+07:00`. From 17:00 to 19:30 it says that the wedding is taking place. After 19:30 it shows a line of thanks. If its script does not load, the countdown stays hidden.
- **Security policy.** A `Content-Security-Policy` meta tag in `index.html` allows only the site's own files and the YouTube player. It holds the SHA-256 value of the inline script in `<head>`. Calculate the value again after each change to that script.
- **Paper.** A printed page or a saved PDF shows the whole card, without the cover and the music control.
- **Dialogs.** The cover and the gift envelope are native `<dialog>` elements. Escape closes them and the focus returns to the page.

## What the owner still has to supply

1. The venue name and address, and the exact map link.
2. The gift details.
3. A delivery service for the replies and the wishes. Until then the couple receives nothing.
4. The real love story.
5. A decision on the YouTube player: it plays while it is not visible, and it still contacts YouTube and Google servers (no advertising hosts since the change to `youtube-nocookie.com`). A song file that the owner may use removes these requests.
6. A check of the lunar text and of the wording by the two families.

## Checks

On 25 December 2026 the page was checked in headless Chrome at 320 to 1920 px, on a phone on its side, with reduced motion and without scripting. The Hallmark linter reports no Floor failure. The waivers and the changed or dropped words are on record at the top of `css/thiep-moi.css`.

Not checked: real phones, Safari, Firefox, the Zalo and Messenger browsers, and the calendar file in a calendar application.

## Sources

- [Awesome Design Skills](https://github.com/bergside/awesome-design-skills), [Impeccable](https://github.com/pbakaus/impeccable), [Hallmark](https://github.com/Nutlope/hallmark)
- [Typography provenance](../../public/fonts/README.md): Cormorant Garamond and Be Vietnam Pro, self-hosted, SIL Open Font License.
- [Icon provenance](../../public/icons/README.md): Phosphor thin icons, MIT license.
