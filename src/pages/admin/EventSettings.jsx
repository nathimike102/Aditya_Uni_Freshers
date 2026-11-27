import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { saveEvent } from '../../lib/db';
import { CURRENCIES } from '../../lib/event';
import Ticket from '../../components/Ticket';
import Notice from '../../components/ui/Notice';
import Spinner from '../../components/ui/Spinner';

const Field = ({ id, label, hint, children, wide }) => (
  <div className={wide ? 'sm:col-span-2' : undefined}>
    <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-cream">
      {label}
    </label>
    {children}
    {hint && <p className="mt-1.5 text-sm text-mist">{hint}</p>}
  </div>
);

const SAMPLE_TICKET = { id: 'a1b2c3d4-0000-4000-8000-000000000000', userName: 'Ada Okafor', partnerName: 'Kofi Mensah', tier: 'couple', admits: 2, isScanned: false };

const EventSettings = () => {
  const { event } = useOutletContext();
  const [form, setForm] = useState(event);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (!dirty) setForm(event);
  }, [event, dirty]);

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setDirty(true);
    setMessage(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name?.trim() || !form.date || !form.startTime || !form.venue?.trim()) {
      setMessage({ type: 'error', text: 'Event name, date, start time and venue are required.' });
      return;
    }
    if (form.endTime && form.endTime <= form.startTime && form.endTime > '06:00') {
      setMessage({ type: 'error', text: 'The end time is before the start time.' });
      return;
    }
    setBusy(true);
    try {
      const { updatedAt: _ignored, ...rest } = form;
      await saveEvent({ ...rest, endTime: form.endTime || '' });
      setDirty(false);
      setMessage({ type: 'success', text: 'Changes saved. Passes show the new details straight away.' });
    } catch {
      setMessage({ type: 'error', text: 'Changes weren’t saved. Check your connection and try again.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section aria-labelledby="event-title">
        <h1 id="event-title" className="font-narrow text-4xl font-bold text-cream">
          Event details
        </h1>
        <p className="mt-2 text-[15px] text-mist">Everything here shows on the sign-in page and on every pass.</p>

        <form onSubmit={submit} className="mt-6 grid gap-5 sm:grid-cols-2" noValidate>
          <Field id="name" label="Event name" wide>
            <input id="name" className="field-dark" value={form.name || ''} onChange={set('name')} maxLength={60} required />
          </Field>
          <Field id="headline" label="Hype line" hint="The gold sticker at the top of the home page." wide>
            <input id="headline" className="field-dark" value={form.headline || ''} onChange={set('headline')} maxLength={60} />
          </Field>
          <div className="grid gap-3 sm:col-span-2 sm:grid-cols-[1.4fr_1fr_1fr]">
            <Field id="date" label="Date">
              <input id="date" type="date" className="field-dark" value={form.date || ''} onChange={set('date')} required />
            </Field>
            <Field id="startTime" label="Doors open">
              <input id="startTime" type="time" className="field-dark" value={form.startTime || ''} onChange={set('startTime')} required />
            </Field>
            <Field id="endTime" label="Ends">
              <input id="endTime" type="time" className="field-dark" value={form.endTime || ''} onChange={set('endTime')} />
            </Field>
          </div>
          <Field id="venue" label="Venue" hint="Keep it vague if you’re revealing it later." wide>
            <input id="venue" className="field-dark" value={form.venue || ''} onChange={set('venue')} maxLength={80} required />
          </Field>
          <Field id="venueNote" label="Note for guests" hint="Shown under the event details, e.g. when the address will be shared." wide>
            <input id="venueNote" className="field-dark" value={form.venueNote || ''} onChange={set('venueNote')} maxLength={140} />
          </Field>
          <div className="grid gap-3 sm:col-span-2 sm:grid-cols-3">
            <Field id="priceSingle" label="Solo pass">
              <input id="priceSingle" type="number" min="0" step="1" className="field-dark" value={form.priceSingle ?? ''} onChange={set('priceSingle')} />
            </Field>
            <Field id="priceCouple" label="Couple pass (admits 2)">
              <input id="priceCouple" type="number" min="0" step="1" className="field-dark" value={form.priceCouple ?? ''} onChange={set('priceCouple')} />
            </Field>
            <Field id="capacity" label="Capacity (people)">
              <input id="capacity" type="number" min="0" step="1" className="field-dark" value={form.capacity ?? ''} onChange={set('capacity')} />
            </Field>
          </div>
          <Field id="currency" label="Currency" hint="Capacity drives the “spots left” bar on the home page. Use 0 to hide it.">
            <select id="currency" className="field-dark" value={form.currency || 'INR'} onChange={set('currency')}>
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
          <Field id="dressCode" label="Dress code" wide>
            <input id="dressCode" className="field-dark" value={form.dressCode || ''} onChange={set('dressCode')} maxLength={80} />
          </Field>
          <Field id="description" label="The pitch" hint="The paragraph under the big headline. Make people feel it." wide>
            <textarea id="description" rows={4} className="field-dark resize-y" value={form.description || ''} onChange={set('description')} maxLength={500} />
          </Field>
          <Field id="lineup" label="On the night" hint="One per line, biggest first: DJs, acts, things to do." wide>
            <textarea id="lineup" rows={6} className="field-dark resize-y" value={form.lineup || ''} onChange={set('lineup')} maxLength={600} />
          </Field>
          <Field id="upiId" label="UPI ID for payments" hint="Powers the “Pay with UPI” button. Leave empty to hide it.">
            <input id="upiId" className="field-dark" value={form.upiId || ''} onChange={set('upiId')} placeholder="name@okaxis" autoCapitalize="none" spellCheck="false" />
          </Field>
          <Field id="upiName" label="Name on the UPI account">
            <input id="upiName" className="field-dark" value={form.upiName || ''} onChange={set('upiName')} maxLength={40} />
          </Field>
          <Field id="whatsapp" label="Crew WhatsApp number" hint="With country code, e.g. +91 98xxxxxx10. Buyers message this number." wide>
            <input id="whatsapp" type="tel" className="field-dark" value={form.whatsapp || ''} onChange={set('whatsapp')} inputMode="tel" />
          </Field>
          <Field id="organiser" label="Organised by">
            <input id="organiser" className="field-dark" value={form.organiser || ''} onChange={set('organiser')} maxLength={60} />
          </Field>
          <Field id="contactEmail" label="Contact email" hint="Guests see this if they need a key or help.">
            <input id="contactEmail" type="email" className="field-dark" value={form.contactEmail || ''} onChange={set('contactEmail')} />
          </Field>

          <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
            <button type="submit" disabled={busy || !dirty} className="btn btn-cream">
              {busy ? <Spinner label="Saving…" /> : 'Save changes'}
            </button>
            {dirty && !busy && (
              <button
                type="button"
                className="text-sm text-mist underline underline-offset-4 hover:text-cream"
                onClick={() => {
                  setForm(event);
                  setDirty(false);
                  setMessage(null);
                }}
              >
                Discard changes
              </button>
            )}
          </div>
          {message && (
            <Notice type={message.type} surface="dark" className="sm:col-span-2">
              {message.text}
            </Notice>
          )}
        </form>
      </section>

      <aside aria-labelledby="preview-title" className="xl:sticky xl:top-32 xl:self-start">
        <h2 id="preview-title" className="font-narrow text-2xl font-bold text-cream">
          Pass preview
        </h2>
        <p className="mt-1 text-[15px] text-mist">How a guest’s pass looks with these details.</p>
        <div className="mt-5">
          <Ticket ticket={SAMPLE_TICKET} event={form} showQr={false} stacked stub={<p className="text-center text-sm text-ink-soft">QR code appears here</p>} />
        </div>
      </aside>
    </div>
  );
};

export default EventSettings;
