# Architecture

Current analytics: `analytics/` holds the fixed browser/Worker event contract, bounded
anonymous ingestion and credential-free transport. See [Analytics](docs/ANALYTICS.md) for
coverage, privacy and dashboard queries. Private app paths are not traffic dimensions.

## Runtime

The React client renders a room snapshot from a Cloudflare Worker. Each room has one Durable
Object, which owns its state, seat permissions, alarms and live connections. The web app and API
ship together. Account linking uses the separate shared accounts service; visiting a room does
not require an account.

`packages/shared/src/index.ts` is the dependency-free browser/server contract: room views,
request bodies, action labels, input limits, and discovery/blanket keys. The web and Worker
type modules re-export it; Worker-only untrusted bodies and stored records stay in the Worker.
Neither runtime imports the other to validate its contract.

## Client ownership

`App.tsx` composes the room. It does not own every editor and network operation.

| Area                                                        | Owner                                                       |
| ----------------------------------------------------------- | ----------------------------------------------------------- |
| Initial load, live updates, visibility and polling fallback | `useRoomSession.ts`                                         |
| Room actions, optimistic updates and interaction timers     | `useRoomActions.ts`                                         |
| Scene time and minute updates                               | `hours.ts`, `useMinute.ts`                                  |
| Header, presence and mood feedback                          | `RoomChrome.tsx`                                            |
| Wordmark, clock, utility icons and pixel illustrations      | `RoomMarks.tsx`, `iconMark.ts`, `Pixels.tsx`                |
| Shared scene action dock                                    | `RoomActionDock.tsx`                                        |
| Scene caption, room tools and memories                      | `RoomAnnotations.tsx`                                       |
| Received messages and secondary actions                     | `RoomLetter.tsx`, `RoomTool.tsx`                            |
| Sound toggle and room object controls                       | `RoomControls.tsx`                                          |
| Arrival and contextual feedback                             | `useRoomFeedback.ts`, `RoomArrival.tsx`                     |
| Appearance and clock draft                                  | `useCatSetup.ts`, `CatSetupPanel.tsx`                       |
| Daily notes draft                                           | `useRoomNotes.ts`, `RoomNotesPanel.tsx`                     |
| Saved conversations                                         | `useRoomHistory.tsx`                                        |
| Invitations and image sharing                               | `useRoomSharing.ts`                                         |
| Connection and action feedback                              | `RoomStatus.tsx`, `ConnectionNotice.tsx`                    |
| Cat-side controls                                           | `CatRoom.tsx`                                               |
| Companion-side controls                                     | `CompanionRoom.tsx`                                         |
| Recovery, settings and room lifecycle                       | `useSeatAccount.ts`, `RoomSettings.tsx`, `SeatRecovery.tsx` |
| Welcome and invitation layout                               | `Welcome.tsx`                                               |
| Invitation sharing and editing while waiting                | `RoomWaiting.tsx`                                           |
| Landing and unavailable-room states                         | `RoomLanding.tsx`, `RoomFallback.tsx`                       |
| Time-dependent UI palette and document effects              | `roomTheme.ts`, `RoomEffects.tsx`                           |

Hooks own side effects and writes. Role components render the authoritative snapshot and call
those operations. Draft state stays with its editor. A failed notes request must not become an
empty editable list, and a failed drawing save must keep the draft open.

`useRoomPetting.ts` owns pointer and button contact, interruption cleanup and ordered hold writes.
The canvas keeps local touch feedback in its draw loop.

`useRoomAffection.ts` owns cat-initiated affection, reactions and their local expiry. The server
validates each command and sends a remaining duration, so browser clock differences do not extend it.
One transient slot prevents gestures from stacking. Public snapshots keep reactions separate from
affection so older clients do not describe a reaction as a nuzzle.

`useHideSeek.ts` owns confirmed hide-and-seek commands and retry feedback. The Worker keeps the
chosen spot private until a correct search. Round IDs reject delayed commands, and seat-filtered
snapshots survive reloads without giving the seeker the answer. `roomTargets.ts` shares furniture
hit areas; `hideSeekArt.ts` draws the ears and found pose.

`RoomStage.tsx` places the name call, shared games and partner feedback beside the canvas.
The name button and keyboard shortcut use one response in `Cat.tsx`. `TogetherOverlay.tsx`
projects taps and paired lights through the canvas camera. `windowLight.ts` owns the incoming
light and the shared glow after a reply.

`useRoomPlay.ts` sends round commands and refreshes snapshots. `roomPlay.ts` validates the
seat, round and move in one transaction. A duet consists of two three-note phrases, one per
seat. Each bubble belongs to the first seat to pop it. Clients see relative ownership only.
A shared round expires after two idle minutes and cannot overlap hide-and-seek.
During a round the board owns pointer input and brushing pauses. The piano stays mounted
while an editor is open so its local phrase survives until the round changes or ends.

`useWindowDrawing.ts` keeps unsaved window strokes local and merges saved marks by stroke ID.
The shared editor saves completed strokes; the server appends them transactionally and accepts
identical retries without duplication. Revisions keep delayed acknowledgements from hiding newer
marks. Window drawings have their own storage and leave the framed artwork untouched.
Only a seated viewer's confirmed drawing reaches the room canvas. `windowArt.ts` maps each
quadrant to a pane and merges adjacent pixels of the same ink before the animation runs.

Mood writes run in order and keep only the latest queued choice. That choice stays visible
while earlier live snapshots arrive. Setup and drawing controls pause during saves; the private
date draft can keep changing, but its saved feedback belongs only to the submitted version.

`api.ts` owns browser requests and seat credentials. A room link alone is not a credential for
another person's seat. The client may preview a change immediately, but the server's response
settles permission and persisted state.

Before entering the app, `StorageUnavailable.tsx` checks that the browser can persist a seat.
It offers retry when storage is blocked. The app does not substitute an ephemeral credential
that would disappear on the next full-page navigation.

Room pages are keyed by room ID. Delayed reads can apply only while their owner is mounted
and no newer read, live snapshot, or action update has superseded them. Live sockets ignore
disposed callbacks and malformed messages, and reuse a connection that is still opening.
Room loading and sockets rely on the local seat key. Signing in never selects a seat.
`SeatAccountPanel.tsx` shows the current account and asks for confirmation before linking,
unlinking or restoring. `seatAccount.ts` keeps private destinations on the mrrp host.
The Worker resolves identity again before any of these actions. The Durable Object
checks the seat owner and prevents an existing link from being overwritten.

Sharing coalesces pending requests and ignores work that finishes after cleanup.
Failed link sharing keeps selectable text visible. Replies and gift messages preserve drafts
on failure, and pending sends cannot be submitted repeatedly. A clear confirmation belongs
to the open composer and its current draft. Seated snapshots include a history revision
computed from visible notes, the note count and reply timestamps. An expanded history
refreshes when this changes and ignores superseded reads.

Gifts stay until the companion explicitly keeps one. Each placement has an ID, so keeping an older
gift cannot collect its replacement. The Durable Object checks the seat and placement in a transaction;
the stored receipt drives both live confirmation and return-visit feedback. Attached words stay in history.

The shared album keeps each drawing and portrait under its original author's archive.
`album.ts` checks both active seats, pages through the archives and changes the wall frame
without duplicating pictures. The room snapshot carries the framed item and album revision.
`albumStorage.ts` moves archive ownership when a seat key rotates and erases the archive
when that seat expires. A departed seat's pictures stay hidden during the undo period.

`roomKeeps.ts` resolves a shelf selection against kept gifts and a music box recording
against the completed piano round. The client sends the selection or round ID. The Worker
reads the saved words or notes and records them alongside the pair's flower count.

## Canvas

`Cat.tsx` is a single canvas engine with a stable draw loop. Refs deliver current props without
resubscribing the animation. Drawing and hit geometry share the same room coordinates; moving
furniture must move its hit area too. Keep this engine together. Extract pure calculations when
they have an independent responsibility, not pieces of the loop merely to shorten the file.

Art is hand-authored code and whole-pixel sprites. The approved image references guide warmth
and composition, not runtime assets. Reduced motion, touch targets and the accessible canvas
controls are part of the renderer's contract.
The loop observes live motion preferences. Offscreen it paints only for a resize,
a preference change, a new drawing revision or a capture.
Toy movement and catches use the same stride engine as ordinary walking. `catToys.ts`
sets the chase targets and paints the toys. `moodArt.ts` anchors bedding at the resting
spot and draws covers only after the cat settles.

`sprites.ts` retains logical pose bounds and facial landmarks. `catArt.ts` supplies the finer
cat artwork, round eyes and replaceable palette; `roomArt.ts` selects it alongside the prop art.
The eye painter shares pose landmarks across open eyes, tracking pupils, curved lids and the icon.
`catIdle.ts` uses the frame clock to sequence greetings, gift reactions and idle movements.
It compares the current and previous room signals locally. `catIdleArt.ts` paints each gesture
on the same landmarks as the live coat. Touch, games and explicit reactions take priority.

`roomShell.ts` owns the extended surfaces and projected sunlight. `keepsakes.ts` paints personal
details from the age of the room and shared milestones. `roomLighting.ts` and `windowTrim.ts`
paint the skyline, weather, curtains and lamp. `roomLife.ts` adds seasonal details, contact
shadows and dust. `nameCall.ts` picks a response when a name is called so later
mood changes leave a jump or stretch intact. `roomGeometry.ts`
owns projection, prop bounds and viewport fitting. The wider viewport centers the existing
interaction world; drawing and pointer coordinates use the same camera.

## Room interface

`RoomLanding.tsx` and `useRoomSession.ts` use `useMinute` to refresh the scene at minute
boundaries. The timer pauses while the document is hidden and catches up on return. The
entrance preview uses the visitor's time zone. Inside the room the scene follows the
configured clock. `Clock` and the palette use the same scene, so the time, sun or moon
and surrounding light agree.

`RoomMarks.tsx` supplies `Brand` and `Clock`. The wordmark uses the cat face from
`iconMark.ts`. `Pixel` in `Pixels.tsx` supplies the small illustrations for steps, actions,
letters and objects.

`RoomActionDock.tsx` renders the seat's actions directly below the caption. The dock switches
from a single row to a two-by-two grid below 1024px. Short landscape phones place the
caption and dock beside the scene. The role controls follow the dock on phones and sit
beside the scene on desktop.

A single portal in `App.tsx` keeps the same `RoomAnnotations` instance below the scene
on wide screens and after personal choices on phones. `useRoomShelf` moves the host
in keyboard order without replacing the editors. `RoomExtras.tsx` groups the shared
tools. Game launchers live in Play together while the active board stays beside the canvas.

Notes and appearance have separate editors and writes. `useRoomNotes` keeps the complete
draft while `RoomNotesPanel` selects one day for editing. Appearance saves omit notes.
The appearance draft supplies the same preview clock to the canvas and scene caption.
The header's Room & account link opens and focuses the existing settings details.
See [DESIGN](DESIGN.md) for the interface tokens and responsive rules.

`useCanvasCapture.ts` queues exports during resizing and whenever private window strokes or
furniture highlights are visible. The canvas encodes a clean frame before restoring those layers.
`useRoomSharing.ts` reuses that capture and its timestamp for each stamp. Save and native Share each
require a separate click; the preview URL lives until replacement, closing or room teardown.
`RoomUpdate.tsx` withholds reload while an editor, unsaved text, postcard or relevant write is active.
The service worker caches the static shell and local Latin fonts, while API state stays on the network.

## Worker

`packages/worker/src/index.ts` routes requests. `room.ts` owns the Durable Object and stays one
class. Role checks and guards belong here even when the client hides the corresponding button.
Writes use authenticated POST requests. Live connections receive seat-filtered snapshots.
Activity snapshots include actions and timestamps, never the other seat's credential.
JSON exports label activity actors as you, them, or a former participant rather than
including stored seat tokens. An export is a readable keepsake, not a recovery credential.
HTTP API responses forbid caching and referrer disclosure, including denied reads. WebSocket
upgrades pass through without reconstructing their response.

Checking whether an invitation exists does not claim its second seat. Joining is an explicit
choice. Missing rooms, deleted rooms and network failures have different meanings and must not
collapse into the same message.

Recovery codes restore a seat on another browser. Account links are optional. Deletion and
seat release use server-side rules and alarms rather than relying on an open client.
The existence check can return the deleting seat's Undo deadline without joining the room,
so that recovery remains available after a reload.

Each seat can replace its own browser key under Room & account. Replacements keep
the recovery code, account link, role and room content. Other rooms keep their own
credentials. A browser saves the replacement and a retry receipt before sending;
reload finishes interrupted requests, and deleted-room Undo can still use the
original key if the request never committed. Same-origin tabs serialize changes
with Web Locks when available. The room moves seat-owned state in a transaction,
closes old sockets, and retains only hashed revocation/receipt markers. Revoked
keys cannot claim an empty seat. No live credentials are rotated during deployment.

## Storage and failure handling

The Durable Object is the source of truth. Browser state holds seat credentials and local UI
preferences; it is not a second room database. A stale snapshot may be useful during reconnect,
but must not be presented as evidence that the connection is live.

The service worker caches the shell and static assets. It never caches API responses.
Navigation tries the network first. Only a successful public homepage refreshes the offline
HTML; room URLs, contextual queries, and failed responses cannot replace it. Cache writes
extend the fetch event's lifetime. Cache activation removes only old mrrp caches.

## Verification and release

`pnpm run verify` and CI share the gate inventory. Static checks cover source budgets, comments,
CSS references, docs and unused code. Tests exercise pure helpers, a recording canvas, real
Durable Object storage and two-seat browser journeys against the production assets. Browser review supplements assertions
with desktop, narrow-screen and keyboard inspection.

CI deploys the verified build artifact only after checks pass on `main`. A failed browser run
retains screenshots, traces, and Worker logs. Secrets belong in GitHub or Cloudflare configuration,
never in the browser build. See [quality checks](docs/quality.md) for coverage and review limits;
a passing automated suite is not a claim about every physical device or assistive technology.
