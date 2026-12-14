import React, { useEffect, useRef, useState } from 'react';
import { DockItem, Card, Button, ButtonRow, Badge } from '@/design/ui';
import { openCameraStream, startCameraSender } from '@/lib/liveCamera';

// Tablet: στέλνει ζωντανά την κάμερα της συσκευής στην TV (μόνο εικόνα, τίποτα δεν καταγράφεται).
// 34.0.0 · Εικόνα 12 του PDF: Πολυκάμερα — όνομα κάμερας, ποια είναι η κεντρική στην TV, αυτόματη εναλλαγή.
const CAM_PLACES = ['Σαλόνι', 'Πισίνα', 'Κουζίνα', 'Κήπος', 'Υπνοδωμάτιο', 'Βεράντα'];

export default function LiveCameraControl({ sessionCode, camera, cameras = [], updateState, places = CAM_PLACES }) {
  const [open, setOpen] = useState(false);
  const [facing, setFacing] = useState('environment');
  const [layout, setLayout] = useState(camera?.layout || 'pip');
  const [busy, setBusy] = useState(false);
  const [place, setPlace] = useState(camera?.label && places.includes(camera.label) ? camera.label : places[0] || CAM_PLACES[0]);
  const [error, setError] = useState('');
  const [viewers, setViewers] = useState(0);
  const sender = useRef(null);
  const preview = useRef(null);
  const live = !!sender.current && !!camera?.live;

  useEffect(() => () => { sender.current?.stop(); sender.current = null; }, []);
  useEffect(() => {
    // Αν η TV έχει «ενεργή κάμερα» από παλιότερη συνεδρία του tablet, την καθαρίζουμε.
    if (camera?.live && !camera.presenter && !sender.current) { // 19.0.0 · όχι την κάμερα της Παρουσιάστριας
      const rest = cameras.filter((c) => !c.tablet);
      updateState({ cameras: rest, camera: rest[0] ? { ...camera, camId: rest[0].camId, label: rest[0].label, presenter: !!rest[0].presenter } : null });
    } else if (!sender.current && cameras.some((c) => c.tablet)) updateState({ cameras: cameras.filter((c) => !c.tablet) });
  }, []);  

  async function start() {
    setBusy(true);
    setError('');
    try {
      const stream = await openCameraStream(facing);
      if (preview.current) preview.current.srcObject = stream;
      sender.current = await startCameraSender({ sessionCode, stream, onViewers: setViewers });
      const camId = sender.current.camId;
      await updateState({ cameras: [{ camId, label: place, tablet: true }, ...cameras.filter((c) => !c.tablet)], camera: { live: true, camId, layout, label: place, auto: !!camera?.auto, at: Date.now() } });
    } catch (e) {
      setError(e?.name === 'NotAllowedError' ? 'Δεν δόθηκε άδεια για την κάμερα. Επίτρεψέ την από τις ρυθμίσεις του browser.' : (e?.message || 'Η κάμερα δεν ξεκίνησε.'));
      await sender.current?.stop();
      sender.current = null;
    } finally {
      setBusy(false);
    }
  }

  async function stop() {
    setBusy(true);
    await sender.current?.stop();
    sender.current = null;
    if (preview.current) preview.current.srcObject = null;
    setViewers(0);
    const rest = cameras.filter((c) => !c.tablet);
    await updateState({ cameras: rest, camera: rest[0] ? { ...camera, live: true, camId: rest[0].camId, label: rest[0].label, presenter: !!rest[0].presenter, at: Date.now() } : null });
    setBusy(false);
  }

  async function cut(c) {
    if (camera?.live) await updateState({ camera: { ...camera, camId: c.camId, label: c.label, presenter: !!c.presenter, auto: false, at: Date.now() } });
  }
  async function toggleAuto() {
    if (camera?.live) await updateState({ camera: { ...camera, auto: !camera.auto } });
  }

  async function changeLayout(next) {
    setLayout(next);
    if (camera?.live) await updateState({ camera: { ...camera, layout: next } });
  }

  return (
    <>
      <DockItem order={3} fallbackClassName="fixed bottom-48 left-3 z-[65]">
        <button type="button" className={`ui-btn ${live ? 'ui-btn--danger' : ''}`} onClick={() => setOpen(true)}>
          {live ? `● Κάμερα (${viewers})` : '📷 Κάμερα'}
        </button>
      </DockItem>
      <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/80 p-3 sm:items-center" style={{ display: open ? 'flex' : 'none' }} onClick={() => setOpen(false)}>
        <Card className="w-full max-w-md space-y-3" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between">
            <div className="ui-title" style={{ fontSize: 22 }}>📷 Κάμερα στην TV</div>
            {live ? <Badge tone="red">● ΖΩΝΤΑΝΑ · {viewers} οθόνες</Badge> : <Badge>Ανενεργή</Badge>}
          </div>
          <video ref={preview} muted playsInline autoPlay className="aspect-video w-full rounded-xl bg-black object-cover" />
          <p className="ui-subtitle" style={{ fontSize: 13 }}>
            Η εικόνα πηγαίνει απευθείας στην TV μέσα από το WiFi του σπιτιού. Δεν περνά από τον server και δεν καταγράφεται.
            Μόνο εικόνα, χωρίς ήχο. Το ΣΤΟΠ κρύβει αμέσως την κάμερα από την TV.
          </p>
          {!live && (
            <label className="flex items-center gap-2 text-[15px] font-semibold">Όνομα κάμερας
              <select className="ui-input flex-1" value={place} onChange={(e) => setPlace(e.target.value)}>{(places.length ? places : CAM_PLACES).map((x) => <option key={x} value={x}>{x}</option>)}</select>
            </label>
          )}
          {!live && (
            <ButtonRow>
              <Button variant={facing === 'environment' ? 'primary' : undefined} onClick={() => setFacing('environment')}>Πίσω κάμερα</Button>
              <Button variant={facing === 'user' ? 'primary' : undefined} onClick={() => setFacing('user')}>Μπροστινή</Button>
            </ButtonRow>
          )}
          <ButtonRow>
            <Button variant={layout === 'pip' ? 'primary' : undefined} onClick={() => changeLayout('pip')}>Γωνία</Button>
            <Button variant={layout === 'full' ? 'primary' : undefined} onClick={() => changeLayout('full')}>Πλήρης οθόνη</Button>
            <Button variant={layout === 'multi' ? 'primary' : undefined} onClick={() => changeLayout('multi')}>Πολυκάμερα</Button>
          </ButtonRow>
          {camera?.live && cameras.length > 0 && (
            <div className="space-y-2">
              <div className="text-[14px] font-bold">🎬 Κεντρική κάμερα στην TV</div>
              <ButtonRow>
                {cameras.map((c, i) => <Button key={c.camId} variant={!camera.auto && camera.camId === c.camId ? 'primary' : undefined} onClick={() => cut(c)}>{i + 1}. {c.label}</Button>)}
              </ButtonRow>
              {cameras.length > 1 && <Button block variant={camera.auto ? 'primary' : undefined} onClick={toggleAuto}>{camera.auto ? '✓ Αυτόματη εναλλαγή (κάθε 12″)' : 'Αυτόματη εναλλαγή (κάθε 12″)'}</Button>}
            </div>
          )}
          {error && <div className="text-[14px] font-semibold" style={{ color: 'var(--ui-red)' }}>{error}</div>}
          {live
            ? <Button variant="danger" block disabled={busy} onClick={stop}>⏹ Τέλος κάμερας</Button>
            : <Button variant="primary" block disabled={busy} onClick={start}>{busy ? 'Σύνδεση…' : '● Έναρξη κάμερας'}</Button>}
          <Button variant="ghost" block onClick={() => setOpen(false)}>Κλείσιμο</Button>
        </Card>
      </div>
    </>
  );
}
