export const MAX_DOCUMENT_PAGES = 10;

export type ExplanationLanguage = 'ja_simple' | 'vi' | 'my' | 'ne' | 'id' | 'km';

export type DocumentTypeCode = 'official_notice' | 'payment_notice' | 'residence_document' | 'school_document' | 'other';

export type DocumentTypeOption = {
  code: DocumentTypeCode;
  label: string;
  description: string;
  maskFields: string[];
};

// Stage 5 mock guidance only. These examples are not a detector or an automatic masking result.
export const DOCUMENT_TYPES: DocumentTypeOption[] = [
  { code: 'official_notice', label: 'Official notice', description: 'Letters and notices from a government or public office.', maskFields: ['Full name', 'Address', 'Individual number', 'Bank account number'] },
  { code: 'payment_notice', label: 'Payment notice', description: 'Invoices, bills and payment-related documents.', maskFields: ['Full name', 'Address', 'Customer or account number', 'Payment reference'] },
  { code: 'residence_document', label: 'Residence document', description: 'A residence card or other identity-related document.', maskFields: ['Full name', 'Address', 'Document number', 'Date of birth'] },
  { code: 'school_document', label: 'School document', description: 'School notices, forms and student-related documents.', maskFields: ['Student name', 'Student number', 'Address', 'Guardian contact'] },
  { code: 'other', label: 'Other document', description: 'A document that does not fit the examples above.', maskFields: ['Name', 'Address', 'Personal ID', 'Account or reference number'] },
];

export const EXPLANATION_LANGUAGES: Array<{ code: ExplanationLanguage; label: string; description: string }> = [
  { code: 'ja_simple', label: '日本語', description: '日本語で説明' },
  { code: 'vi', label: 'Tiếng Việt', description: 'Giải thích bằng tiếng Việt' },
  { code: 'my', label: 'မြန်မာဘာသာ', description: 'ရှင်းလင်းချက်ကို မြန်မာဘာသာဖြင့်' },
  { code: 'ne', label: 'नेपाली', description: 'नेपाली भाषामा व्याख्या' },
  { code: 'id', label: 'Bahasa Indonesia', description: 'Penjelasan dalam Bahasa Indonesia' },
  { code: 'km', label: 'ភាសាខ្មែរ', description: 'ការពន្យល់ជាភាសាខ្មែរ' },
];

export type DocumentPage = {
  id: string;
  uri: string;
  width: number;
  height: number;
  format: 'jpg' | 'png';
  capturedAt: string;
};

export type MockAiMode = 'success' | 'single_action' | 'empty' | 'failure';

export type MockAiCandidate = {
  candidate_key: string;
  role: 'standalone' | 'goal' | 'subtask';
  parent_candidate_key: string | null;
  sort_order: number;
  title: string;
  action: string;
  important_note: string | null;
  category_code: string;
  importance_code: 'high' | 'medium' | 'low' | 'unknown';
  due_at: string | null;
  due_at_locked: boolean;
  amount_minor: number | null;
  currency_code: string | null;
  billing_month: string | null;
  payment_detected: boolean;
  source_page_no: number | null;
};

export type MockAiResult = {
  mock: boolean;
  schema_version: string;
  status: 'succeeded';
  document_type: string;
  task_plan: {
    title: string;
    document_type_code: DocumentTypeCode;
    document_importance_code: 'high' | 'medium' | 'low' | 'unknown';
    due_at: string | null;
    goal_candidate_key: string;
  } | null;
  importance: 'high' | 'medium' | 'low' | 'unknown';
  document_language: 'ja';
  explanation_language: ExplanationLanguage;
  explanation: string;
  original_text_sample: string | null;
  full_translation_sample: string | null;
  missing_fields: string[];
  next_steps: string[];
  cautions: string[];
  warning: string | null;
  candidates: MockAiCandidate[];
  page_count: number;
  warnings?: string[];
};
