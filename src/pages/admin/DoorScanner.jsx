import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import jsQR from 'jsqr';
import { Camera, CameraOff, CheckCircle2, Clock3, Search, Undo2, XCircle } from 'lucide-react';
import { checkInTicket, undoCheckIn } from '../../lib/db';
import { formatClock } from '../../lib/event';
import { extractTicketId, shortTicketId } from '../../lib/keys';
import Notice from '../../components/ui/Notice';
import Spinner from '../../components/ui/Spinner';

const RESULT_STYLES = {
  ok: { cls: 'bg-cream text-night', icon: CheckCircle2, title: 'Let them in' },
  already: { cls: 'bg-gold text-ink', icon: Clock3, title: 'Already checked in' },
  invalid: { cls: 'bg-signal text-white', icon: XCircle, title: 'Not a valid pass' },
};

const buzz = (pattern) => {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* not supported */
  }
};

const DoorScanner = () => {
  const { tickets, user } = useOutletContext();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(0);
  const busyRef = useRef(false);
  const lastRef = useRef({ text: '', at: 0 });
  const resumeRef = useRef(0);

  const [camera, setCamera] = useState('off'); // off | starting | on
  const [cameraError, setCameraError] = useState('');
  const [result, setResult] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [query, setQuery] = useState('');

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCamera('off');
  }, []);

  const handleText = useCallback(
    async (text) => {
      const now = Date.now();
      if (busyRef.current) return;
      if (text === lastRef.current.text && now - lastRef.current.at < 3000) return;
      lastRef.current = { text, at: now };
      busyRef.current = true;
      setProcessing(true);
      clearTimeout(resumeRef.current);

      const id = extractTicketId(text);
      try {
        if (!id) throw Object.assign(new Error('That QR code isn’t a Sem’s Out pass.'), { code: 'invalid' });
        const ticket = await checkInTicket(id, user.email);
        setResult({ kind: 'ok', ticket });
        buzz(80);
        resumeRef.current = setTimeout(() => {
          setResult(null);
          busyRef.current = false;
        }, 2500);
        setProcessing(false);
        return;
      } catch (err) {
        if (err.code === 'already') {
          setResult({ kind: 'already', ticket: err.ticket });
        } else if (err.code === 'not-found' || err.code === 'invalid') {
          setResult({ kind: 'invalid', message: err.message });
        } else {
          setResult({ kind: 'invalid', message: 'Couldn’t reach the guest list. Check the signal and scan again.' });
        }
        buzz([200, 80, 200]);
      }
      setProcessing(false);
    },
    [user.email],
  );

  const scanNext = () => {
    clearTimeout(resumeRef.current);
    setResult(null);
    lastRef.current = { text: '', at: 0 };
    busyRef.current = false;
  };

  const tick = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (video && canvas && video.readyState >= 2 && video.videoWidth && !busyRef.current) {
      const scale = Math.min(1, 640 / video.videoWidth);
      const w = Math.round(video.videoWidth * scale);
      const h = Math.round(video.videoHeight * scale);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(video, 0, 0, w, h);
      const code = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
      if (code?.data) handleText(code.data);
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [handleText]);

  const startCamera = async () => {
    setCameraError('');
    setCamera('starting');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      video.srcObject = stream;
      await video.play();
      setCamera('on');
      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      stopCamera();
      setCameraError(
        err?.name === 'NotAllowedError'
          ? 'Camera access was blocked. Allow camera access for this site in your browser settings, then try again.'
          : err?.message === 'unsupported'
            ? 'This browser can’t use the camera. Use search below instead.'
            : 'The camera didn’t start. Close other apps using it and try again.',
      );
    }
  };

  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && stopCamera();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      clearTimeout(resumeRef.current);
      stopCamera();
    };
  }, [stopCamera]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!tickets || q.length < 2) return [];
    return tickets
      .filter((t) => t.userName?.toLowerCase().includes(q) || shortTicketId(t.id).toLowerCase().startsWith(q))
      .slice(0, 6);
  }, [tickets, query]);

  const recent = useMemo(
    () => (tickets || []).filter((t) => t.isScanned).sort((a, b) => (b.scannedAt || 0) - (a.scannedAt || 0)).slice(0, 8),
    [tickets],
  );

  const admitsOf = (t) => t.admits || 1;
  const inCount = tickets ? tickets.filter((t) => t.isScanned).reduce((n, t) => n + admitsOf(t), 0) : 0;
  const totalPeople = tickets ? tickets.reduce((n, t) => n + admitsOf(t), 0) : 0;
  const style = result ? RESULT_STYLES[result.kind] : null;

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
      <section aria-labelledby="door-title">
        <div className="flex items-baseline justify-between gap-4">
          <h1 id="door-title" className="font-narrow text-4xl font-bold text-cream">
            Door
          </h1>
          <p className="text-mist">
            <span className="font-narrow text-2xl font-bold text-cream">{inCount}</span>
            {tickets ? ` of ${totalPeople} people in` : ''}
          </p>
        </div>

        <div className="relative mt-5 aspect-square w-full max-w-lg overflow-hidden rounded-[10px] bg-night-deep sm:aspect-[4/3]">
          <video ref={videoRef} playsInline muted className={`h-full w-full object-cover ${camera === 'on' ? '' : 'invisible'}`} />
          <canvas ref={canvasRef} className="hidden" />

          {camera === 'on' && !result && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-[14%]">
              {['left-0 top-0 border-l-4 border-t-4', 'right-0 top-0 border-r-4 border-t-4', 'bottom-0 left-0 border-b-4 border-l-4', 'bottom-0 right-0 border-b-4 border-r-4'].map((c) => (
                <span key={c} className={`absolute h-10 w-10 rounded-sm border-cream ${c}`} />
              ))}
              <span className="scan-line absolute inset-x-2 h-0.5 bg-gold/80 shadow-[0_0_12px_rgba(244,197,66,0.9)]" />
            </div>
          )}

          {camera !== 'on' && !result && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
              <Camera className="h-10 w-10 text-mist" aria-hidden="true" />
              <p className="max-w-xs text-mist">Point the camera at a guest’s pass. Each pass checks in once.</p>
              <button type="button" onClick={startCamera} disabled={camera === 'starting'} className="btn btn-cream">
                {camera === 'starting' ? <Spinner label="Starting camera…" /> : 'Start scanning'}
              </button>
            </div>
          )}

          {processing && !result && (
            <div className="absolute inset-0 flex items-center justify-center bg-night-deep/70 text-cream">
              <Spinner className="h-8 w-8" label="Checking…" />
            </div>
          )}

          {result && style && (
            <div role="status" aria-live="assertive" className={`absolute inset-0 flex flex-col justify-between p-6 sm:p-8 ${style.cls}`}>
              <div>
                <style.icon className="h-12 w-12" aria-hidden="true" />
                <p className="mt-4 font-narrow text-5xl font-bold uppercase leading-none">
                  {result.kind === 'ok' && result.ticket?.admits > 1 ? 'Let 2 in' : style.title}
                </p>
                {result.ticket && (
                  <p className="mt-3 font-narrow text-3xl font-semibold">
                    {result.ticket.userName}
                    {result.ticket.tier === 'couple' && ` + ${result.ticket.partnerName || 'plus one'}`}
                  </p>
                )}
                <p className="mt-2 text-lg opacity-80">
                  {result.kind === 'ok' && `Pass ${shortTicketId(result.ticket.id)}`}
                  {result.kind === 'already' &&
                    `Scanned at ${formatClock(result.ticket?.scannedAt)}${result.ticket?.scannedBy ? ` by ${result.ticket.scannedBy}` : ''}.`}
                  {result.kind === 'invalid' && result.message}
                </p>
              </div>
              <button type="button" onClick={scanNext} className={`btn self-start text-base ${result.kind === 'ok' ? 'btn-ink' : 'bg-ink/90 text-cream hover:bg-ink'}`}>
                Scan next
              </button>
            </div>
          )}
        </div>

        {camera === 'on' && (
          <button type="button" onClick={stopCamera} className="btn btn-ghost mt-4">
            <CameraOff className="h-4 w-4" aria-hidden="true" />
            Stop camera
          </button>
        )}
        <Notice type="error" surface="dark" className="mt-4 max-w-lg">
          {cameraError}
        </Notice>
      </section>

      <div className="space-y-10">
        <section aria-labelledby="find-title">
          <h2 id="find-title" className="font-narrow text-2xl font-bold text-cream">
            Find a guest
          </h2>
          <p className="mt-1 text-[15px] text-mist">For a dead phone or a cracked screen. Check their ID before letting them in.</p>
          <label className="relative mt-4 block">
            <span className="sr-only">Name or pass code</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mist" aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name or pass code" className="field-dark pl-9" />
          </label>
          {query.trim().length >= 2 && (
            <ul className="mt-3 divide-y divide-night-line/40">
              {matches.length === 0 && <li className="py-3 text-mist">No guest matches “{query.trim()}”.</li>}
              {matches.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium text-cream">{t.userName}</p>
                    <p className="text-sm text-mist">
                      {t.tier === 'couple' ? 'Couple · ' : ''}Pass {shortTicketId(t.id)}
                      {t.isScanned && ` · in at ${formatClock(t.scannedAt)}`}
                    </p>
                  </div>
                  {!t.isScanned && (
                    <button type="button" onClick={() => handleText(t.id)} className="btn btn-cream min-h-[38px] px-4 py-1.5 text-sm">
                      Check in
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="recent-title">
          <h2 id="recent-title" className="font-narrow text-2xl font-bold text-cream">
            Just checked in
          </h2>
          {recent.length === 0 ? (
            <p className="mt-3 text-mist">Nobody yet. Check-ins from every door show up here.</p>
          ) : (
            <ul className="mt-3 divide-y divide-night-line/40">
              {recent.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium text-cream">{t.userName}</p>
                    <p className="text-sm text-mist">
                      {formatClock(t.scannedAt)}
                      {t.scannedBy && t.scannedBy !== user.email ? ` · ${t.scannedBy}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => undoCheckIn(t.id)}
                    className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-sm text-mist hover:text-cream"
                    aria-label={`Undo check-in for ${t.userName}`}
                  >
                    <Undo2 className="h-4 w-4" aria-hidden="true" />
                    Undo
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default DoorScanner;
