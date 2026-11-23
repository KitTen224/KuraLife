import { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useDocumentFlow } from '../document/DocumentFlowContext';
import { useDocumentScannerCapture } from '../document/useDocumentScannerCapture';
import { DOCUMENT_AI_MODE } from '../document/aiMode';
import { DOCUMENT_TYPES } from '../document/types';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'DocumentPreparation'>;
const brand = '#1A73E8';
const icons = {
  shield: require('../../assets/preparation/shield.png'),
  file: require('../../assets/preparation/file.png'),
  photo: require('../../assets/preparation/photo.png'),
};

function IconTile({ name }: { name: keyof typeof icons }) {
  return <View style={s.tile}><Image accessible={false} source={icons[name]} style={s.icon} /></View>;
}

export function DocumentPreparationScreen({ navigation }: Props) {
  const { documentType, setDocumentType, reset, pages, addPage } = useDocumentFlow();
  const scanner = useDocumentScannerCapture(pages.length);
  const selected = DOCUMENT_TYPES.find(option => option.code === documentType);
  const [expanded, setExpanded] = useState(false);
  const scanPending = useRef(false);
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const isSchool = documentType === 'school_document';
  const disabled = !selected || scanner.busy;

  function cancel() {
    reset();
    navigation.reset({ index: 0, routes: [{ name: 'MainTabs', params: { screen: 'Home' } }] });
  }

  async function startCapture() {
    if (disabled || scanPending.current) return;
    scanPending.current = true;
    try {
      const captured = await scanner.scan(0);
      if (!captured.length) return;
      captured.forEach(addPage);
      navigation.replace(DOCUMENT_AI_MODE === 'mock' ? 'MockAiReview' : 'DocumentReview');
    } finally {
      scanPending.current = false;
    }
  }

  return <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}>
    <StatusBar style="light" />
    <View style={[s.header, { paddingTop: insets.top + 10 }]}>
      <View style={s.row}>
        <Text accessibilityRole="header" style={s.title}>Before you capture</Text>
        {width / fontScale >= 360 && <Image accessible={false} source={require('../../assets/preparation/capture.png')} style={s.art} />}
      </View>
      <Text style={s.subtitle}>Choose the document type and cover sensitive information before taking a photo.</Text>
    <View pointerEvents="none" style={s.wave} />
    </View>

    <View style={s.body}>
      <View style={[s.card, s.row]}>
        <IconTile name="shield" />
        <View style={s.privacy}><Text style={s.heading}>Protect sensitive information</Text>
          <Text style={s.copy}>Cover private details that aren’t needed for your review before you take a photo.</Text>
        </View>
      </View>

      <View style={s.group}>
        <Text style={s.heading}>What kind of document is this?</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Document type: ${selected?.label ?? 'not selected'}`} accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)} style={[s.card, s.row, s.selector]}>
          <IconTile name="file" /><Text style={[s.value, s.fill]}>{selected?.label ?? 'Select a document type'}</Text>
          <View style={[s.chevron, expanded && s.up]} />
        </Pressable>
        {expanded && <View style={[s.card, s.menu]}>
          {DOCUMENT_TYPES.map(option => <Pressable key={option.code} accessibilityRole="radio" accessibilityState={{ selected: documentType === option.code }}
            onPress={() => { setDocumentType(option.code); setExpanded(false); scanner.clearError(); }}
            style={[s.option, option.code === documentType && s.selected]}>
            <Text style={s.value}>{option.label}</Text>
          </Pressable>)}
        </View>}
      </View>

      <View style={[s.card, s.guide]}>
        <View style={s.row}><IconTile name="photo" /><Text style={[s.heading, s.fill]}>Example cover guide</Text></View>
        {isSchool && <Image source={require('../../assets/preparation/school-notice.jpg')} resizeMode="contain" accessible
          accessibilityLabel="School notice with Student name, Student ID and Class fully covered." style={s.paper} />}
        <Text style={s.note}>{selected ? `Cover these fields: ${selected.maskFields.join(', ')}.` : 'Choose a document type to see its cover guide.'}</Text>
      </View>

      {scanner.error && <Text accessibilityRole="alert" style={s.error}>{scanner.error}</Text>}
      <View style={s.group}>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled, busy: scanner.busy }} disabled={disabled} onPress={startCapture}
          style={({ pressed }) => [s.button, s.primary, disabled && s.disabled, pressed && s.pressed]}>
          <Image accessible={false} source={require('../../assets/preparation/camera.png')} style={s.icon} />
          <Text style={s.primaryLabel}>{scanner.busy ? 'Opening camera…' : 'I’m ready — open camera'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={cancel} style={({ pressed }) => [s.button, s.secondary, pressed && s.pressed]}>
          <Text style={s.secondaryLabel}>Cancel</Text>
        </Pressable>
      </View>
    </View>
  </ScrollView>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F3F8FE' },
  header: { paddingHorizontal: 16, paddingBottom: 34, overflow: 'hidden', backgroundColor: brand, backgroundImage: 'linear-gradient(120deg, #095CBF 0%, #1A73E8 62%, #43A5F7 100%)' },
  wave: { position: 'absolute', bottom: -22, left: '-10%', width: '120%', height: 34, borderTopLeftRadius: '65%', borderTopRightRadius: '70%', backgroundColor: '#F3F8FE', transform: [{ rotate: '-2deg' }] },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1, color: 'white', fontWeight: '700', fontSize: 26 },
  art: { width: 60, height: 60 },
  subtitle: { marginTop: 6, color: 'white', fontSize: 15, lineHeight: 21 },
  body: { gap: 16, paddingHorizontal: 16, paddingTop: 4 },
  card: { backgroundColor: 'white', borderRadius: 14, borderWidth: 1, borderColor: '#DCE8F6', padding: 14, boxShadow: '0 2px 5px rgba(25,59,115,0.10)' },
  tile: { width: 38, height: 38, borderRadius: 9, backgroundColor: '#EAF3FF', alignItems: 'center', justifyContent: 'center' },
  icon: { width: 25, height: 25 },
  privacy: { flex: 1, gap: 4, borderLeftWidth: 1, borderColor: '#DCE8F6', paddingLeft: 12 },
  heading: { fontSize: 18, fontWeight: '700', color: '#142033' },
  copy: { color: '#4E5F78', fontSize: 14, lineHeight: 20 },
  group: { gap: 8 },
  selector: { minHeight: 52, paddingVertical: 7 },
  fill: { flex: 1 },
  value: { color: '#142033', fontSize: 16, fontWeight: '600' },
  chevron: { width: 10, height: 10, marginRight: 5, borderRightWidth: 2, borderBottomWidth: 2, borderColor: brand, transform: [{ rotate: '45deg' }] },
  up: { transform: [{ rotate: '225deg' }] },
  menu: { padding: 4 },
  option: { minHeight: 46, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 9 },
  selected: { backgroundColor: '#EAF3FF' },
  guide: { gap: 10 },
  paper: { width: '100%', height: undefined, aspectRatio: 772 / 485, borderRadius: 8 },
  note: { backgroundColor: '#EAF3FF', borderRadius: 8, padding: 10, color: '#29435E', fontSize: 14, lineHeight: 20 },
  button: { minHeight: 49, padding: 10, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  primary: { backgroundColor: brand },
  disabled: { backgroundColor: '#617690' },
  secondary: { backgroundColor: 'white', borderColor: brand, borderWidth: 1.5 },
  pressed: { opacity: 0.8 },
  primaryLabel: { flexShrink: 1, fontSize: 16, fontWeight: '700', color: 'white' },
  secondaryLabel: { fontSize: 16, fontWeight: '700', color: brand },
  error: { color: '#A3232B', fontSize: 14 },
});
