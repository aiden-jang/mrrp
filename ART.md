# Mrrp art direction

Mrrp gives two people a quiet room and a living pixel cat. Pale sage curtains, timber,
quilted fabric and window light carry the scene. The surrounding interface shifts from
sage by day to forest green at night. [DESIGN.md](DESIGN.md) records the interface system.

Image studies guide composition and character; the interactive scene is authored Canvas work.
Use the [lighting studies](docs/art/README.md) for atmosphere and the pose sheet below for the cat.

## The scene owns its pixels

The room is an authored canvas, not a background illustration with controls laid over it.
Visible objects must own their interaction geometry. Generated poses can drift between frames;
hand-authored sprites keep animation, custom colors and hit areas consistent.

## What is in the room

`sprites.ts` owns the logical pose envelopes, movement anchors and facial landmarks.
`catArt.ts` maps a finer head, cream muzzle, round eyes, body and tail onto those envelopes,
and supplies replaceable coat and eye colors. `roomArt.ts` selects this artwork and authors
the props; `roomShell.ts` paints architecture, materials and light. `Cat.tsx` owns behavior
and layering, with expression and collar placement in `overlays.ts`. No image model or
external asset request runs in the room.

Movement uses a 100 by 80 world. Most art uses half-cell details, and
`roomPainter.ts` aligns them to whole device pixels. The viewport can widen to show more of
the room without stretching it. A very short landscape window uses the coarse grid so the
entrance controls remain visible. Postcards preserve the captured scene's proportions.

During a walk, `catMovement.ts` advances the stride with distance and turns the head back
toward the viewer as the cat slows. `catStride.ts` plants the paws in room coordinates before
snapping to the half-cell grid. It shares the seated head artwork and returns the painted
silhouette and nose position for touch and light.
Reduced motion skips the stride. `roomPhoto.ts` crops the clean canvas around the cat
and indexes its colors so a portrait retains the original pose, coat and room light.

The enlarged window, left-hand cabinet and plant share their placement and activation bounds
through `roomGeometry.ts`. Window projection, mug positions and the shelf trip must agree
with the visible furniture. The cat's round eyes have small tracking pupils and cream catchlights.
Blinks use curved lids; winks close one eye. Eyes, collar and expressions follow her pose.
Closed eyes keep her face color; custom colors survive every pose.

The room lights the cat with a window rim and a shadow that follows the light. Day and
night use distinct interface palettes. Her coat affects her voice, and her purr responds to
mood and contact. A collar appears once both people have called her by name. Keep the
small discoveries, including the worn patch on the rug and her missed swipe at the moth.

## What must survive

- The default ginger cat, cream muzzle and belly, brown outline, and round expressive eyes
- User-selected fur, belly, and eye colors
- A small private room rather than a large virtual-pet world
- Light that follows her local time
- Moods that change what the cat does without punishing her
- Quiet discoveries embedded in furniture
- Crisp, aligned pixels with no blurry resampling
- Fast local rendering with no image-model request at runtime
- The existing screen-reader descriptions, reduced-motion behavior, and keyboard access

## Visual rules

- Use a limited warm palette: cream, ginger, chocolate, faded sage, dusty rose, warm charcoal, and
  honey light.
- Prefer deliberate pixel clusters and readable silhouettes over smooth gradients or noisy detail.
- Let one strong light source organize each scene. At golden hour, the window beam should lead the
  eye toward the cat.
- Give materials one or two memorable cues: board seams and highlights for wood, edge pixels for
  ceramic, clustered leaves for plants, and sparse rain streaks for glass.
- Keep the cat as the highest-contrast object in the room.
- Leave quiet space. Props should imply a life rather than fill every empty patch.
- The room may become warmer and closer for a low mood, never darker or distressed.

Avoid smooth AI edges, mixed pixel sizes, fake film filters, generic anime features, excessive
dithering, unreadable miniature clutter, text baked into images, and generated poses whose anatomy
changes from frame to frame.

## What image generation is for

Use the image model for room compositions and lighting studies, cat turnaround and expression
references, furniture and seasonal prop concepts, and larger non-interactive illustration.

Do not use it for runtime-generated rooms, final frames without pixel cleanup, interface copy, poses
that do not share a locked model sheet, or anything that prevents palette replacement for custom cats.

Every generated reference kept in the repository should record its final prompt and intended role in
`docs/art/README.md`. Runtime assets are locally bundled and require no network request.

## Layer order

The room renders in this order, and the Canvas renderer remains the source of interaction geometry:

1. Wall, floor, skirting, and fixed architecture
2. Window view and time-of-day lighting
3. Rug and furniture behind the cat
4. Interactive props
5. Cat shadow, tail, and cat
6. Foreground objects, weather, and secret effects

## Pocket room interface

The ginger cat beside the mrrp wordmark shares its face with the seated cat in the room.
An armchair, sealed letter and ball of yarn illustrate the steps from making a room to settling
in. The same letter marks the invitation, the waiting room and messages between the two seats.

Keep the live canvas central. The welcome and invitation pair it with the introduction and
action. Inside the room, a sun or moon sits beside the time under the scene. Use the scene's
light for the page, clock and controls. The original interaction world stays centered within
the wider viewport, aligned to whole device pixels.

Give the four actions directly below the caption small, full-color pixel illustrations and
readable labels. Reserve simple line icons for utilities. Keep the dock together when it
wraps to two rows on phones. Personal messages look like warm paper with a strip of sage tape
and a folded corner. The sender and message carry the meaning even without the artwork.

[DESIGN.md](DESIGN.md) describes the layouts, type, palette and controls.

## The bar

- The cat remains recognizable and customizable in every pose.
- A first-time visitor understands the room and notices one charming detail within seconds.
- Golden hour, night, and rain feel like authored places rather than palette swaps.
- The room looks richer without becoming busy or hiding interactive objects.
- No runtime image generation, paid service, or external asset request is required.
- The app remains keyboard accessible, screen-reader understandable, reduced-motion safe, and usable
  on a small phone.

Ceramic glaze, an open mug handle, cushion stitching, cabinet books and clustered leaves use
the same palette roles as the room. Stronger golden-hour light, moonlight and lamp light sit
under the floor seams and fabric details so those materials remain readable.

## Character and expression

The [authored pose sheet](docs/art/cute-character-study.svg) records one face across the pose envelopes.
Rounded cheeks, round irises, two small catchlights, a pink nose, low weight and tucked paws carry the character.
Custom coats and eyes still use palette roles rather than baked colors. The icon generator uses the
same head as the room; installed icons, the tab icon and the sharing mark belong to the same cat.

`catComfort.ts` gives brushing a small lean and chin lift, a pleased expression, then composure.
Company softens the expression without adding a need to maintain it. On box entry one ear
appears, then its partner, then the eyes hold above the folded cardboard rim.
A turn of the ear anticipates a name call. A nuzzle brings the chin up and curls the tail
after the cheek starts to lean. Use the selected coat for each detail. Reduced motion keeps content expressions and still purr marks.
Sage curtains, a quilted cushion and the mug's small maker's mark carry the room's softer materials.
Folded note edges and tactile dock controls echo the room without changing touch targets.
Postcards retain the captured scene, local day/night treatment, actual name and date.

## Small moments

Read the motion from the face first. One ear turns twice before it settles. For a yawn the lids
close before the mouth opens, then stay closed while the chin comes back down. A gift draws
the eyes before a hop. A return earns a lean and a small heart. Leave room between gestures.
An active touch, name call or game always takes precedence. Skip these extra movements with
reduced motion.

Give objects weight. A soft shadow touches the paws and fades on a jump. Feet crossing a
sunlit rug stir a few flecks of dust. The blanket and pillow keep their stitching after dark.
The shelf lamp sits next to the mug in daylight and lights the wood at dusk. Keep rain, distant
birds and passing clouds behind the drawing on the glass.

The room can show time together through small changes. Pin miniature landscapes as the room
ages and embroider the bear once both people have called the cat. Use existing room signals
for these details. Keep private photos, notes and drawings in their own places.
