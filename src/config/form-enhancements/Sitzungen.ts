// Auto-generated. Per-entity form-enhancements config for "Sitzungen".
// The sandbox sub-agent (Step 0) may overwrite this file with a richer config.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ['titel', 'sitzungstyp', { row: ['datum_uhrzeit', 'ende_uhrzeit'] }, 'ort', 'online_link', 'einlade_link', 'beschreibung', 'tagesordnungspunkte', 'eingeladene_mitglieder', 'sitzungsstatus', 'einladung_versandt', 'versanddatum'],
  defaults: {
    'sitzungstyp': { kind: 'lookup', key: 'ordentlich', label: 'Ordentliche Sitzung' },
    'sitzungsstatus': { kind: 'lookup', key: 'geplant', label: 'Geplant' },
    'datum_uhrzeit': { kind: 'today', withTime: true },
    'ende_uhrzeit': { kind: 'todayOffset', days: 0, withTime: true },
    'einladung_versandt': { kind: 'literal', value: false },
  },
  computed: {
    '_sitzung_dauer_minuten': { op: 'mul', left: { kind: 'dateDiff', from: 'datum_uhrzeit', to: 'ende_uhrzeit', unit: 'hours' }, right: { kind: 'literal', value: 60 } },
  },
};

// Build-time-populated field dependencies for MODUS-2 arrow functions in
// `computed`. The sub-agent leaves this empty; scripts/parse-formulas.mjs
// fills it after Step 0 by regex-extracting ctx.* calls from each function
// body. The dialog feeds these into classifyComputed so MODUS-2 entries get
// inline anchors instead of always landing in the aggregate section.
export const computedDeps: Record<string, string[]> = {};

// Build-time-populated applookup (ownKey → lookupKey) pairs found in MODUS-2
// arrow functions. Filled by scripts/parse-formulas.mjs from regex matches
// on `ctx.applookup('x','y')` and `ctx.applookupAny('x','y')`. The dialog
// merges this with MODUS-1 refs extracted at render time, so every numeric
// field the formula pulls from a selected lookup is surfaced as an inline
// hint next to the lookup combobox.
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
