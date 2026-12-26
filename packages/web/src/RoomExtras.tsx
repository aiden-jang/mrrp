import { BLANKET_KEYS, BLANKETS, type BlanketKey } from "./blanket.js";
import { FrameSheet } from "./FrameSheet.js";
import { KeptGifts } from "./KeptGifts.js";
import { RememberThis } from "./RememberThis.js";
import { RugEditor } from "./RugEditor.js";
import { RoomTool } from "./RoomTool.js";
import type { useRoomActions } from "./useRoomActions.js";
import type { useRoomHistory } from "./useRoomHistory.js";
import type { RoomView } from "./types.js";
import d from "./RoomSides.module.css";
import { PhotoAlbum } from "./PhotoAlbum.js";
import { WaterPlant } from "./RoomKeeps.js";
import { WindowDrawingPanel } from "./WindowDrawingPanel.js";
import dock from "./RoomActionDock.module.css";

type Props = { view: RoomView; actions: ReturnType<typeof useRoomActions> };

export function Around({ view, actions }: Props) {
  return (
    <>
      <div className={dock.secondary}>
        <WindowDrawingPanel actions={actions} />
        <WaterPlant view={view} save={actions.saveMemory} pending={actions.memoryPending} />
      </div>
      <FrameSheet
        current={view.doodle}
        saving={actions.drawing}
        onSave={actions.hangUp}
        onEditingChange={actions.setDrawingOpen}
      />
      {view.youAreHer && (
        <BlanketRow
          current={view.blanket}
          busy={actions.bedding}
          onPick={(key, stripe) => void actions.pickBlanket(key, stripe)}
        />
      )}
    </>
  );
}

export function Keepsakes({
  view,
  actions,
  history,
  open,
}: Props & { history: ReturnType<typeof useRoomHistory>; open?: boolean }) {
  return (
    <>
      {open && view.seat && view.them && view.stitches && (
        <RememberThis
          id={actions.roomId}
          view={view}
          save={actions.saveMemory}
          pending={actions.memoryPending}
        />
      )}
      <PhotoAlbum
        id={actions.roomId}
        view={view}
        save={actions.saveMemory}
        pending={actions.memoryPending}
        open={actions.albumOpen}
        onOpenChange={actions.setAlbumOpen}
      />
      <KeptGifts view={view} save={actions.saveMemory} pending={actions.memoryPending} />
      {open && view.stitches && (
        <RugEditor
          view={view}
          stitches={view.stitches}
          save={actions.saveMemory}
          pending={actions.memoryPending}
        />
      )}
      {(!view.youAreHer || view.note) && (
        <>
          <RoomTool
            icon="book"
            ref={history.trigger}
            disabled={history.loading}
            onClick={() => void history.open()}
          >
            Your notes &amp; replies
          </RoomTool>
          {history.panel}
        </>
      )}
    </>
  );
}
function BlanketRow({
  current,
  busy,
  onPick,
}: {
  current: RoomView["blanket"];
  busy: boolean;
  onPick: (key: BlanketKey, stripe: boolean) => void;
}) {
  const key = current?.key ?? "rose";
  const stripe = current?.stripe ?? false;
  return (
    <div className={d.blanket}>
      <p>Your blanket</p>
      <div role="group" aria-label="Your blanket">
        {BLANKET_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            aria-label={k}
            aria-pressed={k === key}
            disabled={busy}
            style={{ backgroundColor: BLANKETS[k].b }}
            onClick={() => onPick(k, stripe)}
          />
        ))}
        <button
          type="button"
          className={d.stripe}
          aria-label="stripes"
          aria-pressed={stripe}
          disabled={busy}
          onClick={() => onPick(key, !stripe)}
        />
      </div>
    </div>
  );
}
