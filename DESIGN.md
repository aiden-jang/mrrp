---
name: Mrrp
description: A quiet pocket room for two, with a living pixel cat.
colors:
  page-bg: "#f0f1e7"
  surface: "#fbfbf5"
  active: "#43593f"
  paper: "#fdf7e4"
  tape: "#9eac7d"
  air: "#e5e9de"
  air-warm: "#ebeee2"
  panel: "#f9f8ef"
  ink: "#2c4135"
  soft: "#596b5d"
  line: "#c6cfbf"
  error: "#984a34"
  honey: "#566c4c"
  on-honey: "#fffdf4"
  night-air: "#232e26"
  night-air-warm: "#29372b"
  night-panel: "#303e32"
  night-ink: "#ebf1e2"
  night-soft: "#b3c2ac"
  night-line: "#52654e"
  night-error: "#d39a88"
  night-honey: "#bdcba3"
  night-on-honey: "#263322"
typography:
  display:
    fontFamily: '"Bricolage Grotesque", "Nunito Sans", ui-sans-serif, -apple-system, system-ui, sans-serif'
    fontSize: "clamp(38px, 3.46vw, 50px)"
    fontWeight: 700
    lineHeight: 1.045
    letterSpacing: "-0.045em"
  headline:
    fontFamily: '"Bricolage Grotesque", "Nunito Sans", ui-sans-serif, -apple-system, system-ui, sans-serif'
    fontSize: "29px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.043em"
  title:
    fontFamily: '"Bricolage Grotesque", "Nunito Sans", ui-sans-serif, -apple-system, system-ui, sans-serif'
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.032em"
  body:
    fontFamily: '"Nunito Sans", ui-sans-serif, -apple-system, system-ui, sans-serif'
  label:
    fontFamily: '"Nunito Sans", ui-sans-serif, -apple-system, system-ui, sans-serif'
    fontSize: "14px"
    fontWeight: 750
rounded:
  control: "12px"
  panel: "16px"
  dock: "14px"
  choice: "11px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.active}"
    textColor: "{colors.on-honey}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
  button-quiet:
    textColor: "{colors.soft}"
    padding: "12px 8px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "12px 14px"
  mood-choice:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.choice}"
    padding: "8px 3px"
  note:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "4px 4px 21px 4px"
    padding: "22px 24px 24px"
---

# Mrrp design system

## A pocket room for two

The living pixel cat draws the eye first. Timber, pale sage curtains and quilted fabric make the
room feel lived in. Outside the scene, small pixel illustrations suggest what you can do.
A message from the other person gets the visual weight of a handwritten letter.

The voice is warm, nonchalant and dry. “A room for two. One of you is the cat.” states the
premise. Address the cat as “you” on her side. Keep errors, recovery, deletion and sharing
outcomes literal. Time away never causes neglect, decay or attendance pressure.
The companion sees the cat’s name. Match captions to the actual pose and use plain support
for quiet moods. Keep humor out of recovery, consent and destructive actions. Opening an
invitation never claims a seat. Distinguish leaving a seat from deleting the room for both people.

The default notes live in `packages/worker/src/notes.ts`. Preserve the order, existing
progress and final note. Companion-written notes take precedence. Never rewrite saved replies,
quotations or drawings when changing defaults. A message can acknowledge a confirmed save
without implying that the other person saw it. See [art direction](ART.md).

## Layout

### Welcome and invitation

On desktop, pair the introduction and action on the left with a live room preview on the
right. Limit the layout to 1224px. The caption and clock sit directly below the canvas.
On the landing page, “How it works” links to the illustrated steps below. Returning visitors
can go back to their room or make another. The invitation opens with “You’re the cat.”
Visitors take the seat when they choose “Go in”.

At 900px and below, use a single column up to 560px wide. Show the headline, scene, caption
and action in that order. Short screens bring the action above the scene. Short landscape
screens with enough width can fit the two alongside each other.

### Inside the room

The room spans up to 1188px. The ginger cat and wordmark share the header with the room
name, presence, sound and Room & account. The settings link opens the existing details
section. Keep recovery, access and lifecycle controls there.

On desktop, keep the scene in view as the right column scrolls. When the left column is
taller than the screen, let its bottom controls come into view before it sticks.
The caption sits immediately below the scene. Follow it with four role actions and the
Play together, Around the room and Keepsakes groups. Put letters and personal choices on
the right. The invitation leads the waiting room with note and appearance shortcuts.

Below 1024px, limit the room to 560px and move the name and presence below the header
utilities. Keep the scene first, followed by its caption and a two-by-two dock. Keep the incoming
letter and reply together. Follow personal choices with the same tool groups, then settings.
The waiting room puts sharing ahead of furniture and postcards. Preserve drafts and focus
when crossing the breakpoint.

In short landscape windows 640–1023px wide and up to 500px tall, use the extra width.
Keep the header in one row and pair the scene with the caption and dock beside it.
Give shared games the full width.

### Canvas fitting

Keep the 100 by 80 interaction world centered inside a viewport that can widen to 160 logical
units. Compact scenes can reach 480 CSS pixels tall when at least 600px wide in a window
at least 800px tall. Other compact scenes have a 320px cap. Standard scenes use the
480px cap from 700px wide. Use 14px page gutters on portrait phones. Aim for a steady
267px scene at 3× density with space for both the door and window. Reserve enough height
for the entrance action on short screens.

`roomGeometry.ts` and `roomPainter.ts` align half-cell art to whole device pixels. A short
landscape window can use the coarse grid. Keep furniture and its hit area together. Always
render the live scene and preserve its proportions.

## Color and light

The frontmatter gives representative day colors and deep-night anchors. `roomTheme.ts`
blends dawn with day or deep night with dusk, then tints surfaces with the scene. Switch
text and surfaces together. The clock's sun or moon follows the same light as the interface.

- `--page-bg` is the page. Use `--surface` for raised controls and `--paper` and `--tape`
  for letters. The room's `--air`, `--air-warm` and `--panel` anchor the lighter and darker mixes.
- `--active` fills the primary action and selected choices. It deepens `--honey` by day
  and uses pale sage at night. `--on-honey` supplies the contrasting text.
- `--ink` carries primary text. `--accent` and `--soft` give supporting text less emphasis.
  The theme adjusts secondary and clay-colored `--error` text for contrast.
- `--line2` separates sections, `--edge` outlines illustrated controls and `--control`
  gives fields a distinct edge. `legible.ts` derives that edge separately from dividers.

## Type and materials

Bricolage Grotesque carries the wordmark and headings. Nunito Sans carries messages, body
text and controls. Both families and their OFL licenses are bundled in `packages/web/public/fonts/`.
The welcome headline scales down to `clamp(28px, 9.1vw, 45px)` on phones. Use 16px text
for fields. Set letters at 21px on desktop and 18–19px on phones. Preserve line breaks
and wrap long words.

Default controls use a 12px radius, panels 16px and dock actions 14px. The canvas radius
changes from 20px on desktop to 15px on phones. Keep the pixels sharp inside the scene.
Group sections with spacing and quiet rules. Small shadows give the canvas, letters and
illustrated buttons depth. Use line icons for utilities.

## Controls and messages

- **Action dock.** Pair each full-color pixel illustration with a text label. Emphasize an available
  action, use a lighter surface for the others and outline pressed states. Let long labels wrap.
  Keep the four main actions together, with contextual controls underneath. Show a miniature
  of the window with an unsaved count or save error when the drawing tools are folded away.
- **Letters.** Use a sealed envelope, sender name and day or time when available. Put the
  message on warm paper with a taped top and folded corner. Keep the reply action with the note.
- **Companion.** Show her latest reply and mood. Keep note progress beside “Write her notes”.
  Skip the empty mood reminder. Give the box, yarn, treat and catnip distinct illustrations.
- **Cat.** Keep replies and history near the note. Present moods in three columns with the
  same surface for every mood. Use a small pixel cat portrait and label for each, a pressed state and outline for
  selection, and feedback just below. Follow with gifts and the blanket.
- **Editors.** Show one ruled letter at a time with adjacent-day buttons and a day picker.
  Keep each day's draft while navigating. Preview the cat, furniture and room time as they
  change. Allow one Undo per unsaved window stroke. Show saved strokes on the glass in both
  seats. Give frame and reply drawings a live preview and group Undo and Redo by stroke.
  Keep Save and Cancel close and preserve drafts on failure. On narrow screens, let people
  jump to the live room and return to the last choice they changed.
- **Furniture.** Match each illustration to the room. Pointing, focusing or tapping an object
  highlights its location. Keep the corners still when reduced motion is on.
- **Homecoming.** Show events in room time. Let either seat enlarge drawings and put away
  or reopen the recap during the visit.
- **Keepsakes.** Use the same pixel art for gifts in the picker and on the shelf. Keep each
  reply and drawing with the note it belongs to. Leave standalone messages separate.
- **Room & account.** Keep account access and room actions in separate sections. Close the
  recovery code and reset pending confirmations when the settings panel closes.
- **Postcards.** Prepare an inline preview before offering Save and native Share. Preserve
  scene proportions, room light, name and date when changing stamps. Leave window sketches
  and furniture highlights out of the image.
- **Access.** Keep touch targets at least 44px high, keyboard focus visible and disabled
  labels legible. Limit hover effects to devices that can hover. Reduced motion keeps feedback
  and controls available without the movement.

## Character and material refinement

Keep the cat’s round eyes, rosy cheeks and tucked paws legible at phone size. Brushing leans
into a stroke, then settles. Company softens the face. The lamp and garland light up at dusk,
and the window keeps its own colors at dawn, sunset and midnight. Leave the center of the rug
clear for the cat’s movements. Notes have a folded paper edge, the action dock has a soft
pressed surface, and postcards keep a small pixel border mark. Sage curtains and quilted fabric
carry the room's material palette. [ART.md](ART.md) records the authored models and their visual constraints.

The cat’s dock holds Ask for pets, React, Wait by the door and Knock the mug.
Offer box entry or exit below it when the box is present. Keep the invitation to play in
Play together and active games and their exits near the scene. When she asks for pets,
highlight Pet her on the companion side. Keep the interaction in its usual position. She can ask for pets,
cancel her request, or nuzzle during contact. Requests expire quietly without a countdown.
The companion answers through the existing pet action. Reduced motion keeps the raised paw
and content expression while holding the nuzzle still.

The React button offers Dramatic flop, Hide your face and Look innocent. Each is
a brief choice by the cat's person and leaves her mood and written replies alone. Reactions
wait during petting and hold their position in the room. She waits for one reaction to finish
before choosing another.
Reduced motion shows the settled pose, covered face or larger pupils without the transition.
