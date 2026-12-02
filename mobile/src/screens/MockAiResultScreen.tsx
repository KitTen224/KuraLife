import { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useDocumentFlow } from '../document/DocumentFlowContext';
import type { RootStackParamList } from '../navigation/types';
import { StateMessage } from '../components/Ui';
import { colors } from '../theme';
import { useUiLanguage } from '../localization/UiLanguageContext';

type Props = NativeStackScreenProps<RootStackParamList, 'MockAiResult'>;


export function MockAiResultScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const { t } = useUiLanguage();
  const { result, analysisSessionId, reset } = useDocumentFlow();
  const [originalTextOpen, setOriginalTextOpen] = useState(false);

  const closeAndLeave = async () => {
    if (token && analysisSessionId !== null) {
      try { await api.analysis.cancel(token, analysisSessionId); } catch { /* TTL fallback keeps cleanup retryable. */ }
    }
    reset();
    navigation.reset({ index: 0, routes: [{ name: 'MainTabs', params: { screen: 'Home' } }] });
  };

  const close = () => Alert.alert(t('closeAiExplanationTitle'), t('closeAiExplanationBody'), [
    { text: t('keepReading'), style: 'cancel' },
    { text: t('close'), onPress: () => { void closeAndLeave(); } },
  ]);

  if (!result) return <SafeAreaView edges={[]} style={screenStyles.safe}><StatusBar style="light" /><ScrollView style={screenStyles.canvas} contentContainerStyle={[screenStyles.content, { paddingTop: insets.top + 20 }]}><StateMessage message={t('noAnalysisResult')} actionLabel={t('startAgain')} onAction={() => navigation.navigate('DocumentPreparation')} /></ScrollView></SafeAreaView>;

  const isLocalSample = result.mock;
  const candidateActionLabel = result.task_plan ? t('reviewTaskPlan') : t('reviewActionCandidates');
  const importanceValue = t(`importance${(result.importance || 'unknown').replace(/^./, (letter) => letter.toUpperCase())}` as 'importanceUnknown');

  return <SafeAreaView edges={[]} style={screenStyles.safe}>
    <StatusBar style="light" />
    <ScrollView style={screenStyles.canvas} contentContainerStyle={[screenStyles.content, { paddingBottom: Math.max(20, insets.bottom + 12) }]}>
      <View style={[screenStyles.header, { paddingTop: insets.top + 12 }]}>
        <View style={screenStyles.headerCopy}>
          <Text style={screenStyles.eyebrow}>{isLocalSample ? t('mockAiEyebrow') : t('aiExplanationEyebrow')}</Text>
          <Text style={screenStyles.headerTitle}>{t('aiExplanationTitle')}</Text>
          <Text style={screenStyles.headerSubtitle}>{t('aiExplanationSubtitle')}</Text>
        </View>
        <View pointerEvents="none" style={screenStyles.headerWave} />
      </View>


      <View style={screenStyles.card}>
        <Text style={screenStyles.sectionLabel}>{t('documentSection')}</Text>
        <Text style={screenStyles.documentTitle}>{result.document_type}</Text>
        <View style={screenStyles.metaRow}>
          <View style={screenStyles.meta}><Text style={screenStyles.metaText}>{t('importanceLabel')} · {importanceValue}</Text></View>
          <View style={screenStyles.meta}><Text style={screenStyles.metaText}>{result.page_count} {t(result.page_count === 1 ? 'pageCountSingular' : 'pageCountPlural')}</Text></View>
        </View>
        <Text style={screenStyles.fieldLabel}>{t('explanationLanguage')}</Text>
        <Text style={screenStyles.fieldValue}>{result.explanation_language}</Text>
        {result.task_plan ? <><Text style={screenStyles.fieldLabel}>{t('proposedTaskPlan')}</Text><Text style={screenStyles.fieldValue}>{result.task_plan.title}</Text></> : null}
      </View>

      <View style={screenStyles.card}>
        <Text style={screenStyles.sectionTitle}>{t('explanationSection')}</Text>
        <Text style={screenStyles.body}>{result.explanation}</Text>
        {result.next_steps.length > 0 ? <View style={screenStyles.listSection}><Text style={screenStyles.fieldLabel}>{t('nextSteps')}</Text>{result.next_steps.map((step) => <Text key={step} style={screenStyles.listItem}>•  {step}</Text>)}</View> : null}
        {result.cautions.length > 0 ? <View style={screenStyles.listSection}><Text style={screenStyles.fieldLabel}>{t('cautions')}</Text>{result.cautions.map((caution) => <Text key={caution} style={screenStyles.listItem}>•  {caution}</Text>)}</View> : null}
        {result.missing_fields.length > 0 ? <View style={screenStyles.listSection}><Text style={screenStyles.fieldLabel}>{t('missingFields')}</Text><Text style={screenStyles.listItem}>{result.missing_fields.join(' · ')}</Text></View> : null}
        {result.warning ? <Text style={screenStyles.warning}>{result.warning}</Text> : null}
        {result.candidates.length === 0 ? <Text style={screenStyles.noCandidates}>{t('noActionCandidates')}</Text> : null}
        <Pressable accessibilityRole="button" accessibilityLabel={t('originalExtractedText')} onPress={() => setOriginalTextOpen(true)} style={screenStyles.originalLink}><Text style={screenStyles.linkText}>{t('viewOriginalText')}</Text></Pressable>
      </View>

      {result.candidates.length > 0 ? <Pressable accessibilityRole="button" onPress={() => navigation.navigate(result.task_plan ? 'ProposedTaskCombo' : 'CandidateReview')} style={screenStyles.primaryButton}><Text style={screenStyles.primaryButtonText}>{candidateActionLabel}</Text></Pressable> : null}
      <Pressable accessibilityRole="button" onPress={close} style={screenStyles.secondaryButton}><Text style={screenStyles.secondaryButtonText}>{t('close')}</Text></Pressable>
    </ScrollView>

    <Modal visible={originalTextOpen} transparent animationType="slide" onRequestClose={() => setOriginalTextOpen(false)}>
      <View style={screenStyles.modalScrim}>
        <View style={screenStyles.modalSheet}>
          <View style={screenStyles.modalHeading}>
            <Text style={screenStyles.modalTitle}>{t('originalExtractedText')}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={t('closeOriginalText')} onPress={() => setOriginalTextOpen(false)} style={screenStyles.modalClose}><Text style={screenStyles.modalCloseText}>×</Text></Pressable>
          </View>
          <ScrollView><Text style={screenStyles.supporting}>{result.original_text_sample ? t('originalTextPrivacy') : t('originalTextUnavailable')}</Text><Text style={screenStyles.originalText}>{result.original_text_sample || t('noOriginalText')}</Text></ScrollView>
        </View>
      </View>
    </Modal>
  </SafeAreaView>;
}

const screenStyles = StyleSheet.create({
  safe: { backgroundColor: '#1A73E8', flex: 1 },
  canvas: { backgroundColor: '#F4F8FE', flex: 1 },
  content: { gap: 14, paddingBottom: 24, paddingHorizontal: 16 },
  header: { backgroundColor: '#1A73E8', backgroundImage: 'linear-gradient(120deg, #095CBF 0%, #1A73E8 62%, #43A5F7 100%)', marginHorizontal: -16, marginBottom: 0, minHeight: 154, overflow: 'hidden', paddingBottom: 30, paddingHorizontal: 20 },
  headerCopy: { maxWidth: 360, zIndex: 1 },
  eyebrow: { color: '#DDEEFF', fontSize: 12, fontWeight: '800', letterSpacing: 1.1 },
  headerTitle: { color: colors.white, fontSize: 27, fontWeight: '800', marginTop: 5 },
  headerSubtitle: { color: '#EAF5FF', fontSize: 14, lineHeight: 20, marginTop: 4, maxWidth: 330 },
  headerWave: { backgroundColor: '#F4F8FE', borderTopLeftRadius: '65%', borderTopRightRadius: '70%', bottom: -22, height: 34, left: '-10%', position: 'absolute', transform: [{ rotate: '-2deg' }], width: '120%' },
  card: { backgroundColor: '#FFFFFF', borderColor: '#D9E5F2', borderRadius: 14, borderWidth: 1, gap: 10, padding: 16 },
  sectionLabel: { color: '#65758B', fontSize: 12, fontWeight: '800', letterSpacing: 0.8 },
  documentTitle: { color: '#142033', fontSize: 21, fontWeight: '800', lineHeight: 28 },
  metaRow: { alignItems: 'flex-start', flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  meta: { backgroundColor: '#F3F7FC', borderColor: '#DCE8F6', borderRadius: 8, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 6 },
  metaText: { color: '#34465D', fontSize: 12, fontWeight: '700' },
  fieldLabel: { color: '#65758B', fontSize: 13, fontWeight: '700', marginTop: 3 },
  fieldValue: { color: '#142033', fontSize: 15, fontWeight: '600', lineHeight: 22 },
  sectionTitle: { color: '#142033', fontSize: 20, fontWeight: '800', lineHeight: 26 },
  body: { color: '#24354B', fontSize: 16, lineHeight: 25 },
  listSection: { gap: 5, marginTop: 3 },
  listItem: { color: '#34465D', fontSize: 14, lineHeight: 21 },
  warning: { backgroundColor: '#FFF7E8', borderLeftColor: '#E4A11B', borderLeftWidth: 3, color: '#694C12', fontSize: 13, lineHeight: 19, marginTop: 2, padding: 10 },
  originalLink: { alignSelf: 'flex-end', paddingTop: 4 },
  linkText: { color: '#176BCE', fontSize: 14, fontWeight: '700' },
  supporting: { color: '#52647A', fontSize: 14, lineHeight: 20 },
  noCandidates: { color: '#52647A', fontSize: 13, lineHeight: 19 },
  primaryButton: { alignItems: 'center', backgroundColor: '#1A73E8', borderRadius: 12, justifyContent: 'center', minHeight: 52, paddingHorizontal: 16 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', textAlign: 'center' },
  secondaryButton: { alignItems: 'center', backgroundColor: '#FFFFFF', borderColor: '#1A73E8', borderRadius: 12, borderWidth: 1.5, justifyContent: 'center', minHeight: 50 },
  secondaryButtonText: { color: '#176BCE', fontSize: 15, fontWeight: '700' },
  modalScrim: { backgroundColor: 'rgba(15, 23, 42, 0.45)', flex: 1, justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, gap: 12, maxHeight: '78%', padding: 20 },
  modalHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  modalTitle: { color: '#142033', flex: 1, fontSize: 19, fontWeight: '800' },
  modalClose: { alignItems: 'center', height: 40, justifyContent: 'center', width: 40 },
  modalCloseText: { color: '#142033', fontSize: 28, fontWeight: '600' },
  originalText: { color: '#24354B', fontSize: 15, lineHeight: 24, marginTop: 12 },
});
