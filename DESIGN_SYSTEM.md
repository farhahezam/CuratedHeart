# curatedheart · Thoughtfully matched, sweetly connected.

## Visual direction

Use the supplied 320 × 76 SVG unchanged. Its italic Georgia lettering, candy heart, purple sparkle and curved dashed underline suggest a signed note. Repeat the dashed flourish under the active round and use the sparkle sparingly for new suggestions. Give the logo clear space and an accessible name.

Only the logo was available for visual inspection. The written references suggest a Carrd-style window frame for login, stationery for Love Letters and paired Polaroid frames for review. Keep paper dots in the margins and scallops on empty states. Use plain surfaces behind answers, tables and forms. Decorative elements stay outside the tab order and hidden from assistive technology.

## Palette

| Token | Value | Use |
| --- | --- | --- |
| Candy Pink | #FFADDF | Primary fills with plum labels |
| Dreamy Purple | #BF75FA | Sparkles and decorative emphasis |
| Pure White | #FFFFFF | Reading surfaces |
| Blush Pink | #FFF0F8 | Page background |
| Soft Lavender | #F4E8FF | Secondary panels |
| Deep Plum | #50334F | Body text and headings |
| Muted Mauve | #8C6B86 | Decorative details or verified large text |
| Dark Pink | #A83E83 | Links on white |
| Dark Purple | #7942AD | Focus rings and actions on white |
| Soft Border | #EAC9E4 | Decorative separators |

Verify 4.5∶1 contrast for regular text and 3∶1 for large text and essential control boundaries. Use a strong outline for inputs. Pair every status with an icon and plain text.

## Type and components

- Fraunces 32–40 px for page titles and 22–26 px for section titles. Nunito 16 px with 1.5 line height for controls and body, 14 px minimum for compact labels. Caveat 22–26 px for optional notes. Use serif, sans-serif and cursive fallbacks respectively.
- Space in 4, 8, 12, 16, 24, 32 and 48 px steps. Use 16–24 px card padding, 18 px window corners, 12 px controls and subtle plum shadows. Reserve pill shapes for short status labels.
- Customise accessible shadcn controls with Lucide icons. Keep visible labels on primary actions. Use 44 px minimum touch targets and a 3 px offset focus outline. Restore focus after closing drawers and dialogs. Keep errors beside inputs.
- Keep hover and drawer transitions within 150–220 ms. An envelope may open once on preview. Show the message immediately. Disable decorative motion and transitions under reduced motion.

## Home layout

Proposed desktop wireframe, in reading order

| Persistent sidebar | Main workspace · 8 columns | Right rail · 4 columns |
| --- | --- | --- |
| Wordmark | Home and selected round | Round selector |
| Home · Love Rounds | Respondents, eligible, unmatched | Import respondents |
| Lovely Souls · Match Studio | Potential and approved matches | Generate matches |
| Love Letters · Memory Lane | Latest suggestions and review links | Pending consent, introductions due, sent |
| Settings and sign out | Recent activity | Message progress with text counts |

Use a 240 px sidebar and 24 px gutters at 1280 px and above. Centre the workspace with a 1440 px content cap. The round selector scopes every count and action. Show counts in people or pairs explicitly. Keep contact details out of Home. Show a visible sample-data banner throughout the Phase 1 preview.

- **1024–1279 px** — collapse navigation, use two columns and keep comparison cards side by side when space permits.
- **768–1023 px** — use a drawer, two summary columns and full-width activity. Keep table scrolling local with visible row labels.
- **Below 768 px** — stack round selection, next action, summaries, queue, suggestions and activity. Switch tables to labelled records and comparisons to stacked sections. Keep Copy and Open X reachable in the message sheet.
- **States** — offer Create round when none exists and Import respondents for an empty round. Explain why generation is unavailable. Use skeletons while loading and a clearly labelled retry on failure. Preview-only controls must disclose their limits.

Check 1920, 1440, 1280, 1024, 768, 430, 390 and 360 px with long names, keyboard navigation, zoom and reduced motion. Verify no page overflow, clipped actions or status conveyed by colour alone.
