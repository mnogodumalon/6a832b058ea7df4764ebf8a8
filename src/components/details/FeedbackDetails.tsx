import type { Feedback, Sitzungen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';

export interface FeedbackDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Feedback;
  /** N:1-Ziel „Sitzungen": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  sitzungenList: Sitzungen[];
  /** Klick auf die Sitzungen-Relation → overlay.push auf dessen Detail. */
  onOpenSitzungen?: (record: Sitzungen) => void;
}

export function FeedbackDetails({
  record,
  sitzungenList,
  onOpenSitzungen,
}: FeedbackDetailsProps) {
  const sitzungTarget = sitzungenList.find(r => r.record_id === extractRecordId(record.fields.sitzung));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('feedback', 'thema')} value={record.fields.thema} format="text" />
        <RecordField label={fieldLabel('feedback', 'vorname')} value={record.fields.vorname} format="text" />
        <RecordField label={fieldLabel('feedback', 'nachname')} value={record.fields.nachname} format="text" />
        <RecordField label={fieldLabel('feedback', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('feedback', 'bewertung')} value={record.fields.bewertung} format="pill" />
        <RecordField label={fieldLabel('feedback', 'feedback_text')} value={record.fields.feedback_text} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('feedback', 'feedback_datum')} value={record.fields.feedback_datum} format="date" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('feedback', 'sitzung')}
          name={sitzungTarget?.fields.titel ?? '—'}
          meta={[sitzungTarget?.fields.ort].filter(Boolean).join(' · ') || undefined}
          onClick={sitzungTarget && onOpenSitzungen ? () => onOpenSitzungen!(sitzungTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.FEEDBACK} recordId={record.record_id} />
    </>
  );
}
