import { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import {
  IconCalendar,
  IconMapPin,
  IconVideo,
  IconAlertCircle,
  IconCheck,
  IconLoader2,
  IconClipboardList,
  IconBuilding,
} from '@tabler/icons-react';
import { PublicShell } from '@/components/PublicShell';
import {
  loadPublicPagesConfig,
  listPublicRecords,
  createPublicRecord,
  recordRef,
  prepareChallenge,
  PageUnavailableError,
  type PublicPagesConfig,
  type PublicPageConfig,
  type PublicRecordResult,
} from '@/lib/publicClient';
import { tx, dateFnsLocale } from '@/i18n';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SitzungFields {
  titel?: string;
  sitzungstyp?: { key: string; label: string };
  datum_uhrzeit?: string;
  ende_uhrzeit?: string;
  ort?: string;
  online_link?: string;
  beschreibung?: string;
  tagesordnungspunkte?: string;
}

interface FormState {
  vorname: string;
  nachname: string;
  email: string;
  organisation: string;
  teilnahmeartKey: string;
  anmerkungen: string;
}

// ---------------------------------------------------------------------------
// Helper: format datetimeminute
// ---------------------------------------------------------------------------

function formatDateTime(value: string | null | undefined): string {
  if (!value) return '';
  try {
    const d = new Date(value);
    return format(d, "EEEE, d. MMMM yyyy, HH:mm 'Uhr'", { locale: dateFnsLocale() });
  } catch {
    return value;
  }
}

function formatTime(value: string | null | undefined): string {
  if (!value) return '';
  try {
    const d = new Date(value);
    return format(d, "HH:mm 'Uhr'", { locale: dateFnsLocale() });
  } catch {
    return value;
  }
}

// ---------------------------------------------------------------------------
// Sub-component: Sitzungs-Infokarte
// ---------------------------------------------------------------------------

function SitzungInfo({ sitzung }: { sitzung: PublicRecordResult }) {
  const f = sitzung.fields as unknown as SitzungFields;
  const agenda = f.tagesordnungspunkte
    ? f.tagesordnungspunkte.split('\n').map(s => s.trim()).filter(Boolean)
    : [];

  return (
    <div className="rounded-2xl border bg-card p-5 sm:p-6 space-y-4">
      <div>
        <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
          {f.sitzungstyp?.label ?? ''}
        </div>
        <h2 className="text-xl font-semibold leading-snug">{f.titel ?? tx('Sitzung')}</h2>
      </div>

      <div className="space-y-2.5 text-sm">
        {f.datum_uhrzeit && (
          <div className="flex gap-2.5 items-start">
            <IconCalendar size={16} className="shrink-0 mt-0.5 text-muted-foreground" />
            <span>
              {formatDateTime(f.datum_uhrzeit)}
              {f.ende_uhrzeit && (
                <span className="text-muted-foreground"> – {formatTime(f.ende_uhrzeit)}</span>
              )}
            </span>
          </div>
        )}
        {f.ort && (
          <div className="flex gap-2.5 items-start">
            <IconMapPin size={16} className="shrink-0 mt-0.5 text-muted-foreground" />
            <span>{f.ort}</span>
          </div>
        )}
        {f.online_link && (
          <div className="flex gap-2.5 items-start">
            <IconVideo size={16} className="shrink-0 mt-0.5 text-muted-foreground" />
            <span className="break-all text-primary underline underline-offset-2">
              {f.online_link}
            </span>
          </div>
        )}
      </div>

      {f.beschreibung && (
        <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
          {f.beschreibung}
        </p>
      )}

      {agenda.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-2 text-xs font-medium text-muted-foreground uppercase tracking-wide">
            <IconClipboardList size={14} className="shrink-0" />
            {tx('Tagesordnung')}
          </div>
          <ol className="space-y-1">
            {agenda.map((punkt, i) => (
              <li key={i} className="flex gap-2.5 text-sm">
                <span className="shrink-0 text-muted-foreground font-mono text-xs mt-0.5 w-5 text-right">
                  {i + 1}.
                </span>
                <span>{punkt}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-component: Anmeldeformular
// ---------------------------------------------------------------------------

interface AnmeldeformularProps {
  form: FormState;
  onChange: (f: FormState) => void;
  onFocus: () => void;
  submitting: boolean;
  error: string | null;
  onSubmit: (e: React.FormEvent) => void;
}

function Anmeldeformular({ form, onChange, onFocus, submitting, error, onSubmit }: AnmeldeformularProps) {
  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    onChange({ ...form, [key]: e.target.value });

  const teilnahmearten = [
    { key: 'vor_ort', label: tx('Vor Ort') },
    { key: 'online', label: tx('Online') },
    { key: 'abwesend', label: tx('Abwesend / Entschuldigt') },
  ];

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border bg-card p-5 sm:p-6 space-y-5" onFocus={onFocus}>
      <h2 className="text-lg font-semibold">{tx('Anmeldung')}</h2>

      {/* Name */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="vorname">
            {tx('Vorname')} <span className="text-destructive">*</span>
          </label>
          <input
            id="vorname"
            type="text"
            required
            autoComplete="given-name"
            value={form.vorname}
            onChange={set('vorname')}
            placeholder={tx('Dein Vorname')}
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="nachname">
            {tx('Nachname')} <span className="text-destructive">*</span>
          </label>
          <input
            id="nachname"
            type="text"
            required
            autoComplete="family-name"
            value={form.nachname}
            onChange={set('nachname')}
            placeholder={tx('Dein Nachname')}
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors"
          />
        </div>
      </div>

      {/* E-Mail */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium" htmlFor="email">
          {tx('E-Mail-Adresse')} <span className="text-destructive">*</span>
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={form.email}
          onChange={set('email')}
          placeholder={tx('name@beispiel.de')}
          className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors"
        />
      </div>

      {/* Organisation */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium" htmlFor="organisation">
          <span className="flex items-center gap-1.5">
            <IconBuilding size={14} className="shrink-0 text-muted-foreground" />
            {tx('Organisation')}
          </span>
        </label>
        <input
          id="organisation"
          type="text"
          autoComplete="organization"
          value={form.organisation}
          onChange={set('organisation')}
          placeholder={tx('Deine Organisation (optional)')}
          className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors"
        />
      </div>

      {/* Teilnahmeart */}
      <div className="space-y-2">
        <div className="text-sm font-medium">
          {tx('Teilnahme')} <span className="text-destructive">*</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {teilnahmearten.map(({ key, label }) => (
            <label
              key={key}
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 cursor-pointer text-sm transition-colors ${
                form.teilnahmeartKey === key
                  ? 'border-primary bg-primary/8 font-medium'
                  : 'hover:bg-muted/50'
              }`}
            >
              <input
                type="radio"
                name="teilnahmeart"
                value={key}
                checked={form.teilnahmeartKey === key}
                onChange={set('teilnahmeartKey')}
                required
                className="accent-primary"
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      {/* Anmerkungen */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium" htmlFor="anmerkungen">
          {tx('Anmerkungen')}
        </label>
        <textarea
          id="anmerkungen"
          rows={3}
          value={form.anmerkungen}
          onChange={set('anmerkungen')}
          placeholder={tx('Fragen, Hinweise oder besondere Anforderungen (optional)')}
          className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-colors resize-none"
        />
      </div>

      {/* Fehler */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/8 px-3.5 py-3 text-sm text-destructive">
          <IconAlertCircle size={16} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground px-5 py-2.5 text-sm font-medium disabled:opacity-60 transition-opacity"
      >
        {submitting ? (
          <>
            <IconLoader2 size={16} className="animate-spin shrink-0" />
            {tx('Wird gesendet…')}
          </>
        ) : (
          tx('Anmeldung absenden')
        )}
      </button>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Sub-component: Erfolgsmeldung
// ---------------------------------------------------------------------------

function Erfolg({ name, sitzungTitel }: { name: string; sitzungTitel: string }) {
  return (
    <div className="rounded-2xl border bg-card p-6 sm:p-8 text-center space-y-4">
      <div className="flex justify-center">
        <div className="rounded-full bg-emerald-100 p-3">
          <IconCheck size={28} className="text-emerald-600" stroke={2} />
        </div>
      </div>
      <div>
        <h2 className="text-xl font-semibold mb-1">{tx('Anmeldung bestätigt')}</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          {/* i18n: tagged template for correct translation with interpolation */}
          {tx`Vielen Dank, ${name}! Deine Anmeldung zur Sitzung „${sitzungTitel}" wurde erfolgreich entgegengenommen.`}
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page component
// ---------------------------------------------------------------------------

export default function Anmeldung() {
  const [cfg, setCfg] = useState<PublicPagesConfig | null>(null);
  const [page, setPage] = useState<PublicPageConfig | null>(null);
  const [cfgLoading, setCfgLoading] = useState(true);

  const [sitzung, setSitzung] = useState<PublicRecordResult | null>(null);
  const [sitzungLoading, setSitzungLoading] = useState(false);
  const [sitzungError, setSitzungError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>({
    vorname: '',
    nachname: '',
    email: '',
    organisation: '',
    teilnahmeartKey: '',
    anmerkungen: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const formRef = useRef<HTMLDivElement>(null);

  // Read sitzung_id from URL query params
  const sitzungId = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('sitzung_id') ?? null;

  // Load config
  useEffect(() => {
    loadPublicPagesConfig().then(c => {
      setCfg(c);
      setPage(c?.pages['anmeldung'] ?? null);
      setCfgLoading(false);
    });
  }, []);

  // Load sitzung record
  useEffect(() => {
    if (!cfg || !page || !sitzungId) return;
    setSitzungLoading(true);
    setSitzungError(null);
    const sitzungenEp = page.endpoints?.find(e => e.op === 'list' && e.entity === 'sitzungen');
    const appId = sitzungenEp?.app_id ?? page.app_id;
    listPublicRecords(cfg, page, { appId })
      .then(records => {
        const found = records[sitzungId] ?? null;
        setSitzung(found);
        if (!found) setSitzungError(tx('Die Sitzung wurde nicht gefunden oder ist nicht mehr verfügbar.'));
      })
      .catch((err: unknown) => {
        if (err instanceof PageUnavailableError) {
          setSitzungError(tx('Diese Seite ist derzeit nicht verfügbar.'));
        } else {
          setSitzungError(tx('Die Sitzungsdaten konnten nicht geladen werden.'));
        }
      })
      .finally(() => setSitzungLoading(false));
  }, [cfg, page, sitzungId]);

  // Prepare PoW challenge on first form focus
  const handleFormFocus = () => {
    if (!cfg || !page) return;
    const createEp = page.endpoints?.find(e => e.op === 'create' && e.entity === 'anmeldungen');
    if (!createEp) return;
    prepareChallenge(cfg, page, 'POST', `/apps/${createEp.app_id}/records`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfg || !page || !sitzung || !sitzungId) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const createEp = page.endpoints?.find(e => e.op === 'create' && e.entity === 'anmeldungen');
      if (!createEp) throw new Error(tx('no create endpoint'));

      const sitzungenEp = page.endpoints?.find(e => e.op === 'list' && e.entity === 'sitzungen');
      const sitzungenAppId = sitzungenEp?.app_id ?? page.app_id;

      const now = format(new Date(), "yyyy-MM-dd'T'HH:mm");

      const fields: Record<string, unknown> = {
        vorname: form.vorname,
        nachname: form.nachname,
        email: form.email,
        teilnahmeart: form.teilnahmeartKey,
        anmeldezeitpunkt: now,
        sitzung: recordRef(cfg, page, sitzungenAppId, sitzungId),
      };
      if (form.organisation) fields.organisation = form.organisation;
      if (form.anmerkungen) fields.anmerkungen = form.anmerkungen;

      await createPublicRecord(cfg, page, fields);
      setSubmitted(true);
    } catch (err: unknown) {
      if (err instanceof PageUnavailableError) {
        setSubmitError(tx('Diese Seite ist derzeit nicht verfügbar.'));
      } else if (err instanceof Error && err.name === 'RateLimitedError') {
        setSubmitError(tx('Zu viele Anfragen. Bitte versuche es in einigen Minuten erneut.'));
      } else {
        setSubmitError(tx('Die Anmeldung konnte nicht übermittelt werden. Bitte versuche es erneut.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  // --- Render states ---

  if (cfgLoading) {
    return <PublicShell loading />;
  }
  if (!cfg || !page) {
    return <PublicShell unavailable />;
  }

  const sitzungTitel = sitzung
    ? ((sitzung.fields as unknown as SitzungFields).titel ?? tx('Sitzung'))
    : tx('Sitzung');

  // No sitzung_id in URL → friendly fallback
  if (!sitzungId) {
    return (
      <PublicShell wide>
        <div className="rounded-2xl border bg-card p-6 text-center space-y-2">
          <IconAlertCircle size={32} className="mx-auto text-muted-foreground" stroke={1.5} />
          <p className="text-sm text-muted-foreground">
            {tx('Diese Seite wird über einen persönlichen Einlade-Link geöffnet. Bitte verwende den Link aus deiner Einladung.')}
          </p>
        </div>
      </PublicShell>
    );
  }

  return (
    <PublicShell title={tx('Sitzungsanmeldung')} wide>
      <div className="space-y-4">
        {/* Sitzungsinfo */}
        {sitzungLoading && (
          <div className="flex justify-center py-10">
            <IconLoader2 size={24} stroke={1.5} className="animate-spin text-muted-foreground" />
          </div>
        )}
        {sitzungError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/8 px-4 py-3.5 text-sm text-destructive">
            <IconAlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{sitzungError}</span>
          </div>
        )}
        {sitzung && <SitzungInfo sitzung={sitzung} />}

        {/* Formular oder Erfolgsmeldung */}
        <div ref={formRef}>
          {submitted ? (
            <Erfolg name={`${form.vorname} ${form.nachname}`.trim()} sitzungTitel={sitzungTitel} />
          ) : (
            sitzung && (
              <Anmeldeformular
                form={form}
                onChange={setForm}
                onFocus={handleFormFocus}
                submitting={submitting}
                error={submitError}
                onSubmit={handleSubmit}
              />
            )
          )}
        </div>
      </div>
    </PublicShell>
  );
}
