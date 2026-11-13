import { useCallback, useEffect, useRef } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useDocumentFlow } from '../document/DocumentFlowContext';
import { analysisFailureMessage, createAnalysisFormData, mapAnalysisResult, pollAnalysisSession, warnAnalysisFailure, type AnalysisDiagnosticPhase } from '../document/analysis';
import type { RootStackParamList } from '../navigation/types';
import { LoadingState } from '../components/Ui';

type Props = NativeStackScreenProps<RootStackParamList, 'MockAiProcessing'>;

export function MockAiProcessingScreen({ navigation }: Props) {
  const { token, signOut } = useAuth();
  const { pages, explanationLanguage, setResult, setReviewError } = useDocumentFlow();
  const started = useRef(false);

  const run = useCallback(async () => {
    if (!token) {
      setReviewError('Your session is no longer valid. Please sign in again.');
      await signOut();
      return;
    }
    if (pages.length === 0) {
      setReviewError('Capture at least one page before starting analysis.');
      navigation.replace('DocumentReview');
      return;
    }
    const selectedLanguage = explanationLanguage ?? 'ja_simple';
    let phase: AnalysisDiagnosticPhase = 'form-data';
    try {
      const clientBatchId = `mobile-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      phase = 'form-data';
      const formData = createAnalysisFormData(pages, selectedLanguage, clientBatchId);
      phase = 'upload';
      const upload = await api.analysis.create(token, formData);
      phase = 'poll';
      const session = await pollAnalysisSession(token, upload.analysis_session_id);
      if (session.status === 'expired') throw Object.assign(new Error('ANALYSIS_EXPIRED'), { code: 'ANALYSIS_EXPIRED' });
      if (session.status !== 'result' || !session.result) {
        throw Object.assign(new Error(session.error_message || session.error_code || 'ANALYSIS_FAILED'), {
          code: session.error_code || 'ANALYSIS_FAILED',
        });
      }
      setResult(mapAnalysisResult(session.result, pages.length, selectedLanguage));
      navigation.replace('MockAiResult');
    } catch (reason) {
      warnAnalysisFailure(phase, reason, pages.length);
      setReviewError(analysisFailureMessage(phase, reason, pages.length));
      navigation.replace('DocumentReview');
    }
  }, [explanationLanguage, navigation, pages, setResult, setReviewError, signOut, token]);

  useEffect(() => {
    if (!started.current) {
      started.current = true;
      void run();
    }
  }, [run]);

  return <LoadingState label="AI is processing your document…" />;
}
