import { Pressable, ScrollView, Text, View } from 'react-native';
import { useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, PrimaryButton, SecondaryButton } from '../components/Ui';
import { useDocumentFlow } from '../document/DocumentFlowContext';
import { useDocumentScannerCapture } from '../document/useDocumentScannerCapture';
import { DOCUMENT_AI_MODE } from '../document/aiMode';
import { DOCUMENT_TYPES } from '../document/types';
import type { RootStackParamList } from '../navigation/types';
import { colors, styles } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'DocumentPreparation'>;

export function DocumentPreparationScreen({ navigation }: Props) {
  const { documentType, setDocumentType, reset, pages, addPage } = useDocumentFlow();
  const scanner = useDocumentScannerCapture(pages.length);
  const selectedType = DOCUMENT_TYPES.find((option) => option.code === documentType);
  const [documentTypeMenuOpen, setDocumentTypeMenuOpen] = useState(false);

  const goHome = () => navigation.reset({ index: 0, routes: [{ name: 'MainTabs', params: { screen: 'Home' } }] });
  const cancel = () => {
    reset();
    goHome();
  };

  const startCapture = async () => {
    const scannedPages = await scanner.scan(0);
    if (scannedPages.length === 0) return;
    scannedPages.forEach(addPage);
    navigation.replace(DOCUMENT_AI_MODE === 'mock' ? 'MockAiReview' : 'DocumentReview');
  };

  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <Text style={styles.title}>Before you capture</Text>
    <Text style={styles.subtitle}>Choose the document type and cover sensitive information before taking a photo.</Text>

    <Card>
      <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '700' }}>Protect sensitive information</Text>
      <Text style={styles.muted}>Before you capture, cover details such as your name, address, identification numbers and bank information when they are not needed for your review.</Text>
      <Text style={styles.muted}>The example below is a manual guide only. KuraLife does not detect or hide these fields automatically in this Stage 5 mock flow.</Text>
    </Card>

    <View style={{ gap: 10 }}>
      <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '700' }}>What kind of document is this?</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Document type" accessibilityState={{ expanded: documentTypeMenuOpen }} onPress={() => setDocumentTypeMenuOpen((open) => !open)} style={{ alignItems: 'center', backgroundColor: colors.surface, borderColor: documentTypeMenuOpen ? colors.primary : colors.line, borderRadius: 12, borderWidth: 1, flexDirection: 'row', justifyContent: 'space-between', minHeight: 48, paddingHorizontal: 14 }}>
        <View style={{ flex: 1, gap: 2 }}><Text style={{ color: colors.ink, fontWeight: '700' }}>{selectedType?.label ?? 'Select a document type'}</Text><Text style={styles.muted}>{selectedType?.description ?? 'Choose one option to see its matching guide.'}</Text></View>
        <Text style={{ color: colors.primary, fontSize: 18, fontWeight: '800' }}>{documentTypeMenuOpen ? '⌃' : '⌄'}</Text>
      </Pressable>
      {documentTypeMenuOpen ? <View style={{ backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 12, borderWidth: 1, gap: 4, padding: 6 }}>{DOCUMENT_TYPES.map((option) => <Pressable key={option.code} accessibilityRole="radio" accessibilityLabel={option.label} accessibilityState={{ selected: documentType === option.code }} onPress={() => { setDocumentType(option.code); setDocumentTypeMenuOpen(false); }} style={{ backgroundColor: documentType === option.code ? colors.canvas : colors.surface, borderRadius: 8, minHeight: 44, justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 8 }}><Text style={{ color: colors.ink, fontWeight: '700' }}>{option.label}</Text><Text style={styles.muted}>{option.description}</Text></Pressable>)}</View> : null}
    </View>

    <Card>
      <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '700' }}>Example cover guide</Text>
      <Text style={styles.muted}>{selectedType ? `For ${selectedType.label.toLowerCase()}, consider covering these fields:` : 'Select a document type to see a matching example.'}</Text>
      {selectedType ? <View accessibilityLabel="Example sensitive fields to cover" style={{ backgroundColor: '#F1F8F8', borderColor: colors.line, borderRadius: 10, borderWidth: 1, gap: 12, padding: 14 }}>
        {selectedType.maskFields.map((field) => <View key={field} style={{ alignItems: 'center', flexDirection: 'row', gap: 10 }}><Text style={{ color: colors.ink, flex: 1, fontSize: 13 }}>{field}</Text><View style={{ backgroundColor: '#111827', borderRadius: 2, height: 16, width: '52%' }} /></View>)}
      </View> : <View style={{ backgroundColor: colors.canvas, borderColor: colors.line, borderRadius: 10, borderWidth: 1, padding: 18 }}><Text style={styles.muted}>The sample will appear here after you choose a document type.</Text></View>}
      <Text style={styles.muted}>This is an illustration, not a real redaction preview or a privacy guarantee.</Text>
    </Card>

    {scanner.error ? <Text style={styles.error}>{scanner.error}</Text> : null}
    <PrimaryButton label={scanner.busy ? 'Opening camera…' : 'I’m ready — open camera'} onPress={() => void startCapture()} disabled={!selectedType || scanner.busy} />
    <SecondaryButton label="Cancel" onPress={cancel} />
  </ScrollView>;
}
