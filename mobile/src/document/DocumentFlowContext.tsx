import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { moveCandidateKey, toggleCandidateGroupKeys, type CandidateDraft } from './candidateFlow';
import { movePageById } from './pageFlow';
import { DEFAULT_MOCK_AI_MODE } from './aiMode';
import { MAX_DOCUMENT_PAGES, type DocumentPage, type DocumentTypeCode, type ExplanationLanguage, type MockAiCandidate, type MockAiMode, type MockAiResult } from './types';

type DocumentFlowContextValue = {
  pages: DocumentPage[];
  documentType: DocumentTypeCode | null;
  explanationLanguage: ExplanationLanguage | null;
  privacyReviewStatus: 'required' | 'confirmed';
  mockMode: MockAiMode;
  analysisSessionId: string | number | null;
  result: MockAiResult | null;
  reviewError: string | null;
  candidateDrafts: Record<string, CandidateDraft>;
  selectedCandidateKeys: string[];
  savedCandidateKeys: string[];
  addPage: (page: DocumentPage) => void;
  setDocumentType: (documentType: DocumentTypeCode) => void;
  replacePage: (pageId: string, page: DocumentPage) => void;
  removePage: (pageId: string) => void;
  movePage: (pageId: string, direction: 'up' | 'down') => void;
  setExplanationLanguage: (language: ExplanationLanguage) => void;
  confirmPrivacyReview: () => void;
  requirePrivacyReview: () => void;
  setMockMode: (mode: MockAiMode) => void;
  setAnalysisSessionId: (sessionId: string | number | null) => void;
  setResult: (result: MockAiResult | null) => void;
  setReviewError: (message: string | null) => void;
  ensureCandidateDraft: (candidateKey: string, draft: CandidateDraft) => void;
  toggleCandidate: (candidateKey: string) => void;
  toggleCandidateGroup: (candidateKeys: string[]) => void;
  addCandidate: (candidate: MockAiCandidate) => void;
  removeCandidate: (candidateKey: string) => void;
  moveSubtask: (candidateKey: string, direction: 'up' | 'down') => void;
  updateCandidateDraft: (candidateKey: string, draft: CandidateDraft) => void;
  markCandidatesSaved: (candidateKeys: string[]) => void;
  reset: () => void;
};

const DocumentFlowContext = createContext<DocumentFlowContextValue | null>(null);

export function DocumentFlowProvider({ children }: { children: React.ReactNode }) {
  const [pages, setPages] = useState<DocumentPage[]>([]);
  const previousPagesRef = useRef(pages);
  const [documentType, setDocumentType] = useState<DocumentTypeCode | null>(null);
  const [explanationLanguage, setExplanationLanguage] = useState<ExplanationLanguage | null>(null);
  const [privacyReviewStatus, setPrivacyReviewStatus] = useState<'required' | 'confirmed'>('required');
  const [mockMode, setMockMode] = useState<MockAiMode>(DEFAULT_MOCK_AI_MODE);
  const [analysisSessionId, setAnalysisSessionId] = useState<string | number | null>(null);
  const [result, setResult] = useState<MockAiResult | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [candidateDrafts, setCandidateDrafts] = useState<Record<string, CandidateDraft>>({});
  const [selectedCandidateKeys, setSelectedCandidateKeys] = useState<string[]>([]);
  const [savedCandidateKeys, setSavedCandidateKeys] = useState<string[]>([]);

  useEffect(() => {
    const previous = previousPagesRef.current;
    if (previous !== pages) {
      const changed = previous.length !== pages.length || previous.some((page, index) => page !== pages[index]);
      if (changed) setPrivacyReviewStatus('required');
      previousPagesRef.current = pages;
    }
  }, [pages]);

  const addPage = useCallback((page: DocumentPage) => {
    setPages((current) => {
      if (current.length >= MAX_DOCUMENT_PAGES) return current;
      const usedIds = new Set(current.map((existing) => existing.id));
      let id = page.id;
      let suffix = 2;
      while (usedIds.has(id)) {
        id = `${page.id}-${suffix}`;
        suffix += 1;
      }
      return [...current, id === page.id ? page : { ...page, id }];
    });
  }, []);

  const replacePage = useCallback((pageId: string, page: DocumentPage) => {
    setPages((current) => {
      const index = current.findIndex((existing) => existing.id === pageId);
      if (index < 0 || current[index] === page) return current;
      return current.map((existing) => (existing.id === pageId ? page : existing));
    });
  }, []);

  const removePage = useCallback((pageId: string) => {
    setPages((current) => {
      return current.filter((page) => page.id !== pageId);
    });
  }, []);

  const movePage = useCallback((pageId: string, direction: 'up' | 'down') => {
    setPages((current) => movePageById(current, pageId, direction));
  }, []);

  const confirmPrivacyReview = useCallback(() => setPrivacyReviewStatus('confirmed'), []);
  const requirePrivacyReview = useCallback(() => setPrivacyReviewStatus('required'), []);
  const ensureCandidateDraft = useCallback((candidateKey: string, draft: CandidateDraft) => {
    setCandidateDrafts((current) => current[candidateKey] ? current : { ...current, [candidateKey]: draft });
  }, []);
  const toggleCandidate = useCallback((candidateKey: string) => {
    setSelectedCandidateKeys((current) => current.includes(candidateKey) ? current.filter((key) => key !== candidateKey) : [...current, candidateKey]);
  }, []);
  const toggleCandidateGroup = useCallback((candidateKeys: string[]) => {
    setSelectedCandidateKeys((current) => toggleCandidateGroupKeys(current, candidateKeys));
  }, []);
  const addCandidate = useCallback((candidate: MockAiCandidate) => {
    setResult((current) => current ? { ...current, candidates: [...current.candidates, candidate] } : current);
  }, []);
  const removeCandidate = useCallback((candidateKey: string) => {
    setResult((current) => current ? { ...current, candidates: current.candidates.filter((candidate) => candidate.candidate_key !== candidateKey) } : current);
    setSelectedCandidateKeys((current) => current.filter((key) => key !== candidateKey));
    setCandidateDrafts((current) => {
      const next = { ...current };
      delete next[candidateKey];
      return next;
    });
  }, []);
  const moveSubtask = useCallback((candidateKey: string, direction: 'up' | 'down') => {
    setResult((current) => {
      if (!current) return current;
      const goal = current.candidates.find((candidate) => candidate.role === 'goal');
      const subtasks = current.candidates.filter((candidate) => candidate.role === 'subtask');
      const independent = current.candidates.filter((candidate) => candidate.role === 'standalone');
      const index = subtasks.findIndex((candidate) => candidate.candidate_key === candidateKey);
      if (!goal || index < 0) return current;
      const orderedKeys = moveCandidateKey(subtasks.map((candidate) => candidate.candidate_key), candidateKey, direction);
      const candidatesByKey = new Map(subtasks.map((candidate) => [candidate.candidate_key, candidate]));
      const nextSubtasks = orderedKeys.map((key) => candidatesByKey.get(key)).filter((candidate): candidate is MockAiCandidate => Boolean(candidate));
      return { ...current, candidates: [goal, ...nextSubtasks, ...independent] };
    });
  }, []);
  const updateCandidateDraft = useCallback((candidateKey: string, draft: CandidateDraft) => {
    setCandidateDrafts((current) => ({ ...current, [candidateKey]: draft }));
  }, []);
  const markCandidatesSaved = useCallback((candidateKeys: string[]) => {
    setSavedCandidateKeys((current) => Array.from(new Set([...current, ...candidateKeys])));
  }, []);
  const reset = useCallback(() => {
    setPages([]);
    setDocumentType(null);
    setExplanationLanguage(null);
    setPrivacyReviewStatus('required');
    setMockMode(DEFAULT_MOCK_AI_MODE);
    setAnalysisSessionId(null);
    setResult(null);
    setReviewError(null);
    setCandidateDrafts({});
    setSelectedCandidateKeys([]);
    setSavedCandidateKeys([]);
  }, []);

  const value = useMemo(() => ({
    pages,
    documentType,
    explanationLanguage,
    privacyReviewStatus,
    mockMode,
    analysisSessionId,
    result,
    reviewError,
    candidateDrafts,
    selectedCandidateKeys,
    savedCandidateKeys,
    addPage,
    setDocumentType,
    replacePage,
    removePage,
    movePage,
    setExplanationLanguage,
    confirmPrivacyReview,
    requirePrivacyReview,
    setMockMode,
    setAnalysisSessionId,
    setResult,
    setReviewError,
    ensureCandidateDraft,
    toggleCandidate,
    toggleCandidateGroup,
    addCandidate,
    removeCandidate,
    moveSubtask,
    updateCandidateDraft,
    markCandidatesSaved,
    reset,
  }), [pages, documentType, explanationLanguage, privacyReviewStatus, mockMode, analysisSessionId, result, reviewError, candidateDrafts, selectedCandidateKeys, savedCandidateKeys, addPage, setDocumentType, replacePage, removePage, movePage, setExplanationLanguage, confirmPrivacyReview, requirePrivacyReview, setMockMode, setAnalysisSessionId, setResult, setReviewError, ensureCandidateDraft, toggleCandidate, toggleCandidateGroup, addCandidate, removeCandidate, moveSubtask, updateCandidateDraft, markCandidatesSaved, reset]);

  return <DocumentFlowContext.Provider value={value}>{children}</DocumentFlowContext.Provider>;
}

export function useDocumentFlow() {
  const value = useContext(DocumentFlowContext);
  if (!value) throw new Error('useDocumentFlow must be used within DocumentFlowProvider');
  return value;
}
