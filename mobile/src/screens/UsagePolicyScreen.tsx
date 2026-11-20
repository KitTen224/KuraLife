import { Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Card } from '../components/Ui';
import { colors, styles } from '../theme';
import { useUiLanguage } from '../localization/UiLanguageContext';
import type { RootStackParamList } from '../navigation/types';

export function UsagePolicyScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t } = useUiLanguage();
  const sections = [
    ['policyUseTitle', 'policyUse'], ['policyAiTitle', 'policyAi'], ['policyPaymentTitle', 'policyPayment'], ['policyAdviceTitle', 'policyAdvice'],
  ] as const;

  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <Pressable accessibilityRole="button" onPress={() => navigation.goBack()} style={{ alignSelf: 'flex-start', paddingVertical: 8 }}><Text style={{ color: colors.primary, fontWeight: '700' }}>‹  {t('close')}</Text></Pressable>
    <Text style={styles.title}>{t('policyTitle')}</Text>
    <View style={{ alignSelf: 'flex-start', backgroundColor: '#FFF2D7', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}><Text style={{ color: '#78520B', fontSize: 12, fontWeight: '800' }}>{t('draft')}</Text></View>
    <Text style={styles.muted}>{t('policyIntro')}</Text>
    {sections.map(([title, body]) => <Card key={title}><Text style={styles.label}>{t(title)}</Text><Text style={{ color: colors.ink, lineHeight: 22, marginTop: 8 }}>{t(body)}</Text></Card>)}
    <Card><Text style={{ color: colors.ink, lineHeight: 22 }}>{t('policyReview')}</Text></Card>
  </ScrollView>;
}
