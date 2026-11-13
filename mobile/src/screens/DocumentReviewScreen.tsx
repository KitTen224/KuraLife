import { useEffect, useRef, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useDocumentFlow } from '../document/DocumentFlowContext';
import { useDocumentScannerCapture } from '../document/useDocumentScannerCapture';
import { displayPageNumber, selectPageAfterRemoval } from '../document/pageFlow';
import { EXPLANATION_LANGUAGES, MAX_DOCUMENT_PAGES } from '../document/types';
import type { RootStackParamList } from '../navigation/types';
import { Card, IconButton, PrimaryButton, SecondaryButton, StateMessage } from '../components/Ui';
import { colors, styles } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'DocumentReview'>;

export function DocumentReviewScreen({ navigation }: Props) {
  const { pages, explanationLanguage, setExplanationLanguage, privacyReviewStatus, confirmPrivacyReview, reviewError, setReviewError, removePage, addPage, reset } = useDocumentFlow();
  const scanner = useDocumentScannerCapture(pages.length, 1);
  const [selectedId, setSelectedId] = useState(pages[0]?.id);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const railRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const selectedIndex = pages.findIndex((page) => page.id === selectedId);
  const selectedPage = selectedIndex >= 0 ? pages[selectedIndex] : pages[0];
  const selectedLanguageCode = explanationLanguage ?? 'ja_simple';
  const selectedLanguage = EXPLANATION_LANGUAGES.find((language) => language.code === selectedLanguageCode);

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

  const cancelCapture = () => Alert.alert('Cancel capture?', 'The in-memory capture batch will be discarded.', [
    { text: 'Keep reviewing', style: 'cancel' },
    { text: 'Cancel capture', style: 'destructive', onPress: () => { reset(); navigation.reset({ index: 0, routes: [{ name: 'MainTabs', params: { screen: 'Home' } }] }); } },
  ]);

  const sendForReview = () => {
    if (privacyReviewStatus !== 'confirmed') return;
    if (!explanationLanguage) setExplanationLanguage('ja_simple');
    setReviewError(null);
    navigation.navigate('MockAiProcessing');
  };

  if (pages.length === 0 || !selectedPage) {
    return <ScrollView style={styles.screen} contentContainerStyle={styles.content}><Text style={styles.title}>Review pages</Text><StateMessage message="There are no captured pages. Return to camera to capture at least one page." actionLabel="Open camera" onAction={() => void scanner.scan(0).then((scannedPages) => scannedPages.forEach(addPage))} /><SecondaryButton label="Cancel capture" onPress={cancelCapture} /></ScrollView>;
  }

  const currentPageNumber = displayPageNumber(selectedIndex, pages.length);
  const canSend = pages.length > 0 && privacyReviewStatus === 'confirmed';

  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <Text style={styles.title}>Check and send</Text>
    <Text style={styles.subtitle}>Check the captured pages, choose the explanation language, then send this confirmed batch for AI review.</Text>
    <View style={{ overflow: 'hidden', borderRadius: 16, backgroundColor: colors.ink }}><Image accessibilityLabel={`Selected page ${currentPageNumber || 1} of ${pages.length}`} source={{ uri: selectedPage.uri }} resizeMode="contain" style={{ width: '100%', height: 270 }} /></View>
    <Text style={[styles.muted, { textAlign: 'center' }]}>{currentPageNumber} / {pages.length}</Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {pages.length > 1 ? <IconButton icon="‹" accessibilityLabel="Previous page" accessibilityHint="Selects the previous page in the thumbnail rail." onPress={() => moveSelection('previous')} disabled={selectedIndex <= 0} /> : null}
      <ScrollView ref={railRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 2, flexGrow: 1 }}>
        {pages.map((page, index) => <View key={page.id} style={{ position: 'relative' }}><Pressable accessibilityRole="button" accessibilityLabel={`Select page ${index + 1}`} onPress={() => selectPage(page.id, index)} style={{ borderColor: page.id === selectedPage.id ? colors.primary : colors.line, borderRadius: 10, borderWidth: 3, padding: 2 }}><Image source={{ uri: page.uri }} style={{ width: 70, height: 88, borderRadius: 6 }} /></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`Delete page ${index + 1}`} onPress={() => deletePage(page.id)} style={{ alignItems: 'center', backgroundColor: colors.danger, borderRadius: 12, height: 24, justifyContent: 'center', position: 'absolute', right: -5, top: -5, width: 24 }}><Text style={{ color: colors.white, fontSize: 16, fontWeight: '800' }}>×</Text></Pressable><Text style={[styles.muted, { textAlign: 'center' }]}>{index + 1}</Text></View>)}
      </ScrollView>
      {pages.length > 1 ? <IconButton icon="›" accessibilityLabel="Next page" accessibilityHint="Selects the next page in the thumbnail rail." onPress={() => moveSelection('next')} disabled={selectedIndex >= pages.length - 1} /> : null}
    </View>
    {scanner.error ? <Text style={styles.error}>{scanner.error}</Text> : null}
    <SecondaryButton label={scanner.busy ? 'Opening camera…' : `Add page · ${pages.length}/${MAX_DOCUMENT_PAGES}`} onPress={() => void scanner.scan(pages.length).then((scannedPages) => scannedPages.forEach(addPage))} disabled={pages.length >= MAX_DOCUMENT_PAGES || scanner.busy} />
    <Card><Text style={{ color: colors.ink, fontWeight: '700' }}>Explanation language (optional)</Text><Text style={styles.muted}>Choose the explanation language. Japanese is used by default.</Text><Pressable accessibilityRole="button" accessibilityLabel="Select explanation language" accessibilityState={{ expanded: languageMenuOpen }} onPress={() => setLanguageMenuOpen((open) => !open)} style={{ alignItems: 'center', borderColor: languageMenuOpen ? colors.primary : colors.line, borderRadius: 12, borderWidth: 1, flexDirection: 'row', justifyContent: 'space-between', padding: 14 }}><Text style={{ color: colors.ink, fontWeight: '700' }}>{selectedLanguage?.label ?? '日本語'}</Text><Text style={{ color: colors.primary, fontSize: 18, fontWeight: '800' }}>{languageMenuOpen ? '⌃' : '⌄'}</Text></Pressable>{languageMenuOpen ? <View style={{ borderColor: colors.line, borderRadius: 12, borderWidth: 1, gap: 4, marginTop: 8, padding: 6 }}>{EXPLANATION_LANGUAGES.map((language) => <Pressable key={language.code} accessibilityRole="radio" accessibilityState={{ selected: selectedLanguageCode === language.code }} onPress={() => { setExplanationLanguage(language.code); setLanguageMenuOpen(false); }} style={{ backgroundColor: selectedLanguageCode === language.code ? colors.canvas : colors.surface, borderRadius: 8, padding: 12 }}><Text style={{ color: colors.ink, fontWeight: '700' }}>{language.label}</Text></Pressable>)}</View> : null}</Card>
    <Card><Text style={{ color: colors.ink, fontWeight: '700' }}>Privacy review</Text><Text style={styles.muted}>Photos remain in this in-memory flow until the backend analysis session expires or is cleared. Confirm before sending.</Text><SecondaryButton label={privacyReviewStatus === 'confirmed' ? 'Privacy review confirmed' : 'Confirm privacy review'} active={privacyReviewStatus === 'confirmed'} onPress={confirmPrivacyReview} /></Card>
    {reviewError ? <Card><Text style={styles.error}>{reviewError}</Text><Text style={styles.muted}>Your pages and language choice are still here. Retry only when you are ready.</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><PrimaryButton label="Retry AI review" onPress={() => { setReviewError(null); navigation.navigate('MockAiProcessing'); }} disabled={!canSend} /><SecondaryButton label="Keep editing" onPress={() => setReviewError(null)} /></View></Card> : null}
    <PrimaryButton label="Send AI Review" onPress={sendForReview} disabled={!canSend || Boolean(reviewError)} />
    <SecondaryButton label="Cancel Capture" onPress={cancelCapture} />
  </ScrollView>;
}
