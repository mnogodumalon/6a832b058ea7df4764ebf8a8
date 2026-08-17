import { useDashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { DashboardSkeleton, DashboardError } from '@/components/DashboardStates';
import { DashboardGrid } from '@/components/DashboardGrid';
import { WorkList } from '@/components/WorkList';
import { HeroBanner } from '@/components/HeroBanner';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { CalendarWidget } from '@/components/widgets/CalendarWidget';
import type { CalendarEvent } from '@/components/widgets/CalendarWidget';
import { tx, appLabel } from '@/i18n';
import { dateFnsLocale } from '@/i18n';
import { useClock, gruss, namen, undoToast } from '@/lib/polish';
import { format, parseISO, isAfter, isBefore, isToday, startOfDay, addDays } from 'date-fns';
import { formatDate, formatDateTime, lookupKey } from '@/lib/formatters';
import { LivingAppsService } from '@/services/livingAppsService';
import { lookupOption } from '@/types/app';
import {
  IconCalendar,
  IconUsers,
  IconClipboard,
  IconMailFast,
  IconAlertCircle,
  IconPlus,
} from '@tabler/icons-react';
import { useState, useMemo } from 'react';

export default function DashboardOverview() {
  const data = useDashboardData();
  const {
    mitglieder, sitzungen, anmeldungen, protokolle,
    setSitzungen, setProtokolle,
    loading, error, fetchAll,
  } = data;

  const crud = useEntityCrud(data, {
    footer: (top) => {
      if (top.type === 'protokolle') {
        const proto = protokolle.find(p => p.record_id === top.record.record_id);
        const status = lookupKey(proto?.fields.protokollstatus);
        if (status === 'entwurf') {
          return {
            label: tx('Zur Freigabe senden'),
            onClick: () => {
              const snapshot = [...protokolle];
              const updated = protokolle.map(p =>
                p.record_id === top.record.record_id
                  ? { ...p, fields: { ...p.fields, protokollstatus: lookupOption('protokolle', 'protokollstatus', 'zur_freigabe') } }
                  : p
              );
              setProtokolle(updated);
              LivingAppsService.updateProtokolleEntry(top.record.record_id, { protokollstatus: 'zur_freigabe' })
                .catch(() => { setProtokolle(snapshot); fetchAll(); });
              undoToast(tx('Protokoll zur Freigabe eingereicht'), () => {
                setProtokolle(snapshot);
                LivingAppsService.updateProtokolleEntry(top.record.record_id, { protokollstatus: 'entwurf' })
                  .catch(() => fetchAll());
              });
            },
          };
        }
        if (status === 'zur_freigabe') {
          return {
            label: tx('Protokoll freigeben'),
            onClick: () => {
              const snapshot = [...protokolle];
              const updated = protokolle.map(p =>
                p.record_id === top.record.record_id
                  ? { ...p, fields: { ...p.fields, protokollstatus: lookupOption('protokolle', 'protokollstatus', 'freigegeben') } }
                  : p
              );
              setProtokolle(updated);
              LivingAppsService.updateProtokolleEntry(top.record.record_id, { protokollstatus: 'freigegeben' })
                .catch(() => { setProtokolle(snapshot); fetchAll(); });
              undoToast(tx('Protokoll freigegeben'), () => {
                setProtokolle(snapshot);
                LivingAppsService.updateProtokolleEntry(top.record.record_id, { protokollstatus: 'zur_freigabe' })
                  .catch(() => fetchAll());
              });
            },
          };
        }
      }
      if (top.type === 'sitzungen') {
        const sitz = sitzungen.find(s => s.record_id === top.record.record_id);
        if (!sitz?.fields.einladung_versandt) {
          return {
            label: tx('Einladung als versandt markieren'),
            onClick: () => markEinladungVersandt(sitz!.record_id),
          };
        }
      }
      return undefined;
    },
  });

  const clock = useClock();

  const [filterStatus, setFilterStatus] = useState<string | null>(null);

  const enrichedSitzungen = crud.enriched.sitzungen;
  const enrichedProtokolle = crud.enriched.protokolle;

  // ── ALL hooks above early returns ──
  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  // ── Plain derivations only below ──

  const today = format(clock, 'yyyy-MM-dd');
  const nowStr = format(clock, "yyyy-MM-dd'T'HH:mm");

  const aktiveMitglieder = mitglieder.filter(m => lookupKey(m.fields.status) === 'aktiv');

  // Upcoming sessions (from today)
  const kommendeSitzungen = sitzungen
    .filter(s => s.fields.datum_uhrzeit && s.fields.datum_uhrzeit >= today)
    .sort((a, b) => (a.fields.datum_uhrzeit ?? '').localeCompare(b.fields.datum_uhrzeit ?? ''));

  // Sessions missing invitation
  const ohneEinladung = kommendeSitzungen.filter(
    s => !s.fields.einladung_versandt && lookupKey(s.fields.sitzungsstatus) === 'geplant'
  );

  // Protocols awaiting action
  const protokolleZurFreigabe = protokolle.filter(
    p => lookupKey(p.fields.protokollstatus) === 'zur_freigabe'
  );
  const protokolleEntwurf = protokolle.filter(
    p => lookupKey(p.fields.protokollstatus) === 'entwurf'
  );

  // Total anmeldungen for upcoming sessions
  const kommendeSitzungIds = new Set(kommendeSitzungen.map(s => s.record_id));

  // Count registrations for upcoming sessions
  const anmeldungenKommend = anmeldungen.filter(a => {
    const sitzId = a.fields.sitzung ? a.fields.sitzung.match(/([a-f0-9]{24})$/i)?.[1] : null;
    return sitzId && kommendeSitzungIds.has(sitzId);
  });

  // Context greeting line
  const naechsteSitzung = kommendeSitzungen[0];
  let contextLine = '';
  if (naechsteSitzung) {
    const nameStr = naechsteSitzung.fields.titel ?? tx('Sitzung');
    const dateStr = formatDateTime(naechsteSitzung.fields.datum_uhrzeit);
    contextLine = tx`Nächste Sitzung: ${nameStr} am ${dateStr}`;
  } else {
    contextLine = tx('Keine anstehenden Sitzungen geplant.');
  }

  // Calendar events from Sitzungen
  const calendarEvents: CalendarEvent[] = enrichedSitzungen
    .filter(s => s.fields.datum_uhrzeit)
    .map(s => {
      const statusKey = lookupKey(s.fields.sitzungsstatus) ?? 'geplant';
      const tone =
        statusKey === 'abgesagt' ? 'destructive' as const :
        statusKey === 'verschoben' ? 'warning' as const :
        statusKey === 'durchgefuehrt' ? 'success' as const :
        'primary' as const;
      return {
        id: `sitzung:${s.record_id}`,
        start: s.fields.datum_uhrzeit!,
        end: s.fields.ende_uhrzeit,
        title: s.fields.titel ?? tx('Sitzung'),
        subtitle: s.fields.ort ?? s.fields.sitzungstyp?.label,
        tone,
        allDay: false,
      };
    });

  // Mark invitation as sent
  function markEinladungVersandt(recordId: string) {
    const snapshot = [...sitzungen];
    const updated = sitzungen.map(s =>
      s.record_id === recordId
        ? { ...s, fields: { ...s.fields, einladung_versandt: true, versanddatum: nowStr } }
        : s
    );
    setSitzungen(updated);
    LivingAppsService.updateSitzungenEntry(recordId, {
      einladung_versandt: true,
      versanddatum: nowStr,
    }).catch(() => { setSitzungen(snapshot); fetchAll(); });
    const sitz = sitzungen.find(s => s.record_id === recordId);
    undoToast(tx`${sitz?.fields.titel ?? tx('Sitzung')} — Einladung als versandt markiert`, () => {
      setSitzungen(snapshot);
      LivingAppsService.updateSitzungenEntry(recordId, { einladung_versandt: false, versanddatum: undefined })
        .catch(() => fetchAll());
    });
  }

  // Aside: upcoming sessions needing action
  const asideItems = kommendeSitzungen.slice(0, 8).map(s => {
    const statusKey = lookupKey(s.fields.sitzungsstatus) ?? 'geplant';
    const missing = !s.fields.einladung_versandt && statusKey === 'geplant';
    return {
      id: s.record_id,
      title: s.fields.titel ?? tx('Sitzung'),
      secondLine: (
        <span className="flex gap-1 flex-wrap">
          <span className={missing ? 'font-medium text-amber-600' : 'font-medium text-emerald-600'}>
            {missing ? tx('Einladung ausstehend') : tx('Einladung versandt')}
          </span>
          <span className="text-muted-foreground">· {formatDateTime(s.fields.datum_uhrzeit)}</span>
        </span>
      ),
      action: missing ? {
        label: tx('✓ Versandt'),
        onClick: () => markEinladungVersandt(s.record_id),
      } : undefined,
    };
  });

  // Aside: protocols needing approval
  const protokollItems = [...protokolleZurFreigabe, ...protokolleEntwurf].slice(0, 6).map(p => {
    const enriched = enrichedProtokolle.find(ep => ep.record_id === p.record_id);
    const status = lookupKey(p.fields.protokollstatus) ?? 'entwurf';
    return {
      id: p.record_id,
      title: p.fields.protokoll_titel ?? tx('Protokoll'),
      secondLine: (
        <span className="flex gap-1 flex-wrap">
          <span className={status === 'zur_freigabe' ? 'font-medium text-amber-600' : 'font-medium text-muted-foreground'}>
            {status === 'zur_freigabe' ? tx('Zur Freigabe') : tx('Entwurf')}
          </span>
          {enriched?.sitzungName && (
            <span className="text-muted-foreground">· {enriched.sitzungName}</span>
          )}
        </span>
      ),
      action: status === 'zur_freigabe' ? {
        label: tx('✓ Freigeben'),
        onClick: () => {
          const snapshot = [...protokolle];
          const updated = protokolle.map(pr =>
            pr.record_id === p.record_id
              ? { ...pr, fields: { ...pr.fields, protokollstatus: lookupOption('protokolle', 'protokollstatus', 'freigegeben') } }
              : pr
          );
          setProtokolle(updated);
          LivingAppsService.updateProtokolleEntry(p.record_id, { protokollstatus: 'freigegeben' })
            .catch(() => { setProtokolle(snapshot); fetchAll(); });
          undoToast(tx('Protokoll freigegeben'), () => {
            setProtokolle(snapshot);
            LivingAppsService.updateProtokolleEntry(p.record_id, { protokollstatus: 'zur_freigabe' })
              .catch(() => fetchAll());
          });
        },
      } : {
        label: tx('Zur Freigabe'),
        onClick: () => {
          const snapshot = [...protokolle];
          const updated = protokolle.map(pr =>
            pr.record_id === p.record_id
              ? { ...pr, fields: { ...pr.fields, protokollstatus: lookupOption('protokolle', 'protokollstatus', 'zur_freigabe') } }
              : pr
          );
          setProtokolle(updated);
          LivingAppsService.updateProtokolleEntry(p.record_id, { protokollstatus: 'zur_freigabe' })
            .catch(() => { setProtokolle(snapshot); fetchAll(); });
          undoToast(tx('Protokoll zur Freigabe eingereicht'), () => {
            setProtokolle(snapshot);
            LivingAppsService.updateProtokolleEntry(p.record_id, { protokollstatus: 'entwurf' })
              .catch(() => fetchAll());
          });
        },
      },
    };
  });

  // Hero: sessions missing invitation dispatch
  const hero = ohneEinladung.length > 0 ? (
    <HeroBanner
      icon={<IconMailFast size={18} />}
      action={{
        label: tx('Einladung als versandt markieren'),
        onClick: () => markEinladungVersandt(ohneEinladung[0].record_id),
      }}
    >
      <b>{namen(ohneEinladung.map(s => s.fields.titel ?? ''))}</b>{' '}
      {ohneEinladung.length === 1
        ? tx`— Einladungsmail noch nicht versandt.`
        : tx`— Einladungen noch nicht versandt.`}
    </HeroBanner>
  ) : undefined;

  const filteredCalEvents = filterStatus
    ? calendarEvents.filter(ev => {
        const sitzId = ev.id.split(':')[1];
        const s = sitzungen.find(x => x.record_id === sitzId);
        return lookupKey(s?.fields.sitzungsstatus) === filterStatus;
      })
    : calendarEvents;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold text-foreground">{gruss(clock)}</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">{contextLine}</p>
        </div>
        <button
          onClick={() => crud.sitzungen.openCreate({ sitzungsstatus: 'geplant' })}
          className="shrink-0 flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <IconPlus size={16} className="shrink-0" />
          <span className="hidden sm:inline">{tx('Neue Sitzung')}</span>
        </button>
      </div>

      <DashboardGrid
        variant="wide"
        hero={hero}
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Kommende Sitzungen')}
              value={kommendeSitzungen.length}
              icon={<IconCalendar size={16} className="shrink-0" />}
              tone="primary"
              onClick={() => setFilterStatus(f => f === 'geplant' ? null : 'geplant')}
              active={filterStatus === 'geplant'}
            />
            <StatStripItem
              title={tx('Aktive Mitglieder')}
              value={aktiveMitglieder.length}
              icon={<IconUsers size={16} className="shrink-0" />}
              tone="default"
              onClick={() => crud.mitglieder.openCreate({ status: 'aktiv' })}
            />
            <StatStripItem
              title={tx('Anmeldungen (ausstehend)')}
              value={anmeldungenKommend.length}
              icon={<IconUsers size={16} className="shrink-0" />}
              tone={anmeldungenKommend.length > 0 ? 'success' : 'default'}
            />
            <StatStripItem
              title={tx('Protokolle zur Freigabe')}
              value={protokolleZurFreigabe.length}
              icon={<IconClipboard size={16} className="shrink-0" />}
              tone={protokolleZurFreigabe.length > 0 ? 'warning' : 'default'}
              onClick={() => setFilterStatus(f => f === 'durchgefuehrt' ? null : 'durchgefuehrt')}
              active={filterStatus === 'durchgefuehrt'}
            />
            <StatStripItem
              title={tx('Einladungen ausstehend')}
              value={ohneEinladung.length}
              icon={<IconMailFast size={16} className="shrink-0" />}
              tone={ohneEinladung.length > 0 ? 'destructive' : 'default'}
            />
          </StatStrip>
        }
        primary={
          <CalendarWidget
            events={filteredCalEvents}
            defaultView="week"
            locale={dateFnsLocale()}
            dayStartHour={7}
            dayEndHour={22}
            onEventClick={(ev) => {
              const sitzId = ev.id.split(':')[1];
              const s = sitzungen.find(x => x.record_id === sitzId);
              if (s) crud.sitzungen.openDetail(s);
            }}
            onRangeCreate={(start, end) => {
              crud.sitzungen.openCreate({
                datum_uhrzeit: format(start, "yyyy-MM-dd'T'HH:mm"),
                ende_uhrzeit: format(end, "yyyy-MM-dd'T'HH:mm"),
                sitzungsstatus: 'geplant',
              });
            }}
            onEventDrop={async (eventId, newStart, newEnd) => {
              const sitzId = eventId.split(':')[1];
              const snapshot = [...sitzungen];
              const updated = sitzungen.map(s =>
                s.record_id === sitzId
                  ? { ...s, fields: { ...s.fields, datum_uhrzeit: newStart, ...(newEnd ? { ende_uhrzeit: newEnd } : {}) } }
                  : s
              );
              setSitzungen(updated);
              try {
                await LivingAppsService.updateSitzungenEntry(sitzId, {
                  datum_uhrzeit: newStart,
                  ...(newEnd ? { ende_uhrzeit: newEnd } : {}),
                });
                const sitz = sitzungen.find(s => s.record_id === sitzId);
                undoToast(tx`${sitz?.fields.titel ?? tx('Sitzung')} — verschoben`, () => {
                  setSitzungen(snapshot);
                  const orig = snapshot.find(s => s.record_id === sitzId);
                  if (orig) LivingAppsService.updateSitzungenEntry(sitzId, {
                    datum_uhrzeit: orig.fields.datum_uhrzeit,
                    ende_uhrzeit: orig.fields.ende_uhrzeit,
                  }).catch(() => fetchAll());
                });
              } catch {
                setSitzungen(snapshot);
                fetchAll();
              }
            }}
            onEventResize={async (eventId, newStart, newEnd) => {
              const sitzId = eventId.split(':')[1];
              const snapshot = [...sitzungen];
              const updated = sitzungen.map(s =>
                s.record_id === sitzId
                  ? { ...s, fields: { ...s.fields, datum_uhrzeit: newStart, ende_uhrzeit: newEnd } }
                  : s
              );
              setSitzungen(updated);
              try {
                await LivingAppsService.updateSitzungenEntry(sitzId, {
                  datum_uhrzeit: newStart,
                  ende_uhrzeit: newEnd,
                });
                undoToast(tx('Sitzungszeit aktualisiert'), () => {
                  setSitzungen(snapshot);
                  const orig = snapshot.find(s => s.record_id === sitzId);
                  if (orig) LivingAppsService.updateSitzungenEntry(sitzId, {
                    datum_uhrzeit: orig.fields.datum_uhrzeit,
                    ende_uhrzeit: orig.fields.ende_uhrzeit,
                  }).catch(() => fetchAll());
                });
              } catch {
                setSitzungen(snapshot);
                fetchAll();
              }
            }}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Anstehende Sitzungen')}
              items={asideItems}
              onItemClick={(id) => {
                const s = sitzungen.find(x => x.record_id === id);
                if (s) crud.sitzungen.openDetail(s);
              }}
              empty={{
                text: tx('Keine anstehenden Sitzungen — neue Sitzung planen?'),
                action: {
                  label: tx('Sitzung planen'),
                  onClick: () => crud.sitzungen.openCreate({ sitzungsstatus: 'geplant' }),
                },
              }}
            />
            <WorkList
              title={tx('Protokolle — Ausstehend')}
              items={protokollItems}
              onItemClick={(id) => {
                const p = protokolle.find(x => x.record_id === id);
                if (p) crud.protokolle.openDetail(p);
              }}
              empty={{
                text: tx('Alle Protokolle sind freigegeben.'),
                action: {
                  label: tx('Protokoll erstellen'),
                  onClick: () => crud.protokolle.openCreate({}),
                },
              }}
            />
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
