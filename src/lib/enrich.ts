import type { EnrichedAnmeldungen, EnrichedFeedback, EnrichedNotizen, EnrichedProtokolle, EnrichedSitzungen } from '@/types/enriched';
import type { Anmeldungen, Feedback, Mitglieder, Notizen, Protokolle, Sitzungen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface SitzungenMaps {
  mitgliederMap: Map<string, Mitglieder>;
}

export function enrichSitzungen(
  sitzungen: Sitzungen[],
  maps: SitzungenMaps
): EnrichedSitzungen[] {
  return sitzungen.map(r => ({
    ...r,
    eingeladene_mitgliederName: resolveDisplay(r.fields.eingeladene_mitglieder, maps.mitgliederMap, 'vorname', 'nachname'),
  }));
}

interface AnmeldungenMaps {
  sitzungenMap: Map<string, Sitzungen>;
}

export function enrichAnmeldungen(
  anmeldungen: Anmeldungen[],
  maps: AnmeldungenMaps
): EnrichedAnmeldungen[] {
  return anmeldungen.map(r => ({
    ...r,
    sitzungName: resolveDisplay(r.fields.sitzung, maps.sitzungenMap, 'titel'),
  }));
}

interface ProtokolleMaps {
  sitzungenMap: Map<string, Sitzungen>;
  mitgliederMap: Map<string, Mitglieder>;
}

export function enrichProtokolle(
  protokolle: Protokolle[],
  maps: ProtokolleMaps
): EnrichedProtokolle[] {
  return protokolle.map(r => ({
    ...r,
    sitzungName: resolveDisplay(r.fields.sitzung, maps.sitzungenMap, 'titel'),
    protokollfuehrerName: resolveDisplay(r.fields.protokollfuehrer, maps.mitgliederMap, 'vorname', 'nachname'),
  }));
}

interface FeedbackMaps {
  sitzungenMap: Map<string, Sitzungen>;
}

export function enrichFeedback(
  feedback: Feedback[],
  maps: FeedbackMaps
): EnrichedFeedback[] {
  return feedback.map(r => ({
    ...r,
    sitzungName: resolveDisplay(r.fields.sitzung, maps.sitzungenMap, 'titel'),
  }));
}

interface NotizenMaps {
  sitzungenMap: Map<string, Sitzungen>;
  mitgliederMap: Map<string, Mitglieder>;
  protokolleMap: Map<string, Protokolle>;
}

export function enrichNotizen(
  notizen: Notizen[],
  maps: NotizenMaps
): EnrichedNotizen[] {
  return notizen.map(r => ({
    ...r,
    sitzungName: resolveDisplay(r.fields.sitzung, maps.sitzungenMap, 'titel'),
    mitgliedName: resolveDisplay(r.fields.mitglied, maps.mitgliederMap, 'vorname', 'nachname'),
    protokollName: resolveDisplay(r.fields.protokoll, maps.protokolleMap, 'protokoll_titel'),
  }));
}
