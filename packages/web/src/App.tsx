import { usePageAnalytics } from "./usePageAnalytics.js";
import { pageForPath } from "../../../analytics/schema.js";
import { createPortal } from "react-dom";
import { useState } from "react";
import { lastRoom, markMine, myToken, roomFromPath } from "./api.js";
import s from "./App.module.css";
import { RoomStage } from "./RoomStage.js";
import { Cat } from "./Cat.js";
import { CatRoom } from "./CatRoom.js";
import { CatSetupPanel } from "./CatSetupPanel.js";
import { RoomNotesPanel } from "./RoomNotesPanel.js";
import { RoomUpdate } from "./RoomUpdate.js";
import { CompanionRoom } from "./CompanionRoom.js";
import { foundKeys, noticed } from "./discoveries.js";
import { HER_SPOT, roomScene } from "./hours.js";
import { liveOnly } from "./recent.js";
import { RoomAnnotations, SceneCaption, useRoomShelf } from "./RoomAnnotations.js";
import { RoomActionDock } from "./RoomActionDock.js";
import { ArrivalCard, FOUND_ANNOUNCEMENTS, FOUND_AS_HER } from "./RoomArrival.js";
import { RoomHeader } from "./RoomChrome.js";
import { SoundToggle } from "./RoomControls.js";
import { ChromeSync, DocTitle, FaviconSync, VoiceSync } from "./RoomEffects.js";
import { InvalidRoomLink, RoomFallback } from "./RoomFallback.js";
import { RoomFooter } from "./RoomFooter.js";
import { Landing } from "./RoomLanding.js";
import { RoomSettings, RoomSettingsLink } from "./RoomSettings.js";
import { chromeFor, isNightChrome } from "./roomTheme.js";
import { RoomWaiting } from "./RoomWaiting.js";
import { SeatRecovery } from "./SeatRecovery.js";
import { play } from "./sound.js";
import { ACTIONS, type Action } from "./types.js";
import { useCatSetup } from "./useCatSetup.js";
import { useEditorFocus } from "./useEditorFocus.js";
import { useRoomNotes } from "./useRoomNotes.js";
import { useDoorway, useStaying } from "./useDoorway.js";
import { useOurDay } from "./useOurDay.js";
import { useRoomActions } from "./useRoomActions.js";
import { useRoomEnding } from "./useRoomEnding.js";
import { useRoomFeedback } from "./useRoomFeedback.js";
import { useRoomHistory } from "./useRoomHistory.js";
import { useRoomSession } from "./useRoomSession.js";
import { RoomStatus } from "./RoomStatus.js";
import { useRoomSharing } from "./useRoomSharing.js";
import { useSayBox } from "./useSayBox.js";
import { useSeatAccount } from "./useSeatAccount.js";
import { seatStorageAvailable, StorageUnavailable } from "./StorageUnavailable.js";

export function App() {
  usePageAnalytics(pageForPath(window.location.pathname));
  const [storageReady, setStorageReady] = useState(seatStorageAvailable);
  if (!storageReady) return <StorageUnavailable onRetry={() => setStorageReady(seatStorageAvailable())} />;
  const id = roomFromPath();
  if (id) {
    lastRoom.set(id);
    return <RoomPage key={id} id={id} />;
  }
  return /^\/r(?:\/|$)/.test(window.location.pathname) ? <InvalidRoomLink /> : <Landing />;
}

function RoomPage({ id }: { id: string }) {
  const {
    view,
    setView,
    err,
    setErr,
    gone,
    setGone,
    asking,
    setAsking,
    awayNote,
    arrivalCard,
    covered,
    now,
    load,
    live,
  } = useRoomSession(id);
  const sharing = useRoomSharing(view, setErr);
  const { shelf, mobileTools, desktopTools } = useRoomShelf(!!view && !view.youLeft && !gone && !asking);
  const cat = useCatSetup(id, view, load);
  const { open: setup, draft } = cat;
  const notes = useRoomNotes(id, load);
  const editing = setup || notes.open;
  const feedback = useRoomFeedback(view, setup, draft?.name);
  const { nudge, setNudge, shelfAt, arriving, stage, roomProps, handleRoomProps } = feedback;
  const { found, setFound, did, onDid } = feedback;
  const actions = useRoomActions({
    id,
    view,
    setView,
    onError: setErr,
    onDid,
    load,
    setNudge,
    setShelfAt: feedback.setShelfAt,
    capturePhoto: sharing.capturePhoto,
  });
  const { tidy, touchWindowLight, mugFell, petAt, strokes, sharePoke, stroke, act } = actions;

  const history = useRoomHistory(id, view, setView, setErr);
  const account = useSeatAccount(id, load, view?.you != null && !view.linked);

  const exit = useRoomEnding(
    id,
    (undoUntil) => setGone({ undoUntil }),
    (message) => setErr(message),
  );

  const ourDay = useOurDay(id, view, load, setErr);

  const doorway = useDoorway(view);
  const staying = useStaying();

  const sayBox = useSayBox(
    id,
    setView,
    () => setNudge((v) => v + 1),
    (message) => setErr(message),
    view?.herLine?.at,
  );

  const { setupTrigger, setupPanel, notesTrigger, notesPanel } = useEditorFocus(setup, notes.open);
  if (gone || asking || !view || view.youLeft) {
    return (
      <RoomFallback
        id={id}
        view={view}
        asking={asking}
        gone={gone}
        err={err}
        exit={exit}
        onRetry={load}
        onEnter={() => {
          markMine(id);
          setAsking(false);
        }}
      />
    );
  }

  const mood = actions.pendingMood ?? view.catMood;
  const clock = setup && draft ? { ...view.clock, tz: draft.tz, homeHour: draft.homeHour } : view.clock;
  const scene = roomScene({ ...view, clock }, mood, Date.now());

  const chrome = chromeFor(scene);
  const nightChrome = isNightChrome(scene.sun);

  const iAmHim = view.you !== null && !view.youAreHer;

  const theirLive = liveOnly(view.theirRecent, covered.current);

  const previewLook = cat.preview ?? view.cat;
  const occupied = !view.waitingForThem && (iAmHim || view.youAreHer);

  return (
    <main className={s.page} style={chrome as React.CSSProperties}>
      <ChromeSync night={nightChrome} />
      <VoiceSync fur={view.cat.fur} monthsOld={view.monthsOld} />
      <DocTitle name={view.cat.name} replyAt={view.youAreHer ? null : (view.herLine?.at ?? null)} />
      <FaviconSync cat={view.cat} />
      <div className={`${s.card} ${s.roomCard}`}>
        <RoomHeader view={view}>
          <SoundToggle />
          {!editing && (iAmHim || view.youAreHer) && <RoomSettingsLink />}
        </RoomHeader>
        {did === "saved" && (
          <p className={s.saveFeedback} role="status">
            Saved.
          </p>
        )}
        <div
          className={s.roomGrid}
          data-editing={editing || undefined}
          data-waiting={view.waitingForThem || undefined}
        >
          <div
            className={s.sceneColumn}
            data-paired={(occupied && !editing && !view.play && !view.hideSeek) || undefined}
          >
            {roomProps && !editing && (
              <a href="#room-actions" data-skip="">
                {occupied ? "Skip to notes" : "Skip past the room"}
              </a>
            )}
            <RoomStage
              id={id}
              view={view}
              stage={stage}
              arriving={arriving}
              active={!editing && occupied}
              roomProps={roomProps}
              actions={actions}
              load={load}
              below={(play) => (
                <>
                  <SceneCaption view={view} scene={scene} editing={setup} writing={notes.open} />
                  {!editing && occupied && <RoomActionDock view={view} actions={actions} did={did} />}
                  <div ref={desktopTools} />
                  {createPortal(
                    <RoomAnnotations
                      hidden={editing}
                      play={play}
                      actions={actions}
                      history={history}
                      view={view}
                      scene={scene}
                      postcard={sharing}
                      nudge={nudge}
                      awayNote={awayNote}
                      roomProps={roomProps}
                    />,
                    shelf,
                  )}
                </>
              )}
            >
              <Cat
                sharedGame={!editing && occupied ? view.play?.kind : undefined}
                compact={iAmHim || view.youAreHer}
                reserveBelow={occupied ? 96 : undefined}
                collectionKey={id}
                hideSeek={view.hideSeek}
                windowArt={view.seat ? actions.windowArt : null}
                label={`${previewLook.name} is ${scene.doing}.`}
                look={previewLook}
                decor={setup && draft ? draft.decor : view.decor}
                clock={clock}
                mood={mood}
                nudge={nudge}
                eyesOpen={setup}
                picture={view.picture?.kind === "photo" ? view.picture.photo : undefined}
                framed={view.framed}
                doodle={view.doodle?.cells ?? null}
                blanket={view.blanket}
                sky={view.sky}
                expectAt={view.expectAt}
                spot={view.personality ? HER_SPOT : null}
                doorOpenAt={doorway.openAt}
                watchDoorAt={doorway.watchAt}
                staying={staying && (iAmHim || view.youAreHer)}
                box={view.box}
                brought={view.brought}
                brushed={view.brushed}
                satWith={view.satWith}
                firstEver={view.firstEver}
                monthsOld={view.monthsOld}
                gift={view.gift}
                giftId={view.giftId}
                keptAt={view.keptGift?.at}
                leftOut={view.forHer}
                windowLight={view.windowLight}
                onWindowLight={() => void touchWindowLight()}
                shelfDown={view.shelfDown}
                shelfAt={shelfAt}
                petAt={petAt}
                boxOut={view.boxOut}
                onTidy={() => void tidy()}
                mugFell={mugFell}
                role={iAmHim ? "him" : view.youAreHer ? "her" : null}
                together={view.bothHereNow}
                onPet={(fromTouch) => void act("pet", fromTouch)}
                onHold={actions.hold}
                onTouch={sharePoke}
                heldByThem={view.heldByThem}
                affection={actions.reaction ?? actions.affection}
                sitting={view.sittingWith || view.sittingWithYou}
                settled={view.settled}
                waiting={view.waitingAtDoor}
                brushing={strokes !== null}
                onStroke={stroke}
                pokedByThem={view.pokedByThem}
                reachedTogether={view.reachedTogether}
                onPoke={() => {
                  play("mrrp");
                  setNudge((v) => v + 1);
                }}
                onFound={(key) => {
                  noticed(id, myToken(id), key);
                  setFound(
                    (view.youAreHer ? FOUND_AS_HER[key] : undefined) ??
                      FOUND_ANNOUNCEMENTS[key] ??
                      "something in the room answered.",
                  );
                }}
                onProps={handleRoomProps}
                dreamContext={{
                  found: foundKeys(),
                  recent: view.theirRecent
                    .map((visit) => visit.action)
                    .filter(
                      (a): a is Action | "leaveout" => a === "leaveout" || ACTIONS.some((x) => x.id === a),
                    ),
                  trait: view.personality?.trait ?? null,
                  framed: view.framed,
                  hasBox: view.box,
                }}
                onDream={(dream) => setFound(dream.line)}
                cake={!!view.milestone}
                bothCalledHer={view.bothCalledHer}
                onCapture={sharing.handleCaptureReady}
              />
            </RoomStage>

            <p aria-live="polite" className={s.srOnly}>
              {found}
            </p>
          </div>
          <div className={s.actionColumn} id="room-actions" tabIndex={-1}>
            {iAmHim && setup && (
              <CatSetupPanel
                cat={cat}
                panelRef={setupPanel}
                previewRef={stage}
                onSaved={() => {
                  onDid("saved");
                }}
              />
            )}
            {iAmHim && notes.open && (
              <RoomNotesPanel
                notes={notes}
                view={view}
                panelRef={notesPanel}
                onSaved={() => onDid("saved")}
              />
            )}
            {arrivalCard && arrivalCard.length > 0 && view.them && view.you && view.seat && (
              <ArrivalCard
                name={view.them}
                items={arrivalCard}
                youAreHer={view.youAreHer}
                viewer={view.you}
                tz={view.clock.tz}
              />
            )}
            {editing ? null : view.waitingForThem ? (
              <RoomWaiting
                view={view}
                cat={cat}
                setupTrigger={setupTrigger}
                notes={notes}
                notesTrigger={notesTrigger}
                shareResult={sharing.shareResult}
                onShare={() => void sharing.shareRoom()}
              />
            ) : view.youAreHer ? (
              <CatRoom
                view={actions.pendingMood ? { ...view, catMood: mood } : view}
                actions={actions}
                sayBox={sayBox}
                theirLive={theirLive}
                now={now}
              />
            ) : iAmHim ? (
              <CompanionRoom
                view={view}
                actions={actions}
                cat={cat}
                setupTrigger={setupTrigger}
                notes={notes}
                notesTrigger={notesTrigger}
                theirLive={theirLive}
                now={now}
              />
            ) : (
              <SeatRecovery account={account} />
            )}
            <div ref={mobileTools} />
            {!editing && (iAmHim || view.youAreHer) && (
              <RoomSettings
                id={id}
                view={view}
                account={account}
                exit={exit}
                ourDay={ourDay}
                shareResult={sharing.shareResult}
                onShare={() => void sharing.shareRoom()}
                reload={load}
                onError={setErr}
              />
            )}
          </div>
        </div>
        <RoomStatus
          live={view.seat != null ? live : null}
          message={err ?? (iAmHim && !editing ? (notes.error ?? cat.error) : null)}
        />
        <RoomFooter youAreHer={view.youAreHer} catName={view.cat.name} />
        <RoomUpdate
          editing={editing || notes.loading}
          reply={sayBox}
          actions={actions}
          day={ourDay}
          exit={exit}
          account={account}
          postcard={sharing}
        />
      </div>
    </main>
  );
}
