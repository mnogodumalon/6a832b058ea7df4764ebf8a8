/**
 * Protokoll erstellen — 3-Schritt-Wizard.
 * Steps: 1) Sitzung wählen (nur durchgeführte) → 2) Protokolldaten erfassen → 3) Speichern & Bestätigung.
 * Reads: sitzungen, mitglieder. Writes: protokolle (createProtokolleEntry).
 * Composes: IntentWizardShell, EntitySelectStep.
 */
import { useState } from 'react';
import { format } from 'date-fns';
import { IconFileText, IconUser, IconCheck, IconAlertCircle } from '@tabler/icons-react';
import { IntentWizardShell } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { StatusBadge } from '@/components/blocks/StatusBadge';
import { useDashboardData } from '@/hooks/useDashboardData';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import type { Sitzungen, Mitglieder } from '@/types/app';
import { APP_IDS, LOOKUP_OPTIONS } from '@/types/app';
import { formatDate, lookupKey } from '@/lib/formatters';
import { tx } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const PROTOKOLLSTATUS_OPTIONS = LOOKUP_OPTIONS['protokolle']?.['protokollstatus'] ?? [];

export default function ProtokollErstellenPage() {
  const data = useDashboardData();
  const { sitzungen, mitglieder, loading, error, fetchAll } = data;

  // Step state
  const [step, setStep] = useState(1);

  // Step 1 — selected Sitzung
  const [selectedSitzung, setSelectedSitzung] = useState<Sitzungen | null>(null);

  // Step 2 — Protokoll form fields
  const [protokollTitel, setProtokollTitel] = useState('');
  const [erstellungsdatum, setErstellungsdatum] = useState('');
  const [protokollfuehrerIdKey, setProtokollFuehrerIdKey] = useState<string>('none');
  const [protokolltext, setProtokolltext] = useState('');
  const [beschluesse, setBeschluesse] = useState('');
  const [massnahmen, setMassnahmen] = useState('');
  const [protokollstatusKey, setProtokollstatusKey] = useState<string>(
    PROTOKOLLSTATUS_OPTIONS[0]?.key ?? 'entwurf'
  );

  // Step 3 — submission state
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedProtokollTitel, setSavedProtokollTitel] = useState<string | null>(null);
  const [createdProtokollId, setCreatedProtokollId] = useState<string | null>(null);

  // Filter: nur durchgeführte Sitzungen
  const durchgefuehrteSitzungen = sitzungen.filter(
    (s) => lookupKey(s.fields.sitzungsstatus) === 'durchgefuehrt'
  );

  // Mitglieder-Lookup für Protokollführer-Name in Zusammenfassung
  const getMitgliedName = (id: string) => {
    const m = mitglieder.find((m: Mitglieder) => m.record_id === id);
    if (!m) return id;
    return [m.fields.vorname, m.fields.nachname].filter(Boolean).join(' ') || id;
  };

  const handleSitzungSelect = (id: string) => {
    const sitzung = sitzungen.find((s: Sitzungen) => s.record_id === id) ?? null;
    setSelectedSitzung(sitzung);
    // Pre-fill Schritt-2-Felder
    setProtokollTitel(sitzung ? tx`Protokoll: ${sitzung.fields.titel ?? ''}` : '');
    setErstellungsdatum(format(new Date(), 'yyyy-MM-dd'));
    setProtokollFuehrerIdKey('none');
    setProtokolltext('');
    setBeschluesse('');
    setMassnahmen('');
    setProtokollstatusKey(PROTOKOLLSTATUS_OPTIONS[0]?.key ?? 'entwurf');
    setSaveError(null);
    setSavedProtokollTitel(null);
    setCreatedProtokollId(null);
    setStep(2);
  };

  const handleSave = async () => {
    if (!selectedSitzung) return;

    // Idempotency guard: don't re-create if already saved
    if (createdProtokollId) {
      setSavedProtokollTitel(protokollTitel);
      return;
    }

    setSaving(true);
    setSaveError(null);

    try {
      const protokollfuehrerUrl =
        protokollfuehrerIdKey && protokollfuehrerIdKey !== 'none'
          ? createRecordUrl(APP_IDS.MITGLIEDER, protokollfuehrerIdKey)
          : undefined;

      const result = await LivingAppsService.createProtokolleEntry({
        protokoll_titel: protokollTitel,
        sitzung: createRecordUrl(APP_IDS.SITZUNGEN, selectedSitzung.record_id),
        erstellungsdatum,
        protokollfuehrer: protokollfuehrerUrl,
        protokolltext: protokolltext || undefined,
        beschluesse: beschluesse || undefined,
        massnahmen: massnahmen || undefined,
        protokollstatus: protokollstatusKey !== 'none' ? protokollstatusKey : undefined,
      });

      setCreatedProtokollId(result.record_id);
      setSavedProtokollTitel(protokollTitel);
      await fetchAll();
      setStep(3);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : tx('Fehler beim Speichern des Protokolls.')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setSelectedSitzung(null);
    setProtokollTitel('');
    setErstellungsdatum('');
    setProtokollFuehrerIdKey('none');
    setProtokolltext('');
    setBeschluesse('');
    setMassnahmen('');
    setProtokollstatusKey(PROTOKOLLSTATUS_OPTIONS[0]?.key ?? 'entwurf');
    setSaveError(null);
    setSavedProtokollTitel(null);
    setCreatedProtokollId(null);
    setStep(1);
  };

  return (
    <IntentWizardShell
      title={tx('Protokoll erstellen')}
      subtitle={tx('Sitzung auswählen, Protokoll erfassen und speichern')}
      steps={[
        { label: tx('Sitzung wählen') },
        { label: tx('Protokoll erfassen') },
        { label: tx('Protokoll speichern') },
      ]}
      currentStep={step}
      onStepChange={setStep}
      loading={loading}
      error={error}
      onRetry={fetchAll}
    >
      {/* ── Schritt 1: Sitzung wählen ── */}
      {step === 1 && (
        <EntitySelectStep
          items={durchgefuehrteSitzungen.map((s: Sitzungen) => ({
            id: s.record_id,
            title: s.fields.titel ?? tx('(Kein Titel)'),
            subtitle: s.fields.datum_uhrzeit
              ? formatDate(s.fields.datum_uhrzeit)
              : undefined,
            status: s.fields.sitzungstyp
              ? { key: s.fields.sitzungstyp.key, label: s.fields.sitzungstyp.label }
              : undefined,
            icon: <IconFileText size={20} className="text-primary" />,
          }))}
          onSelect={handleSitzungSelect}
          searchPlaceholder={tx('Sitzung suchen …')}
          emptyText={tx('Keine durchgeführten Sitzungen gefunden.')}
        />
      )}

      {/* ── Schritt 2: Protokoll erfassen ── */}
      {step === 2 && (
        selectedSitzung ? (
          <div className="space-y-6">
            {/* Gewählte Sitzung als Kontext */}
            <div className="rounded-xl border bg-secondary/40 px-4 py-3 flex items-start gap-3">
              <IconFileText size={18} className="text-primary shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{selectedSitzung.fields.titel}</p>
                {selectedSitzung.fields.datum_uhrzeit && (
                  <p className="text-xs text-muted-foreground">
                    {formatDate(selectedSitzung.fields.datum_uhrzeit)}
                  </p>
                )}
                {selectedSitzung.fields.sitzungstyp && (
                  <StatusBadge
                    statusKey={selectedSitzung.fields.sitzungstyp.key}
                    label={selectedSitzung.fields.sitzungstyp.label}
                    className="mt-1"
                  />
                )}
              </div>
            </div>

            {/* Mini-Form */}
            <div className="space-y-4">
              {/* Protokoll-Titel */}
              <div className="space-y-1.5">
                <Label htmlFor="protokoll_titel">{tx('Protokoll-Titel')} *</Label>
                <Input
                  id="protokoll_titel"
                  value={protokollTitel}
                  onChange={(e) => setProtokollTitel(e.target.value)}
                  placeholder={tx('Titel des Protokolls')}
                />
              </div>

              {/* Erstellungsdatum */}
              <div className="space-y-1.5">
                <Label htmlFor="erstellungsdatum">{tx('Erstellungsdatum')} *</Label>
                <Input
                  id="erstellungsdatum"
                  type="date"
                  value={erstellungsdatum}
                  onChange={(e) => setErstellungsdatum(e.target.value)}
                />
              </div>

              {/* Protokollführer */}
              <div className="space-y-1.5">
                <Label htmlFor="protokollfuehrer">{tx('Protokollführer/in')}</Label>
                <Select
                  value={protokollfuehrerIdKey}
                  onValueChange={setProtokollFuehrerIdKey}
                >
                  <SelectTrigger id="protokollfuehrer">
                    <SelectValue placeholder={tx('Mitglied wählen …')}>
                      {protokollfuehrerIdKey && protokollfuehrerIdKey !== 'none'
                        ? getMitgliedName(protokollfuehrerIdKey)
                        : tx('Kein Protokollführer')}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{tx('Kein Protokollführer')}</SelectItem>
                    {mitglieder.map((m: Mitglieder) => (
                      <SelectItem key={m.record_id} value={m.record_id}>
                        {[m.fields.vorname, m.fields.nachname].filter(Boolean).join(' ') ||
                          m.record_id}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Protokollstatus */}
              <div className="space-y-1.5">
                <Label htmlFor="protokollstatus">{tx('Status')} *</Label>
                <Select value={protokollstatusKey} onValueChange={setProtokollstatusKey}>
                  <SelectTrigger id="protokollstatus">
                    <SelectValue placeholder={tx('Status wählen …')} />
                  </SelectTrigger>
                  <SelectContent>
                    {PROTOKOLLSTATUS_OPTIONS.map((opt) => (
                      <SelectItem key={opt.key} value={opt.key}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Protokolltext */}
              <div className="space-y-1.5">
                <Label htmlFor="protokolltext">{tx('Protokolltext')} *</Label>
                <Textarea
                  id="protokolltext"
                  value={protokolltext}
                  onChange={(e) => setProtokolltext(e.target.value)}
                  placeholder={tx('Verlauf der Sitzung …')}
                  rows={5}
                />
              </div>

              {/* Beschlüsse */}
              <div className="space-y-1.5">
                <Label htmlFor="beschluesse">{tx('Beschlüsse')}</Label>
                <Textarea
                  id="beschluesse"
                  value={beschluesse}
                  onChange={(e) => setBeschluesse(e.target.value)}
                  placeholder={tx('Gefasste Beschlüsse …')}
                  rows={3}
                />
              </div>

              {/* Maßnahmen */}
              <div className="space-y-1.5">
                <Label htmlFor="massnahmen">{tx('Maßnahmen')}</Label>
                <Textarea
                  id="massnahmen"
                  value={massnahmen}
                  onChange={(e) => setMassnahmen(e.target.value)}
                  placeholder={tx('Vereinbarte Maßnahmen und Aufgaben …')}
                  rows={3}
                />
              </div>

              <p className="text-xs text-muted-foreground">
                {tx('* Pflichtfelder. Anhänge können später auf der Protokoll-Seite hinzugefügt werden.')}
              </p>
            </div>

            {/* Navigation */}
            <div className="flex gap-3 flex-wrap pt-2">
              <Button variant="outline" onClick={() => setStep(1)}>
                {tx('Zurück')}
              </Button>
              <Button
                disabled={!protokollTitel.trim() || !erstellungsdatum}
                onClick={() => setStep(3)}
              >
                {tx('Weiter zur Zusammenfassung')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="text-center py-12 space-y-3">
            <p className="text-sm text-muted-foreground">
              {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
            </p>
            <Button variant="outline" onClick={() => setStep(1)}>
              {tx('Neu starten')}
            </Button>
          </div>
        )
      )}

      {/* ── Schritt 3: Speichern & Bestätigung ── */}
      {step === 3 && (
        selectedSitzung ? (
          savedProtokollTitel ? (
            /* Erfolgs-Zustand */
            <div className="space-y-6">
              <div className="rounded-2xl border bg-card p-6 text-center space-y-3">
                <div className="flex justify-center">
                  <span className="rounded-full bg-emerald-100 p-3">
                    <IconCheck size={32} className="text-emerald-600" />
                  </span>
                </div>
                <h2 className="text-lg font-semibold">{tx('Protokoll gespeichert')}</h2>
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">{savedProtokollTitel}</span>{' '}
                  {tx('wurde erfolgreich angelegt.')}
                </p>
              </div>

              <div className="flex gap-3 flex-wrap justify-center">
                <Button onClick={handleReset}>
                  {tx('Neues Protokoll erstellen')}
                </Button>
                <Button variant="outline" asChild>
                  <a href="#/">{tx('Zurück zum Dashboard')}</a>
                </Button>
              </div>
            </div>
          ) : (
            /* Zusammenfassung + Speichern */
            <div className="space-y-6">
              <div className="rounded-xl border bg-card divide-y">
                {/* Sitzung */}
                <div className="px-4 py-3 flex items-start gap-3">
                  <IconFileText size={16} className="text-muted-foreground shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{tx('Sitzung')}</p>
                    <p className="text-sm font-medium truncate">
                      {selectedSitzung.fields.titel ?? '—'}
                    </p>
                    {selectedSitzung.fields.datum_uhrzeit && (
                      <p className="text-xs text-muted-foreground">
                        {formatDate(selectedSitzung.fields.datum_uhrzeit)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Protokoll-Titel */}
                <div className="px-4 py-3">
                  <p className="text-xs text-muted-foreground">{tx('Protokoll-Titel')}</p>
                  <p className="text-sm font-medium">{protokollTitel || '—'}</p>
                </div>

                {/* Erstellungsdatum */}
                <div className="px-4 py-3">
                  <p className="text-xs text-muted-foreground">{tx('Erstellungsdatum')}</p>
                  <p className="text-sm font-medium">{erstellungsdatum || '—'}</p>
                </div>

                {/* Protokollführer */}
                <div className="px-4 py-3 flex items-start gap-3">
                  <IconUser size={16} className="text-muted-foreground shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{tx('Protokollführer/in')}</p>
                    <p className="text-sm font-medium">
                      {protokollfuehrerIdKey && protokollfuehrerIdKey !== 'none'
                        ? getMitgliedName(protokollfuehrerIdKey)
                        : tx('Nicht angegeben')}
                    </p>
                  </div>
                </div>

                {/* Status */}
                <div className="px-4 py-3">
                  <p className="text-xs text-muted-foreground">{tx('Status')}</p>
                  <StatusBadge
                    statusKey={protokollstatusKey !== 'none' ? protokollstatusKey : undefined}
                    label={
                      PROTOKOLLSTATUS_OPTIONS.find((o) => o.key === protokollstatusKey)?.label
                    }
                  />
                </div>

                {/* Protokolltext-Vorschau */}
                {protokolltext && (
                  <div className="px-4 py-3">
                    <p className="text-xs text-muted-foreground">{tx('Protokolltext')}</p>
                    <p className="text-sm line-clamp-3 text-muted-foreground mt-0.5">
                      {protokolltext}
                    </p>
                  </div>
                )}
              </div>

              {/* Fehler-Anzeige */}
              {saveError && (
                <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 flex items-start gap-2">
                  <IconAlertCircle size={16} className="text-destructive shrink-0 mt-0.5" />
                  <p className="text-sm text-destructive">{saveError}</p>
                </div>
              )}

              {/* Navigation */}
              <div className="flex gap-3 flex-wrap">
                <Button variant="outline" onClick={() => setStep(2)} disabled={saving}>
                  {tx('Zurück')}
                </Button>
                <Button onClick={handleSave} disabled={saving}>
                  {saving ? tx('Wird gespeichert …') : tx('Protokoll speichern')}
                </Button>
              </div>
            </div>
          )
        ) : (
          <div className="text-center py-12 space-y-3">
            <p className="text-sm text-muted-foreground">
              {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
            </p>
            <Button variant="outline" onClick={() => setStep(1)}>
              {tx('Neu starten')}
            </Button>
          </div>
        )
      )}
    </IntentWizardShell>
  );
}
