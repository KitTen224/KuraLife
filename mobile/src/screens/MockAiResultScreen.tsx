import { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useDocumentFlow } from '../document/DocumentFlowContext';
import type { RootStackParamList } from '../navigation/types';
import { Card, PrimaryButton, SecondaryButton, StateMessage } from '../components/Ui';
import { colors, styles } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'MockAiResult'>;

export function MockAiResultScreen({ navigation }: Props) {
  const { token } = useAuth();
  const { result, analysisSessionId, reset } = useDocumentFlow();
  const [originalTextOpen, setOriginalTextOpen] = useState(false);
  const importanceLabel = { high: 'High', medium: 'Medium', low: 'Low', unknown: 'Unknown' }[result?.importance || 'unknown'];

  const closeAndLeave = async () => {
    if (token && analysisSessionId !== null) {
      try { await api.analysis.cancel(token, analysisSessionId); } catch { /* TTL fallback keeps cleanup retryable. */ }
    }
    reset();
    navigation.reset({ index: 0, routes: [{ name: 'MainTabs', params: { screen: 'Home' } }] });
  };

  const close = () => Alert.alert('Close AI explanation?', 'No ToDo will be saved from this result.', [
    { text: 'Keep reading', style: 'cancel' },
    { text: 'Close', onPress: () => { void closeAndLeave(); } },
  ]);

  if (!result) return <ScrollView style={styles.screen} contentContainerStyle={styles.content}><StateMessage message="No analysis result is available." actionLabel="Start again" onAction={() => navigation.navigate('DocumentPreparation')} /></ScrollView>;

  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <Text style={styles.title}>AI explanation</Text>
    <Card><Text style={{ color: colors.primary, fontWeight: '800' }}>{result.mock ? 'MOCK DATA — no external AI call' : 'BACKEND ANALYSIS'}</Text><Text style={styles.muted}>{result.mock ? 'This is a local fixture. It is not a legal conclusion, translation guarantee or image-quality assessment.' : 'Review the backend analysis carefully before saving any ToDo.'}</Text><View style={{ alignItems: 'flex-start', flexDirection: 'row', gap: 8, justifyContent: 'space-between' }}><Text style={{ color: colors.ink, flex: 1, fontSize: 18, fontWeight: '700' }}>{result.document_type}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end' }}><Text style={{ backgroundColor: colors.canvas, borderColor: colors.line, borderRadius: 12, borderWidth: 1, color: colors.ink, fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 5 }}>Document</Text><Text style={{ backgroundColor: colors.canvas, borderColor: colors.line, borderRadius: 12, borderWidth: 1, color: colors.ink, fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 5 }}>{importanceLabel}</Text></View></View><Text style={styles.muted}>Explanation language: {result.explanation_language}</Text></Card>
    <Card><Text style={{ color: colors.ink, fontSize: 19, fontWeight: '700' }}>Explanation</Text><Text style={{ color: colors.ink, fontSize: 17, lineHeight: 27 }}>{result.explanation}</Text>{result.next_steps.length > 0 ? <View style={{ gap: 6 }}><Text style={{ color: colors.ink, fontWeight: '800' }}>Next steps</Text>{result.next_steps.map((step) => <Text key={step} style={styles.muted}>• {step}</Text>)}</View> : null}{result.cautions.length > 0 ? <View style={{ gap: 6 }}><Text style={{ color: colors.ink, fontWeight: '800' }}>Cautions</Text>{result.cautions.map((caution) => <Text key={caution} style={styles.muted}>• {caution}</Text>)}</View> : null}{result.warning ? <Text style={styles.error}>{result.warning}</Text> : null}<Pressable accessibilityRole="button" accessibilityLabel="View original extracted text" onPress={() => setOriginalTextOpen(true)} style={{ alignSelf: 'flex-end', paddingTop: 12 }}><Text style={{ color: colors.primary, fontWeight: '700' }}>View original text ↓</Text></Pressable></Card>
    <Modal visible={originalTextOpen} transparent animationType="slide" onRequestClose={() => setOriginalTextOpen(false)}><View style={{ backgroundColor: 'rgba(15, 23, 42, 0.45)', flex: 1, justifyContent: 'flex-end' }}><View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, gap: 12, maxHeight: '78%', padding: 20 }}><View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: colors.ink, fontSize: 18, fontWeight: '700' }}>Original extracted text</Text><Pressable accessibilityRole="button" accessibilityLabel="Close original extracted text" onPress={() => setOriginalTextOpen(false)}><Text style={{ color: colors.ink, fontSize: 22, fontWeight: '800' }}>×</Text></Pressable></View><ScrollView><Text style={styles.muted}>{result.original_text_sample ? 'This text was returned for review. It is not saved as durable user data.' : 'The analysis endpoint did not return original OCR text for this result.'}</Text><Text style={{ color: colors.ink, lineHeight: 23 }}>{result.original_text_sample || 'No original text is available.'}</Text></ScrollView></View></View></Modal>
    {result.candidates.length === 0 ? <StateMessage message="No action candidates were returned. You can close this result without creating a ToDo." /> : <PrimaryButton label={result.task_plan ? 'Review proposed task combo' : 'Review action candidates'} onPress={() => navigation.navigate(result.task_plan ? 'ProposedTaskCombo' : 'CandidateReview')} />}
    <SecondaryButton label="Close" onPress={close} />
  </ScrollView>;
}
