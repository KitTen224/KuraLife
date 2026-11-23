import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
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
import { LoadingState } from '../components/Ui';
import { colors, styles } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'DocumentReview' | 'MockAiReview'> & { mockVariant?: boolean };

function LocalButton({ label, onPress, disabled = false, secondary = false }: { label: string; onPress: () => void; disabled?: boolean; secondary?: boolean }) {
  return <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} style={[screenStyles.action, secondary ? screenStyles.secondaryAction : screenStyles.primaryAction, disabled && screenStyles.actionDisabled]}><Text style={[screenStyles.actionText, secondary && screenStyles.secondaryText]}>{label}</Text></Pressable>;
}

function PageArrow({ label, icon, onPress, disabled }: { label: string; icon: string; onPress: () => void; disabled: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled} style={[screenStyles.pageArrow, disabled && screenStyles.arrowDisabled]}><Text style={screenStyles.arrowText}>{icon}</Text></Pressable>;
}

export function DocumentReviewScreen({ navigation, mockVariant = false }: Props) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { token, signOut } = useAuth();
  const { pages, documentType, explanationLanguage, setExplanationLanguage, privacyReviewStatus, confirmPrivacyReview, requirePrivacyReview, mockMode, reviewError, setReviewError, setResult, analysisSessionId, setAnalysisSessionId, removePage, addPage, reset } = useDocumentFlow();
  const scanner = useDocumentScannerCapture(pages.length, 1);
  const [selectedId, setSelectedId] = useState(pages[0]?.id);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [analysisRunning, setAnalysisRunning] = useState(false);
  const [analysisAttempts, setAnalysisAttempts] = useState(0);
  const [pageImageFailed, setPageImageFailed] = useState(false);
  const railRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const submitLockRef = useRef(false);
  const clientBatchIdRef = useRef(`mobile-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const cancelRequestedRef = useRef(false);
  const selectedIndex = pages.findIndex((page) => page.id === selectedId);
  const selectedPage = selectedIndex >= 0 ? pages[selectedIndex] : pages[0];
  const selectedLanguageCode = explanationLanguage ?? 'ja_simple';
  const selectedLanguage = EXPLANATION_LANGUAGES.find((language) => language.code === selectedLanguageCode);
  const canSend = pages.length >= 1 && pages.length <= MAX_DOCUMENT_PAGES && privacyReviewStatus === 'confirmed' && !scanner.busy && pages.every((page) => Boolean(page.uri?.trim()));
  const isMockFlow = mockVariant || DOCUMENT_AI_MODE === 'mock';

  useEffect(() => {
    if (pages.length === 0) setSelectedId(undefined);
    else if (!pages.some((page) => page.id === selectedId)) setSelectedId(pages[0]?.id);
  }, [pages, selectedId]);

  useEffect(() => setPageImageFailed(false), [selectedPage?.id]);

  const selectPage = (pageId: string, index: number) => {
    setSelectedId(pageId);
    railRef.current?.scrollTo({ x: Math.max(0, index * 70 - 24), animated: true });
  };

  const appendScannedPages = (scannedPages: typeof pages) => {
    if (scannedPages.length === 0) return;
    const usedIds = new Set(pages.map((page) => page.id));
    const additions = scannedPages.map((page) => {
      let id = page.id;
      let suffix = 2;
      while (usedIds.has(id)) {
        id = `${page.id}-${suffix}`;
        suffix += 1;
      }
      usedIds.add(id);
      return id === page.id ? page : { ...page, id };
    }).slice(0, Math.max(0, MAX_DOCUMENT_PAGES - pages.length));
    additions.forEach(addPage);
    const selected = additions[additions.length - 1];
    if (selected) {
      setSelectedId(selected.id);
      requestAnimationFrame(() => railRef.current?.scrollToEnd({ animated: true }));
    }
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
          appendScannedPages(scannedPages);
          return;
        }
        if (pageId === selectedPage?.id) setSelectedId(nextSelectedId);
      } },
    ]);
  };

  const runAnalysis = useCallback(async (sessionId?: string | number) => {
    if (pages.length < 1 || pages.length > MAX_DOCUMENT_PAGES || privacyReviewStatus !== 'confirmed' || scanner.busy || !pages.every((page) => Boolean(page.uri?.trim()))) {
      setReviewError('Review all captured pages and confirm privacy before sending.');
      setAnalysisRunning(false);
      submitLockRef.current = false;
      return;
    }
    if (!token) {
      setReviewError('Your session is no longer valid. Please sign in again.');
      setAnalysisRunning(false);
      submitLockRef.current = false;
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
      submitLockRef.current = false;
    }
  }, [documentType, isMockFlow, mockMode, navigation, pages, privacyReviewStatus, scanner.busy, selectedLanguageCode, setResult, setReviewError, signOut, token]);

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

  const leaveReview = () => {
    if (pages.length === 0) {
      navigation.goBack();
      return;
    }
    Alert.alert('Discard captured pages?', 'Your current captured pages will be removed from this review.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => { void cancelAnalysisAndLeave(); } },
    ]);
  };

  const cancelCapture = () => {
    if (pages.length === 0) {
      void cancelAnalysisAndLeave();
      return;
    }
    leaveReview();
  };

  const sendForReview = () => {
    if (!canSend || analysisRunning || scanner.busy || submitLockRef.current || (reviewError !== null && analysisAttempts >= 2)) return;
    submitLockRef.current = true;
    if (!explanationLanguage) setExplanationLanguage('ja_simple');
    setReviewError(null);
    setAnalysisAttempts((current) => current + 1);
    cancelRequestedRef.current = false;
    setAnalysisRunning(true);
    void runAnalysis(analysisSessionId ?? undefined);
  };

  const pagePreviewHeight = Math.max(112, Math.min(160, Math.round(windowHeight * 0.18)));
  const headerTitle = isMockFlow ? 'Local UI test' : 'Check and send';
  const headerSubtitle = isMockFlow
    ? 'Review the captured pages before running the local test.'
    : 'Review pages, choose a language, and check privacy before sending.';

  if (pages.length === 0 || !selectedPage) {
    return <SafeAreaView edges={[]} style={screenStyles.safe}>
      <StatusBar style="light" />
      <ScrollView style={screenStyles.canvas} contentContainerStyle={[screenStyles.content, { paddingTop: 0, paddingBottom: Math.max(16, insets.bottom + 8) }]}>
        <View style={[screenStyles.header, { paddingTop: insets.top + 10 }]}>
          <View style={screenStyles.headerCopy}><Text accessibilityRole="header" style={screenStyles.compactHeaderTitle}>{headerTitle}</Text><Text numberOfLines={2} style={screenStyles.compactHeaderSubtitle}>{headerSubtitle}</Text></View>
          <View pointerEvents="none" style={screenStyles.headerWave} />
        </View>
        <View style={screenStyles.card}>
          <Text style={screenStyles.muted}>There are no captured pages. Return to camera to capture at least one page.</Text>
          {scanner.error ? <Text style={styles.error}>{scanner.error}</Text> : null}
          <LocalButton label="Open camera" onPress={() => void scanner.scan(0).then(appendScannedPages)} />
          <LocalButton label="Cancel capture" onPress={cancelCapture} secondary />
        </View>
      </ScrollView>
    </SafeAreaView>;
  }

  const currentPageNumber = displayPageNumber(selectedIndex, pages.length);

  return <SafeAreaView edges={[]} style={screenStyles.safe}>
    <StatusBar style="light" />
    <ScrollView style={screenStyles.canvas} contentContainerStyle={[screenStyles.compactContent, { paddingTop: 0, paddingBottom: Math.max(8, insets.bottom + 4) }]}>
      <View style={[screenStyles.header, { paddingTop: insets.top + 10 }]}>
        <View style={screenStyles.headerCopy}><Text accessibilityRole="header" style={screenStyles.compactHeaderTitle}>{headerTitle}</Text><Text numberOfLines={2} style={screenStyles.compactHeaderSubtitle}>{headerSubtitle}</Text></View>
        <View pointerEvents="none" style={screenStyles.headerWave} />
      </View>

      <View style={screenStyles.compactCard}>
        <Text style={screenStyles.compactSectionTitle}>Review captured pages</Text>
        <View style={[screenStyles.preview, { height: pagePreviewHeight }]}>
          {pageImageFailed ? <Text style={screenStyles.imageError}>Unable to display this page. Select another page or add it again.</Text> : <Image accessibilityLabel={`Selected page ${currentPageNumber || 1} of ${pages.length}`} source={{ uri: selectedPage.uri }} resizeMode="contain" onError={() => setPageImageFailed(true)} style={screenStyles.previewImage} />}
        </View>
        <View style={screenStyles.compactNavigator}>
          <PageArrow icon="?" label="Previous page" onPress={() => moveSelection('previous')} disabled={analysisRunning || selectedIndex <= 0} />
          <Text style={screenStyles.compactCount}>{currentPageNumber} / {pages.length}</Text>
          <PageArrow icon="?" label="Next page" onPress={() => moveSelection('next')} disabled={analysisRunning || selectedIndex >= pages.length - 1} />
        </View>
        <ScrollView ref={railRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={screenStyles.rail}>
          {pages.map((page, index) => <View key={page.id} style={screenStyles.thumbWrap}>
            <View style={screenStyles.thumbFrame}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Page ${index + 1} of ${pages.length}`} accessibilityState={{ selected: page.id === selectedPage.id }} onPress={() => selectPage(page.id, index)} disabled={analysisRunning} style={[screenStyles.thumbSelect, page.id === selectedPage.id && screenStyles.thumbSelected]}>
                <Image source={{ uri: page.uri }} resizeMode="contain" style={screenStyles.thumbImage} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove page ${index + 1}`} accessibilityHint="Asks you to confirm before removing this page." onPress={() => deletePage(page.id)} disabled={analysisRunning} hitSlop={8} style={screenStyles.remove}>
                <View style={screenStyles.removeLineA} /><View style={screenStyles.removeLineB} />
              </Pressable>
            </View>
          </View>)}
          <Pressable accessibilityRole="button" accessibilityLabel={pages.length >= MAX_DOCUMENT_PAGES ? 'Maximum of 10 pages reached' : `Add page, ${pages.length} of ${MAX_DOCUMENT_PAGES}`} onPress={() => void scanner.scan(pages.length).then(appendScannedPages)} disabled={analysisRunning || pages.length >= MAX_DOCUMENT_PAGES || scanner.busy} style={[screenStyles.addTile, (analysisRunning || pages.length >= MAX_DOCUMENT_PAGES || scanner.busy) && screenStyles.disabled]}>
            <View style={screenStyles.addLineHorizontal} /><View style={screenStyles.addLineVertical} />
          </Pressable>
        </ScrollView>
        {scanner.error ? <Text style={styles.error}>{scanner.error}</Text> : null}
      </View>

      <View style={screenStyles.compactCard}>
        <View style={screenStyles.languageRow}>
          <Text style={screenStyles.compactSectionTitle}>Explanation language</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Select explanation language" accessibilityState={{ expanded: languageMenuOpen }} onPress={() => setLanguageMenuOpen((open) => !open)} disabled={analysisRunning} style={[screenStyles.compactLanguage, analysisRunning && screenStyles.disabled]}>
            <Text numberOfLines={1} style={screenStyles.languageText}>{selectedLanguage?.label ?? 'Japanese'}</Text>
            <Text style={screenStyles.chevron}>{languageMenuOpen ? '?' : '?'}</Text>
          </Pressable>
        </View>
        {languageMenuOpen ? <View style={screenStyles.languageMenu}>{EXPLANATION_LANGUAGES.map((language) => <Pressable key={language.code} accessibilityRole="radio" accessibilityState={{ selected: selectedLanguageCode === language.code }} onPress={() => { setExplanationLanguage(language.code); setLanguageMenuOpen(false); }} disabled={analysisRunning} style={[screenStyles.languageOption, selectedLanguageCode === language.code && screenStyles.languageSelected]}><Text style={screenStyles.languageText}>{language.label}</Text></Pressable>)}</View> : null}
      </View>

      <View style={screenStyles.compactCard}>
        <Text style={screenStyles.compactSectionTitle}>Privacy review</Text>
        <Pressable accessibilityRole="checkbox" accessibilityLabel="Check every captured page and cover information you do not want to share before sending." accessibilityState={{ checked: privacyReviewStatus === 'confirmed' }} onPress={() => privacyReviewStatus === 'confirmed' ? requirePrivacyReview() : confirmPrivacyReview()} disabled={analysisRunning} style={[screenStyles.privacyControl, screenStyles.compactPrivacy, privacyReviewStatus === 'confirmed' && screenStyles.privacyConfirmed]}>
          <Text style={screenStyles.check}>{privacyReviewStatus === 'confirmed' ? '?' : ''}</Text>
          <Text style={screenStyles.privacyLabel}>Check every captured page and cover information you do not want to share before sending.</Text>
        </Pressable>
      </View>

      {reviewError ? <Text style={styles.error}>{reviewError}</Text> : null}
      <LocalButton label={analysisRunning ? (isMockFlow ? 'Running local UI test?' : 'Sending?') : reviewError ? (analysisAttempts >= 2 ? 'Retry unavailable' : (isMockFlow ? 'Retry local UI test' : 'Retry AI review')) : (isMockFlow ? 'Run local UI test' : 'Send AI review')} onPress={sendForReview} disabled={!canSend || analysisRunning || (reviewError !== null && analysisAttempts >= 2)} />
      <Pressable accessibilityRole="button" onPress={cancelCapture} disabled={analysisRunning} hitSlop={8} style={screenStyles.cancelLink}>
        <Text style={screenStyles.cancelText}>Cancel capture</Text>
      </Pressable>
    </ScrollView>
    {analysisRunning ? <View accessibilityViewIsModal style={{ alignItems: 'center', backgroundColor: 'rgba(23, 33, 43, 0.48)', bottom: 0, justifyContent: 'center', left: 0, padding: 20, position: 'absolute', right: 0, top: 0 }}><View style={[screenStyles.card, { maxWidth: 360, width: '100%' }]}><LoadingState label={isMockFlow ? 'Mock AI is preparing your result?' : 'AI is processing your document?'} /><Text style={screenStyles.muted}>{isMockFlow ? 'Local mock review; pages are not sent.' : 'Keep this screen open while the pages are analyzed.'}</Text><LocalButton label="Cancel analysis" onPress={cancelCapture} secondary /></View></View> : null}
  </SafeAreaView>;
}

const screenStyles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0967D5' },
  canvas: { backgroundColor: '#F4F8FE', flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 0, paddingBottom: 24, gap: 14 },
  compactContent: { flexGrow: 1, gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  card: { backgroundColor: '#FFFFFF', borderColor: '#DCE8F6', borderRadius: 16, borderWidth: 1, elevation: 3, gap: 12, padding: 16, shadowColor: '#34506F', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 6 },
  compactCard: { backgroundColor: '#FFFFFF', borderColor: '#DCE8F6', borderRadius: 14, borderWidth: 1, elevation: 2, gap: 8, padding: 12, shadowColor: '#34506F', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 4 },
  muted: { color: '#4E5F78', fontSize: 14, lineHeight: 20 },
  header: { backgroundColor: '#1A73E8', backgroundImage: 'linear-gradient(120deg, #095CBF 0%, #1A73E8 62%, #43A5F7 100%)', marginHorizontal: -12, marginBottom: 0, overflow: 'hidden', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 24 },
  headerCopy: { flex: 1, zIndex: 1 },
  compactHeaderTitle: { color: colors.white, fontSize: 26, fontWeight: '700' },
  compactHeaderSubtitle: { color: colors.white, fontSize: 15, lineHeight: 21, marginTop: 6, maxWidth: 340 },
  compactSectionTitle: { color: '#142033', fontSize: 15, fontWeight: '700' },
  languageRow: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  headerWave: { backgroundColor: '#F4F8FE', borderTopLeftRadius: '65%', borderTopRightRadius: '70%', bottom: -22, height: 34, left: '-10%', position: 'absolute', transform: [{ rotate: '-2deg' }], width: '120%' },
  stepHeading: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  preview: { alignItems: 'center', backgroundColor: '#26374A', borderRadius: 10, justifyContent: 'center', overflow: 'hidden' },
  previewImage: { height: '100%', width: '100%' },
  imageError: { color: colors.white, fontSize: 14, lineHeight: 21, padding: 20, textAlign: 'center' },
  compactNavigator: { alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 14 },
  pageArrow: { alignItems: 'center', backgroundColor: '#EAF4FF', borderColor: '#B7D8FA', borderRadius: 20, borderWidth: 1, height: 36, justifyContent: 'center', width: 36 },
  arrowDisabled: { backgroundColor: '#F3F6FA', borderColor: '#DCE4ED' },
  arrowText: { color: '#1A73E8', fontSize: 22, fontWeight: '700', lineHeight: 25 },
  compactCount: { color: '#142033', fontSize: 14, fontWeight: '700', minWidth: 48, textAlign: 'center' },
  rail: { alignItems: 'center', gap: 6, paddingHorizontal: 2, paddingTop: 2, paddingBottom: 2 },
  thumbWrap: { position: 'relative', width: 64 },
  thumbFrame: { position: 'relative', width: 64 },
  thumbSelect: { alignItems: 'center', borderColor: '#DCE8F6', borderRadius: 9, borderWidth: 2, padding: 3, width: 64 },
  thumbSelected: { borderColor: '#1A73E8', borderWidth: 3 },
  thumbImage: { backgroundColor: '#F3F6FA', borderRadius: 6, height: 68, width: 54 },
  remove: { alignItems: 'center', backgroundColor: '#C62828', borderRadius: 10, elevation: 2, height: 20, justifyContent: 'center', position: 'absolute', right: 3, top: 3, width: 20 },
  removeLineA: { backgroundColor: '#FFFFFF', borderRadius: 1, height: 2, position: 'absolute', transform: [{ rotate: '45deg' }], width: 8 },
  removeLineB: { backgroundColor: '#FFFFFF', borderRadius: 1, height: 2, position: 'absolute', transform: [{ rotate: '-45deg' }], width: 8 },
  addTile: { alignItems: 'center', height: 78, justifyContent: 'center', width: 64 },
  addLineHorizontal: { backgroundColor: '#1A73E8', borderRadius: 2, height: 2.5, position: 'absolute', width: 18 },
  addLineVertical: { backgroundColor: '#1A73E8', borderRadius: 2, height: 18, position: 'absolute', width: 2.5 },
  disabled: { opacity: 0.58 },
  action: { alignItems: 'center', borderRadius: 13, justifyContent: 'center', minHeight: 48, paddingHorizontal: 16, width: '100%' },
  primaryAction: { backgroundColor: '#1A73E8' },
  secondaryAction: { backgroundColor: '#FFFFFF', borderColor: '#1A73E8', borderWidth: 1.5 },
  actionDisabled: { backgroundColor: '#94B7CE' },
  actionText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  secondaryText: { color: '#1A73E8' },
  compactLanguage: { alignItems: 'center', backgroundColor: '#FFFFFF', borderColor: '#DCE8F6', borderRadius: 10, borderWidth: 1, flex: 1, flexDirection: 'row', justifyContent: 'space-between', minHeight: 42, paddingHorizontal: 10 },
  languageText: { color: '#142033', fontSize: 15, fontWeight: '700' },
  chevron: { color: '#176BCE', fontSize: 20, fontWeight: '800' },
  languageMenu: { borderColor: '#DCE8F6', borderRadius: 12, borderWidth: 1, gap: 4, padding: 6 },
  languageOption: { borderRadius: 8, minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  languageSelected: { backgroundColor: '#EAF4FF' },
  privacyControl: { alignItems: 'flex-start', backgroundColor: '#F8FAFC', borderColor: '#DCE8F6', borderRadius: 12, borderWidth: 1, flexDirection: 'row', gap: 12, minHeight: 58, padding: 12 },
  compactPrivacy: { borderRadius: 10, gap: 8, minHeight: 48, padding: 8 },
  privacyConfirmed: { backgroundColor: '#EAF4FF', borderColor: '#9EC7F1' },
  check: { borderColor: '#1A73E8', borderRadius: 4, borderWidth: 2, color: '#176BCE', fontSize: 16, fontWeight: '800', height: 22, lineHeight: 19, textAlign: 'center', width: 22 },
  privacyLabel: { color: '#142033', flex: 1, fontSize: 14, fontWeight: '500', lineHeight: 21 },
  cancelLink: { alignItems: 'center', justifyContent: 'center', minHeight: 30 },
  cancelText: { color: '#176BCE', fontSize: 14, fontWeight: '600' },
});
