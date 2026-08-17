/**
 * Einladung versenden — 3-Schritt-Wizard.
 * Schritt 1: Sitzung wählen (nur geplante, noch nicht versandte Sitzungen)
 * Schritt 2: Einladung prüfen (Einlade-Link, eingeladene Mitglieder, Hinweis)
 * Schritt 3: Versand bestätigen (versanddatum + einladung_versandt → API-Update)
 * Reads: sitzungen, mitglieder. Writes: sitzungen (updateSitzungenEntry).
 * Composes: IntentWizardShell, EntitySelectStep.
 */

import { useState } from 'react';
import { format } from 'date-fns';
import { IconMailForward, IconCalendarEvent, IconMapPin, IconLink, IconUsers, IconCheck, IconAlertCircle, IconClipboardList } from '@tabler/icons-react';
import { IntentWizardShell } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { useDashboardData } from '@/hooks/useDashboardData';
import { LivingAppsService } from '@/services/livingAppsService';
import { tx } from '@/i18n';
import { formatDate } from '@/lib/formatters';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Sitzungen, Mitglieder } from '@/types/app';

export default function EinladungVersendenPage() {
  const { sitzungen, mitglieder, loading, error, fetchAll } = useDashboardData();

  const [step, setStep] = useState(1);
  const [selectedSitzung, setSelectedSitzung] = useState<Sitzungen | null>(null);
  const [versanddatum, setVersanddatum] = useState<string>(
    format(new Date(), "yyyy-MM-dd'T'HH:mm")
  );
  const [einladungVersandt, setEinladungVersandt] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Nur geplante Sitzungen ohne versandten Einladungslink
  const eligibleSitzungen = sitzungen.filter(
    s =>
      s.fields.sitzungsstatus?.key === 'geplant' &&
      !s.fields.einladung_versandt
  );

  // Mitglieder-Map für Anzeige
  const mitgliederById = new Map<string, Mitglieder>(
    mitglieder.map(m => [m.record_id, m])
  );

  // Eingeladene Mitglieder aus den URLs auflösen
  const resolveEingeladeneMitglieder = (urls: string[] | undefined): Mitglieder[] => {
    if (!urls || urls.length === 0) return [];
    return urls.flatMap(url => {
      const parts = url.split('/');
      const id = parts[parts.length - 1];
      const m = mitgliederById.get(id);
      return m ? [m] : [];
    });
  };

  const handleSitzungSelect = (id: string) => {
    const sitzung = sitzungen.find(s => s.record_id === id);
    if (sitzung) {
      setSelectedSitzung(sitzung);
      setStep(2);
    }
  };

  const handleVersandBestaetigen = async () => {
    if (!selectedSitzung) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await LivingAppsService.updateSitzungenEntry(selectedSitzung.record_id, {
        einladung_versandt: einladungVersandt,
        versanddatum: versanddatum,
      });
      await fetchAll();
      setSuccess(true);
    } catch (e) {
      setSubmitError(tx('Fehler beim Speichern. Bitte erneut versuchen.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSelectedSitzung(null);
    setStep(1);
    setVersanddatum(format(new Date(), "yyyy-MM-dd'T'HH:mm"));
    setEinladungVersandt(true);
    setSubmitError(null);
    setSuccess(false);
  };

  return (
    <IntentWizardShell
      title={tx('Einladung versenden')}
      subtitle={tx('Sitzungseinladung in drei Schritten versenden')}
      steps={[
        { label: tx('Sitzung wählen') },
        { label: tx('Einladung prüfen') },
        { label: tx('Versand bestätigen') },
      ]}
      currentStep={step}
      onStepChange={setStep}
      loading={loading}
      error={error}
      onRetry={fetchAll}
    >
      {/* Schritt 1: Sitzung wählen */}
      {step === 1 && (
        <EntitySelectStep
          items={eligibleSitzungen.map(s => ({
            id: s.record_id,
            title: s.fields.titel ?? tx('(Ohne Titel)'),
            subtitle: [
              s.fields.datum_uhrzeit ? formatDate(s.fields.datum_uhrzeit) : null,
              s.fields.ort ?? null,
            ]
              .filter(Boolean)
              .join(' · '),
            status: s.fields.sitzungstyp
              ? { key: s.fields.sitzungstyp.key, label: s.fields.sitzungstyp.label }
              : undefined,
            icon: <IconCalendarEvent size={20} className="text-primary" />,
          }))}
          onSelect={handleSitzungSelect}
          searchPlaceholder={tx('Sitzung suchen …')}
          emptyText={tx('Keine geplanten Sitzungen ohne Einladungsversand gefunden.')}
          emptyIcon={<IconMailForward size={40} className="text-muted-foreground" />}
        />
      )}

      {/* Schritt 2: Einladung prüfen */}
      {step === 2 && (
        selectedSitzung ? (
          <div className="space-y-6">
            {/* Sitzungsübersicht */}
            <div className="rounded-2xl border bg-card p-5 space-y-4">
              <h2 className="font-semibold text-foreground text-base">
                {selectedSitzung.fields.titel ?? tx('(Ohne Titel)')}
              </h2>

              <div className="grid gap-3 sm:grid-cols-2">
                {selectedSitzung.fields.datum_uhrzeit && (
                  <div className="flex items-start gap-2 text-sm text-muted-foreground">
                    <IconCalendarEvent size={16} className="shrink-0 mt-0.5 text-primary" />
                    <span>{formatDate(selectedSitzung.fields.datum_uhrzeit)}</span>
                  </div>
                )}
                {selectedSitzung.fields.ort && (
                  <div className="flex items-start gap-2 text-sm text-muted-foreground">
                    <IconMapPin size={16} className="shrink-0 mt-0.5 text-primary" />
                    <span>{selectedSitzung.fields.ort}</span>
                  </div>
                )}
              </div>

              {selectedSitzung.fields.beschreibung && (
                <div className="text-sm text-muted-foreground border-t pt-3">
                  <p className="font-medium text-foreground mb-1">{tx('Beschreibung')}</p>
                  <p className="whitespace-pre-wrap">{selectedSitzung.fields.beschreibung}</p>
                </div>
              )}

              {selectedSitzung.fields.tagesordnungspunkte && (
                <div className="text-sm border-t pt-3">
                  <div className="flex items-center gap-2 mb-1">
                    <IconClipboardList size={15} className="text-primary shrink-0" />
                    <p className="font-medium text-foreground">{tx('Tagesordnungspunkte')}</p>
                  </div>
                  <p className="whitespace-pre-wrap text-muted-foreground">
                    {selectedSitzung.fields.tagesordnungspunkte}
                  </p>
                </div>
              )}
            </div>

            {/* Einlade-Link */}
            <div className="rounded-2xl border bg-card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <IconLink size={16} className="text-primary shrink-0" />
                <h3 className="font-semibold text-foreground text-sm">{tx('Einlade-Link')}</h3>
              </div>

              {selectedSitzung.fields.einlade_link ? (
                <div className="space-y-2">
                  <div className="rounded-lg bg-secondary px-3 py-2 text-sm font-mono break-all text-foreground select-all">
                    {selectedSitzung.fields.einlade_link}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {tx('Dieser Link kann per E-Mail an die Mitglieder verschickt werden. Über diesen Link können sich Teilnehmende zur Sitzung anmelden.')}
                  </p>
                </div>
              ) : (
                <div className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2">
                  <IconAlertCircle size={16} className="shrink-0 mt-0.5 text-destructive" />
                  <p className="text-sm text-destructive">
                    {tx('Kein Einlade-Link hinterlegt. Bitte trage den Einlade-Link zuerst auf der Sitzungs-Seite ein.')}
                  </p>
                </div>
              )}
            </div>

            {/* Eingeladene Mitglieder */}
            <div className="rounded-2xl border bg-card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <IconUsers size={16} className="text-primary shrink-0" />
                <h3 className="font-semibold text-foreground text-sm">{tx('Eingeladene Mitglieder')}</h3>
              </div>

              {(() => {
                const eingeladene = resolveEingeladeneMitglieder(
                  selectedSitzung.fields.eingeladene_mitglieder
                );
                if (eingeladene.length === 0) {
                  return (
                    <p className="text-sm text-muted-foreground">
                      {tx('Keine Mitglieder eingetragen. Du kannst Mitglieder über die Sitzungs-Seite hinzufügen.')}
                    </p>
                  );
                }
                return (
                  <ul className="divide-y">
                    {eingeladene.map(m => (
                      <li key={m.record_id} className="flex items-center gap-2 py-2 text-sm">
                        <span className="font-medium text-foreground">
                          {[m.fields.vorname, m.fields.nachname].filter(Boolean).join(' ') || tx('(Unbekannt)')}
                        </span>
                        {m.fields.rolle && (
                          <span className="text-xs text-muted-foreground">
                            · {m.fields.rolle.label}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                );
              })()}
            </div>

            {/* Weiter-Button */}
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setStep(1)}>
                {tx('Zurück')}
              </Button>
              <Button
                disabled={!selectedSitzung.fields.einlade_link}
                onClick={() => setStep(3)}
              >
                {tx('Weiter zu Schritt 3')}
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

      {/* Schritt 3: Versand bestätigen */}
      {step === 3 && (
        selectedSitzung ? (
          success ? (
            /* Erfolgs-Ansicht */
            <div className="flex flex-col items-center justify-center py-16 space-y-6 text-center">
              <div className="rounded-full bg-emerald-100 p-4">
                <IconCheck size={40} className="text-emerald-600" />
              </div>
              <div className="space-y-2">
                <h2 className="font-semibold text-foreground text-lg">
                  {tx('Einladung als versendet markiert!')}
                </h2>
                <p className="text-sm text-muted-foreground max-w-sm">
                  {tx('Die Sitzung wurde erfolgreich aktualisiert. Der Versand wurde eingetragen.')}
                </p>
              </div>
              {selectedSitzung.fields.einlade_link && (
                <div className="w-full max-w-md rounded-2xl border bg-card p-4 space-y-2 text-left">
                  <div className="flex items-center gap-2">
                    <IconLink size={15} className="text-primary shrink-0" />
                    <p className="text-sm font-medium text-foreground">{tx('Einlade-Link')}</p>
                  </div>
                  <p className="text-sm font-mono break-all text-muted-foreground select-all">
                    {selectedSitzung.fields.einlade_link}
                  </p>
                </div>
              )}
              <div className="flex flex-wrap gap-3 justify-center">
                <Button onClick={handleReset}>
                  {tx('Weitere Einladung versenden')}
                </Button>
                <a href="#/">
                  <Button variant="outline">{tx('Zurück zum Dashboard')}</Button>
                </a>
              </div>
            </div>
          ) : (
            /* Bestätigungs-Formular */
            <div className="space-y-6">
              {/* Sitzungs-Zusammenfassung */}
              <div className="rounded-2xl border bg-secondary/40 p-4">
                <p className="text-xs text-muted-foreground mb-1">{tx('Ausgewählte Sitzung')}</p>
                <p className="font-semibold text-foreground">
                  {selectedSitzung.fields.titel ?? tx('(Ohne Titel)')}
                </p>
                {selectedSitzung.fields.datum_uhrzeit && (
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {formatDate(selectedSitzung.fields.datum_uhrzeit)}
                  </p>
                )}
              </div>

              {/* Formular */}
              <div className="rounded-2xl border bg-card p-5 space-y-5">
                <h2 className="font-semibold text-foreground text-base">
                  {tx('Versand bestätigen')}
                </h2>

                <div className="space-y-2">
                  <Label htmlFor="versanddatum">{tx('Versanddatum und Uhrzeit')}</Label>
                  <Input
                    id="versanddatum"
                    type="datetime-local"
                    value={versanddatum}
                    onChange={e => setVersanddatum(e.target.value)}
                    className="w-full"
                  />
                  <p className="text-xs text-muted-foreground">
                    {tx('Zeitpunkt, zu dem die Einladung versendet wurde.')}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <Checkbox
                    id="einladung_versandt"
                    checked={einladungVersandt}
                    onCheckedChange={checked => setEinladungVersandt(checked === true)}
                  />
                  <Label htmlFor="einladung_versandt" className="cursor-pointer">
                    {tx('Einladung als versendet markieren')}
                  </Label>
                </div>
              </div>

              {submitError && (
                <div className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2">
                  <IconAlertCircle size={16} className="shrink-0 mt-0.5 text-destructive" />
                  <p className="text-sm text-destructive">{submitError}</p>
                </div>
              )}

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setStep(2)} disabled={submitting}>
                  {tx('Zurück')}
                </Button>
                <Button
                  onClick={handleVersandBestaetigen}
                  disabled={submitting || !versanddatum}
                >
                  <IconMailForward size={16} className="shrink-0 mr-1.5" />
                  {submitting ? tx('Wird gespeichert …') : tx('Versand bestätigen')}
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
