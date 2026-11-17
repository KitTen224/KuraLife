import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useDocumentFlow } from '../document/DocumentFlowContext';
import { useDocumentScannerCapture } from '../document/useDocumentScannerCapture';
import { analysisFailureMessage, createAnalysisFormData, mapAnalysisResult, pollAnalysisSession, warnAnalysisFailure, type AnalysisDiagnosticPhase } from '../document/analysis';
import { DOCUMENT_AI_MODE } from '../document/aiMode';
import { runMockDocumentAnalysis } from '../document/mockAi';
import { displayPageNumber, selectPageAfterRemoval } from '../document/pageFlow';
import { EXPLANATION_LANGUAGES, MAX_DOCUMENT_PAGES } from '../document/types';
import type { RootStackParamList } from '../navigation/types';
import { Card, IconButton, LoadingState, PrimaryButton, SecondaryButton, StateMessage } from '../components/Ui';
import { colors, styles } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'DocumentReview' | 'MockAiReview'> & { mockVariant?: boolean };

export function DocumentReviewScreen({ navigation, mockVariant = false }: Props) {
  const { token, signOut } = useAuth();
  const { pages, documentType, explanationLanguage, setExplanationLanguage, privacyReviewStatus, confirmPrivacyReview, mockMode, reviewError, setReviewError, setResult, analysisSessionId, setAnalysisSessionId, removePage, addPage, reset } = useDocumentFlow();
  const scanner = useDocumentScannerCapture(pages.length, 1);
  const [selectedId, setSelectedId] = useState(pages[0]?.id);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [analysisRunning, setAnalysisRunning] = useState(false);
  const [analysisAttempts, setAnalysisAttempts] = useState(0);
  const railRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const clientBatchIdRef = useRef(`mobile-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const cancelRequestedRef = useRef(false);
  const selectedIndex = pages.findIndex((page) => page.id === selectedId);
  const selectedPage = selectedIndex >= 0 ? pages[selectedIndex] : pages[0];
  const selectedLanguageCode = explanationLanguage ?? 'ja_simple';
  const selectedLanguage = EXPLANATION_LANGUAGES.find((language) => language.code === selectedLanguageCode);
  const canSend = pages.length > 0 && privacyReviewStatus === 'confirmed';
  const isMockFlow = mockVariant || DOCUMENT_AI_MODE === 'mock';

  useEffect(() => {
    if (pages.length === 0) setSelectedId(undefined);
    else if (!pages.some((page) => page.id === selectedId)) setSelectedId(pages[0]?.id);
  }, [pages, selectedId]);

  const selectPage = (pageId: string, index: number) => {
    setSelectedId(pageId);
    railRef.current?.scrollTo({ x: Math.max(0, index * 92 - 24), animated: true });
  };

  const moveSelection = (direction: 'previous' | 'next') => {
    if (selectedIndex < 0) return;
    const targetIndex = direction === 'previous' ? selectedIndex - 1 : selectedIndex + 1;
    const target = pages[targetIndex];
    if (target) selectPage(target.id, targetIndex);
  };

  const deletePage = (pageId: string) => {
    const nextSelectedId = selectPageAfterRemoval(pages, pageId);
    Alert.alert('Delete this page?', 'This removes the page from the current capture batch.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        removePage(pageId);
        if (pages.length === 1) {
          setSelectedId(undefined);
          const scannedPages = await scanner.scan(0);
          scannedPages.forEach(addPage);
          return;
        }
        setSelectedId(nextSelectedId);
      } },
    ]);
  };

  const runAnalysis = useCallback(async (sessionId?: string | number) => {
    if (!token) {
      setReviewError('Your session is no longer valid. Please sign in again.');
      setAnalysisRunning(false);
      await signOut();
      return;
    }
    if (pages.length === 0) {
      setReviewError('Capture at least one page before starting analysis.');
      setAnalysisRunning(false);
      return;
    }

    let phase: AnalysisDiagnosticPhase = 'form-data';
    try {
      phase = 'upload';
      if (isMockFlow) {
        phase = 'mock';
        const mockResult = await runMockDocumentAnalysis({
          pageCount: pages.length,
          explanationLanguage: selectedLanguageCode,
          documentTypeCode: documentType ?? undefined,
          mode: mockMode,
          delayMs: 800,
        });
        if (cancelRequestedRef.current) return;
        setResult(mockResult);
        navigation.replace('MockAiResult');
        return;
      }
      let activeSessionId = sessionId;
      if (activeSessionId === undefined) {
        const formData = createAnalysisFormData(pages, selectedLanguageCode, clientBatchIdRef.current);
        const upload = await api.analysis.create(token, formData);
        activeSessionId = upload.analysis_session_id;
        setAnalysisSessionId(activeSessionId);
      } else {
        await api.analysis.retry(token, activeSessionId);
      }
      if (cancelRequestedRef.current) {
        await api.analysis.cancel(token, activeSessionId);
        return;
      }
      phase = 'poll';
      const session = await pollAnalysisSession(token, activeSessionId);
      if (cancelRequestedRef.current) return;
      if (session.status === 'expired') throw Object.assign(new Error('ANALYSIS_EXPIRED'), { code: 'ANALYSIS_EXPIRED' });
      if (session.status !== 'result' || !session.result) {
        throw Object.assign(new Error(session.error_message || session.error_code || 'ANALYSIS_FAILED'), {
          code: session.error_code || 'ANALYSIS_FAILED',
        });
      }
      setResult(mapAnalysisResult(session.result, pages.length, selectedLanguageCode));
      navigation.replace('MockAiResult');
    } catch (reason) {
      warnAnalysisFailure(phase, reason, pages.length);
      setReviewError(analysisFailureMessage(phase, reason, pages.length));
    } finally {
      setAnalysisRunning(false);
    }
  }, [documentType, isMockFlow, mockMode, navigation, pages, selectedLanguageCode, setResult, setReviewError, signOut, token]);

  const cancelAnalysisAndLeave = useCallback(async () => {
    cancelRequestedRef.current = true;
    if (token && analysisSessionId !== null) {
      try {
        await api.analysis.cancel(token, analysisSessionId);
      } catch {
        // The five-minute server TTL remains the fallback when cancellation cannot reach the API.
      }
    }
    setAnalysisRunning(false);
    reset();
    navigation.reset({ index: 0, routes: [{ name: 'MainTabs', params: { screen: 'Home' } }] });
  }, [analysisSessionId, navigation, reset, token]);

  const cancelCapture = () => Alert.alert('Cancel capture?', 'The in-memory capture batch will be discarded.', [
    { text: 'Keep reviewing', style: 'cancel' },
    { text: 'Cancel capture', style: 'destructive', onPress: () => { void cancelAnalysisAndLeave(); } },
  ]);

  const sendForReview = () => {
    if (!canSend || analysisRunning || (reviewError !== null && analysisAttempts >= 2)) return;
    if (!explanationLanguage) setExplanationLanguage('ja_simple');
    setReviewError(null);
    setAnalysisAttempts((current) => current + 1);
    cancelRequestedRef.current = false;
    setAnalysisRunning(true);
    void runAnalysis(analysisSessionId ?? undefined);
  };

  if (pages.length === 0 || !selectedPage) {
    return <ScrollView style={styles.screen} contentContainerStyle={styles.content}><Text style={styles.title}>Review pages</Text><StateMessage message="There are no captured pages. Return to camera to capture at least one page." actionLabel="Open camera" onAction={() => void scanner.scan(0).then((scannedPages) => scannedPages.forEach(addPage))} /><SecondaryButton label="Cancel capture" onPress={cancelCapture} /></ScrollView>;
  }

  const currentPageNumber = displayPageNumber(selectedIndex, pages.length);

  return <View style={{ flex: 1 }}>
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <Text style={styles.title}>{isMockFlow ? 'Mock AI test' : 'Check and send'}</Text>
    <Text style={styles.subtitle}>{isMockFlow ? 'Use a local fixture to test the review, result and task-combo flow without uploading pages.' : 'Check the captured pages, choose the explanation language, then send this confirmed batch for AI review.'}</Text>
    {isMockFlow ? <Card><Text style={{ color: colors.primary, fontWeight: '800' }}>LOCAL MOCK AI</Text><Text style={styles.muted}>No pages are uploaded and Gemini is not called. Scenario: {mockMode}.</Text></Card> : null}
    <View style={{ overflow: 'hidden', borderRadius: 16, backgroundColor: colors.ink }}><Image accessibilityLabel={`Selected page ${currentPageNumber || 1} of ${pages.length}`} source={{ uri: selectedPage.uri }} resizeMode="contain" style={{ width: '100%', height: 270 }} /></View>
    <Text style={[styles.muted, { textAlign: 'center' }]}>{currentPageNumber} / {pages.length}</Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {pages.length > 1 ? <IconButton icon="‹" accessibilityLabel="Previous page" accessibilityHint="Selects the previous page in the thumbnail rail." onPress={() => moveSelection('previous')} disabled={analysisRunning || selectedIndex <= 0} /> : null}
      <ScrollView ref={railRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 2, flexGrow: 1 }}>
        {pages.map((page, index) => <View key={page.id} style={{ position: 'relative' }}><Pressable accessibilityRole="button" accessibilityLabel={`Select page ${index + 1}`} onPress={() => selectPage(page.id, index)} disabled={analysisRunning} style={{ borderColor: page.id === selectedPage.id ? colors.primary : colors.line, borderRadius: 10, borderWidth: 3, padding: 2 }}><Image source={{ uri: page.uri }} style={{ width: 70, height: 88, borderRadius: 6 }} /></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`Delete page ${index + 1}`} onPress={() => deletePage(page.id)} disabled={analysisRunning} style={{ alignItems: 'center', backgroundColor: colors.danger, borderRadius: 12, height: 24, justifyContent: 'center', opacity: analysisRunning ? 0.5 : 1, position: 'absolute', right: -5, top: -5, width: 24 }}><Text style={{ color: colors.white, fontSize: 16, fontWeight: '800' }}>×</Text></Pressable><Text style={[styles.muted, { textAlign: 'center' }]}>{index + 1}</Text></View>)}
      </ScrollView>
      {pages.length > 1 ? <IconButton icon="›" accessibilityLabel="Next page" accessibilityHint="Selects the next page in the thumbnail rail." onPress={() => moveSelection('next')} disabled={analysisRunning || selectedIndex >= pages.length - 1} /> : null}
    </View>
    {scanner.error ? <Text style={styles.error}>{scanner.error}</Text> : null}
    <SecondaryButton label={scanner.busy ? 'Opening camera…' : `Add page · ${pages.length}/${MAX_DOCUMENT_PAGES}`} onPress={() => void scanner.scan(pages.length).then((scannedPages) => scannedPages.forEach(addPage))} disabled={analysisRunning || pages.length >= MAX_DOCUMENT_PAGES || scanner.busy} />
    <Card><Text style={{ color: colors.ink, fontWeight: '700' }}>Explanation language (optional)</Text><Text style={styles.muted}>Choose the explanation language. Japanese is used by default.</Text><Pressable accessibilityRole="button" accessibilityLabel="Select explanation language" accessibilityState={{ expanded: languageMenuOpen }} onPress={() => setLanguageMenuOpen((open) => !open)} style={{ alignItems: 'center', borderColor: languageMenuOpen ? colors.primary : colors.line, borderRadius: 12, borderWidth: 1, flexDirection: 'row', justifyContent: 'space-between', padding: 14 }}><Text style={{ color: colors.ink, fontWeight: '700' }}>{selectedLanguage?.label ?? '日本語'}</Text><Text style={{ color: colors.primary, fontSize: 18, fontWeight: '800' }}>{languageMenuOpen ? '⌃' : '⌄'}</Text></Pressable>{languageMenuOpen ? <View style={{ borderColor: colors.line, borderRadius: 12, borderWidth: 1, gap: 4, marginTop: 8, padding: 6 }}>{EXPLANATION_LANGUAGES.map((language) => <Pressable key={language.code} accessibilityRole="radio" accessibilityState={{ selected: selectedLanguageCode === language.code }} onPress={() => { setExplanationLanguage(language.code); setLanguageMenuOpen(false); }} style={{ backgroundColor: selectedLanguageCode === language.code ? colors.canvas : colors.surface, borderRadius: 8, padding: 12 }}><Text style={{ color: colors.ink, fontWeight: '700' }}>{language.label}</Text></Pressable>)}</View> : null}</Card>
    <Card><Text style={{ color: colors.ink, fontWeight: '700' }}>Privacy review</Text><Text style={styles.muted}>{isMockFlow ? 'Photos stay in this local in-memory test flow. Nothing is uploaded.' : 'Photos remain in this in-memory flow until the backend analysis session expires or is cleared. Confirm before sending.'}</Text><SecondaryButton label={privacyReviewStatus === 'confirmed' ? 'Privacy review confirmed' : 'Confirm privacy review'} active={privacyReviewStatus === 'confirmed'} onPress={confirmPrivacyReview} disabled={analysisRunning} /></Card>
    {reviewError ? <Text style={styles.error}>{reviewError}</Text> : null}
    <PrimaryButton label={reviewError ? (analysisAttempts >= 2 ? 'Retry unavailable' : (isMockFlow ? 'Retry Mock AI' : 'Retry AI')) : (isMockFlow ? 'Run Mock AI' : 'Send AI Review')} onPress={sendForReview} disabled={!canSend || analysisRunning || (reviewError !== null && analysisAttempts >= 2)} />
    <SecondaryButton label="Cancel Capture" onPress={cancelCapture} disabled={analysisRunning} />
    </ScrollView>
    {analysisRunning ? <View accessibilityViewIsModal style={{ alignItems: 'center', backgroundColor: 'rgba(23, 33, 43, 0.48)', bottom: 0, justifyContent: 'center', left: 0, padding: 20, position: 'absolute', right: 0, top: 0 }}><View style={[styles.card, { maxWidth: 360, width: '100%' }]}><LoadingState label={isMockFlow ? 'Mock AI is preparing your result…' : 'AI is processing your document…'} /><Text style={[styles.muted, { textAlign: 'center' }]}>{isMockFlow ? 'This is a local test. No document is being uploaded.' : 'Keep this screen open while the pages are analyzed.'}</Text><SecondaryButton label="Cancel analysis" onPress={cancelCapture} /></View></View> : null}
  </View>;
}
