import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Mitglieder {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    email?: string;
    telefon?: string;
    rolle?: LookupValue;
    abteilung?: string;
    eintrittsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    status?: LookupValue;
    profilbild?: string;
    anmerkungen?: string;
  };
}

export interface Sitzungen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    titel?: string;
    sitzungstyp?: LookupValue;
    datum_uhrzeit?: string; // Format: YYYY-MM-DD oder ISO String
    ende_uhrzeit?: string; // Format: YYYY-MM-DD oder ISO String
    ort?: string;
    online_link?: string;
    einlade_link?: string;
    beschreibung?: string;
    tagesordnungspunkte?: string;
    eingeladene_mitglieder?: string[];
    sitzungsstatus?: LookupValue;
    einladung_versandt?: boolean;
    versanddatum?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export interface Anmeldungen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    sitzung?: string; // applookup -> URL zu 'Sitzungen' Record
    vorname?: string;
    nachname?: string;
    email?: string;
    organisation?: string;
    teilnahmeart?: LookupValue;
    anmerkungen?: string;
    anmeldezeitpunkt?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export interface Protokolle {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    protokoll_titel?: string;
    sitzung?: string; // applookup -> URL zu 'Sitzungen' Record
    erstellungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    protokollfuehrer?: string; // applookup -> URL zu 'Mitglieder' Record
    protokolltext?: string;
    beschluesse?: string;
    massnahmen?: string;
    anhang?: string;
    protokollstatus?: LookupValue;
  };
}

export interface Feedback {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    sitzung?: string; // applookup -> URL zu 'Sitzungen' Record
    thema?: string;
    vorname?: string;
    nachname?: string;
    email?: string;
    bewertung?: LookupValue;
    feedback_text?: string;
    feedback_datum?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export interface Notizen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    notiz_titel?: string;
    notiz_text?: string;
    kategorie?: LookupValue;
    sitzung?: string; // applookup -> URL zu 'Sitzungen' Record
    mitglied?: string; // applookup -> URL zu 'Mitglieder' Record
    protokoll?: string; // applookup -> URL zu 'Protokolle' Record
    erstellt_vorname?: string;
    erstellt_nachname?: string;
    notiz_datum?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export const APP_IDS = {
  MITGLIEDER: '6a832ad1d0cbaf8b15f5b38c',
  SITZUNGEN: '6a832ad614722243390bf411',
  ANMELDUNGEN: '6a832ad7a0b4f0197fdf88ce',
  PROTOKOLLE: '6a832ad827b0a1a2208b8826',
  FEEDBACK: '6a832ad8d33ad8136741c35d',
  NOTIZEN: '6a832ad9f8bfa3279ccdb8fe',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'mitglieder': {
    rolle: [{ key: "vorsitzende", get label() { return lookupLabel('mitglieder', 'rolle', "vorsitzende") ?? "Vorsitzende/r"; } }, { key: "stellvertretung", get label() { return lookupLabel('mitglieder', 'rolle', "stellvertretung") ?? "Stellvertretende/r Vorsitzende/r"; } }, { key: "schriftfuehrer", get label() { return lookupLabel('mitglieder', 'rolle', "schriftfuehrer") ?? "Schriftführer/in"; } }, { key: "mitglied", get label() { return lookupLabel('mitglieder', 'rolle', "mitglied") ?? "Mitglied"; } }, { key: "gast", get label() { return lookupLabel('mitglieder', 'rolle', "gast") ?? "Gast"; } }],
    status: [{ key: "aktiv", get label() { return lookupLabel('mitglieder', 'status', "aktiv") ?? "Aktiv"; } }, { key: "inaktiv", get label() { return lookupLabel('mitglieder', 'status', "inaktiv") ?? "Inaktiv"; } }],
  },
  'sitzungen': {
    sitzungstyp: [{ key: "ordentlich", get label() { return lookupLabel('sitzungen', 'sitzungstyp', "ordentlich") ?? "Ordentliche Sitzung"; } }, { key: "ausserordentlich", get label() { return lookupLabel('sitzungen', 'sitzungstyp', "ausserordentlich") ?? "Außerordentliche Sitzung"; } }, { key: "klausur", get label() { return lookupLabel('sitzungen', 'sitzungstyp', "klausur") ?? "Klausursitzung"; } }, { key: "information", get label() { return lookupLabel('sitzungen', 'sitzungstyp', "information") ?? "Informationssitzung"; } }],
    sitzungsstatus: [{ key: "geplant", get label() { return lookupLabel('sitzungen', 'sitzungsstatus', "geplant") ?? "Geplant"; } }, { key: "durchgefuehrt", get label() { return lookupLabel('sitzungen', 'sitzungsstatus', "durchgefuehrt") ?? "Durchgeführt"; } }, { key: "abgesagt", get label() { return lookupLabel('sitzungen', 'sitzungsstatus', "abgesagt") ?? "Abgesagt"; } }, { key: "verschoben", get label() { return lookupLabel('sitzungen', 'sitzungsstatus', "verschoben") ?? "Verschoben"; } }],
  },
  'anmeldungen': {
    teilnahmeart: [{ key: "vor_ort", get label() { return lookupLabel('anmeldungen', 'teilnahmeart', "vor_ort") ?? "Persönlich vor Ort"; } }, { key: "online", get label() { return lookupLabel('anmeldungen', 'teilnahmeart', "online") ?? "Online (virtuell)"; } }, { key: "abwesend", get label() { return lookupLabel('anmeldungen', 'teilnahmeart', "abwesend") ?? "Entschuldigt abwesend"; } }],
  },
  'protokolle': {
    protokollstatus: [{ key: "entwurf", get label() { return lookupLabel('protokolle', 'protokollstatus', "entwurf") ?? "Entwurf"; } }, { key: "zur_freigabe", get label() { return lookupLabel('protokolle', 'protokollstatus', "zur_freigabe") ?? "Zur Freigabe"; } }, { key: "freigegeben", get label() { return lookupLabel('protokolle', 'protokollstatus', "freigegeben") ?? "Freigegeben"; } }],
  },
  'feedback': {
    bewertung: [{ key: "sehr_gut", get label() { return lookupLabel('feedback', 'bewertung', "sehr_gut") ?? "Sehr gut"; } }, { key: "gut", get label() { return lookupLabel('feedback', 'bewertung', "gut") ?? "Gut"; } }, { key: "befriedigend", get label() { return lookupLabel('feedback', 'bewertung', "befriedigend") ?? "Befriedigend"; } }, { key: "verbesserungswuerdig", get label() { return lookupLabel('feedback', 'bewertung', "verbesserungswuerdig") ?? "Verbesserungswürdig"; } }, { key: "unzureichend", get label() { return lookupLabel('feedback', 'bewertung', "unzureichend") ?? "Unzureichend"; } }],
  },
  'notizen': {
    kategorie: [{ key: "aufgabe", get label() { return lookupLabel('notizen', 'kategorie', "aufgabe") ?? "Aufgabe"; } }, { key: "erinnerung", get label() { return lookupLabel('notizen', 'kategorie', "erinnerung") ?? "Erinnerung"; } }, { key: "wichtig", get label() { return lookupLabel('notizen', 'kategorie', "wichtig") ?? "Wichtig"; } }, { key: "vertraulich", get label() { return lookupLabel('notizen', 'kategorie', "vertraulich") ?? "Vertraulich"; } }, { key: "allgemein", get label() { return lookupLabel('notizen', 'kategorie', "allgemein") ?? "Allgemein"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'mitglieder': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'rolle': 'lookup/select',
    'abteilung': 'string/text',
    'eintrittsdatum': 'date/date',
    'status': 'lookup/radio',
    'profilbild': 'file',
    'anmerkungen': 'string/textarea',
  },
  'sitzungen': {
    'titel': 'string/text',
    'sitzungstyp': 'lookup/select',
    'datum_uhrzeit': 'date/datetimeminute',
    'ende_uhrzeit': 'date/datetimeminute',
    'ort': 'string/text',
    'online_link': 'string/url',
    'einlade_link': 'string/url',
    'beschreibung': 'string/textarea',
    'tagesordnungspunkte': 'string/textarea',
    'eingeladene_mitglieder': 'multipleapplookup/select',
    'sitzungsstatus': 'lookup/select',
    'einladung_versandt': 'bool',
    'versanddatum': 'date/datetimeminute',
  },
  'anmeldungen': {
    'sitzung': 'applookup/select',
    'vorname': 'string/text',
    'nachname': 'string/text',
    'email': 'string/email',
    'organisation': 'string/text',
    'teilnahmeart': 'lookup/radio',
    'anmerkungen': 'string/textarea',
    'anmeldezeitpunkt': 'date/datetimeminute',
  },
  'protokolle': {
    'protokoll_titel': 'string/text',
    'sitzung': 'applookup/select',
    'erstellungsdatum': 'date/date',
    'protokollfuehrer': 'applookup/select',
    'protokolltext': 'string/textarea',
    'beschluesse': 'string/textarea',
    'massnahmen': 'string/textarea',
    'anhang': 'file',
    'protokollstatus': 'lookup/select',
  },
  'feedback': {
    'sitzung': 'applookup/select',
    'thema': 'string/text',
    'vorname': 'string/text',
    'nachname': 'string/text',
    'email': 'string/email',
    'bewertung': 'lookup/radio',
    'feedback_text': 'string/textarea',
    'feedback_datum': 'date/date',
  },
  'notizen': {
    'notiz_titel': 'string/text',
    'notiz_text': 'string/textarea',
    'kategorie': 'lookup/select',
    'sitzung': 'applookup/select',
    'mitglied': 'applookup/select',
    'protokoll': 'applookup/select',
    'erstellt_vorname': 'string/text',
    'erstellt_nachname': 'string/text',
    'notiz_datum': 'date/date',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
  'mitglieder': [
    { field: 'eingeladene_mitglieder', entity: 'sitzungen' },
    { field: 'protokollfuehrer', entity: 'protokolle' },
    { field: 'mitglied', entity: 'notizen' },
  ],
  'sitzungen': [
    { field: 'sitzung', entity: 'anmeldungen' },
    { field: 'sitzung', entity: 'protokolle' },
    { field: 'sitzung', entity: 'feedback' },
    { field: 'sitzung', entity: 'notizen' },
  ],
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateMitglieder = StripLookup<Mitglieder['fields']>;
export type CreateSitzungen = StripLookup<Sitzungen['fields']>;
export type CreateAnmeldungen = StripLookup<Anmeldungen['fields']>;
export type CreateProtokolle = StripLookup<Protokolle['fields']>;
export type CreateFeedback = StripLookup<Feedback['fields']>;
export type CreateNotizen = StripLookup<Notizen['fields']>;