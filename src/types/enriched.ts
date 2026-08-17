import type { Anmeldungen, Feedback, Notizen, Protokolle, Sitzungen } from './app';

export type EnrichedSitzungen = Sitzungen & {
  eingeladene_mitgliederName: string;
};

export type EnrichedAnmeldungen = Anmeldungen & {
  sitzungName: string;
};

export type EnrichedProtokolle = Protokolle & {
  sitzungName: string;
  protokollfuehrerName: string;
};

export type EnrichedFeedback = Feedback & {
  sitzungName: string;
};

export type EnrichedNotizen = Notizen & {
  sitzungName: string;
  mitgliedName: string;
  protokollName: string;
};
