import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text, View } from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { LoadingState, PrimaryButton, StateMessage } from '../components/Ui';
import { DocumentFlowProvider } from '../document/DocumentFlowContext';
import { colors, styles } from '../theme';
import { DashboardScreen } from '../screens/DashboardScreen';
import { DocumentPreparationScreen } from '../screens/DocumentPreparationScreen';
import { DocumentReviewScreen } from '../screens/DocumentReviewScreen';
import { MockAiReviewScreen } from '../screens/MockAiReviewScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { MockAiResultScreen } from '../screens/MockAiResultScreen';
import { CandidateReviewScreen } from '../screens/CandidateReviewScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { TodoScreen } from '../screens/TodoScreen';
import { PaymentsScreen } from '../screens/PaymentsScreen';
import { UsagePolicyScreen } from '../screens/UsagePolicyScreen';
import { useUiLanguage } from '../localization/UiLanguageContext';
import type { MainTabParamList, RootStackParamList } from './types';

type AuthStackParamList = { Login: undefined; Register: undefined };

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MainTabs = createBottomTabNavigator<MainTabParamList>();
const RootStack = createNativeStackNavigator<RootStackParamList>();

function TabIcon({ name, color, focused }: { name: 'home' | 'todo' | 'payments' | 'profile'; color: string; focused: boolean }) {
  const line = { backgroundColor: color };
  const outline = { borderColor: color, borderWidth: 2 };
  return (
    <View accessible={false} style={{ alignItems: 'center', backgroundColor: name === 'home' && focused ? '#EAF3FF' : 'transparent', borderRadius: 12, height: 28, justifyContent: 'center', width: 31 }}>
      {name === 'home' ? <View style={{ alignItems: 'center', height: 22, justifyContent: 'flex-end', width: 24 }}>
        <View style={{ borderColor: color, borderLeftWidth: 2, borderTopWidth: 2, height: 13, position: 'absolute', top: 0, transform: [{ rotate: '45deg' }], width: 13 }} />
        <View style={[outline, { borderTopWidth: 0, borderTopLeftRadius: 3, borderTopRightRadius: 3, height: 12, width: 18 }]} />
      </View> : null}
      {name === 'todo' ? <View style={[outline, { borderRadius: 4, height: 20, justifyContent: 'center', paddingHorizontal: 4, paddingTop: 4, width: 17 }]}>
        <View style={[line, { borderRadius: 1, height: 2, marginBottom: 3, width: 7 }]} /><View style={[line, { borderRadius: 1, height: 2, marginBottom: 3, width: 7 }]} /><View style={[line, { borderRadius: 1, height: 2, width: 7 }]} />
      </View> : null}
      {name === 'payments' ? <View style={[outline, { borderRadius: 5, height: 16, justifyContent: 'center', width: 23 }]}>
        <View style={{ alignItems: 'center', borderColor: color, borderBottomLeftRadius: 5, borderBottomWidth: 2, borderLeftWidth: 2, borderTopLeftRadius: 5, borderTopWidth: 2, height: 9, justifyContent: 'center', position: 'absolute', right: -2, top: 3, width: 10 }}><View style={[line, { borderRadius: 3, height: 3, width: 3 }]} /></View>
      </View> : null}
      {name === 'profile' ? <View style={{ alignItems: 'center', height: 22, justifyContent: 'space-between', width: 20 }}>
        <View style={[outline, { borderRadius: 8, height: 9, width: 9 }]} /><View style={[outline, { borderBottomWidth: 0, borderTopLeftRadius: 10, borderTopRightRadius: 10, height: 9, width: 18 }]} />
      </View> : null}
    </View>
  );
}

function MainTabsNavigator() {
  const { t } = useUiLanguage();
  return <MainTabs.Navigator screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.primary, tabBarLabelStyle: { fontWeight: '600' } }}><MainTabs.Screen name="Home" component={DashboardScreen} options={{ title: t('home'), tabBarLabel: t('home'), tabBarActiveTintColor: '#1A73E8', tabBarIcon: ({ color, focused }) => <TabIcon name="home" color={color} focused={focused} /> }} /><MainTabs.Screen name="ToDo" component={TodoScreen} options={{ title: t('todoTab'), tabBarLabel: t('todoTab'), tabBarIcon: ({ color, focused }) => <TabIcon name="todo" color={color} focused={focused} /> }} /><MainTabs.Screen name="Payments" component={PaymentsScreen} options={{ title: t('bills'), tabBarLabel: t('bills'), tabBarIcon: ({ color, focused }) => <TabIcon name="payments" color={color} focused={focused} /> }} /><MainTabs.Screen name="Profile" component={ProfileScreen} options={{ title: t('profile'), tabBarLabel: t('profile'), tabBarIcon: ({ color, focused }) => <TabIcon name="profile" color={color} focused={focused} /> }} /></MainTabs.Navigator>;
}
function SessionUnavailable() {
  const { error, retrySession, signOut } = useAuth();
  const { t } = useUiLanguage();
  return <View style={[styles.screen, { justifyContent: 'center', padding: 20, gap: 16 }]}><Text style={styles.title}>{t('sessionUnavailable')}</Text><StateMessage message={error || t('reconnectToRestore')} actionLabel={t('retry')} onAction={() => void retrySession()} /><PrimaryButton label={t('useAnotherAccount')} onPress={() => void signOut()} /></View>;
}

function AuthenticatedApp() {
  return <DocumentFlowProvider><RootStack.Navigator screenOptions={{ headerShown: false }}><RootStack.Screen name="MainTabs" component={MainTabsNavigator} /><RootStack.Screen name="DocumentPreparation" component={DocumentPreparationScreen} /><RootStack.Screen name="DocumentReview" component={DocumentReviewScreen} /><RootStack.Screen name="MockAiReview" component={MockAiReviewScreen} /><RootStack.Screen name="MockAiResult" component={MockAiResultScreen} /><RootStack.Screen name="ProposedTaskCombo" component={CandidateReviewScreen} /><RootStack.Screen name="CandidateReview" component={CandidateReviewScreen} /><RootStack.Screen name="UsagePolicy" component={UsagePolicyScreen} /></RootStack.Navigator></DocumentFlowProvider>;
}

export function AppNavigator() {
  const { status } = useAuth();
  const { t } = useUiLanguage();
  if (status === 'checking') return <LoadingState label={t('checkingSession')} />;
  if (status === 'unavailable') return <SessionUnavailable />;
  if (status === 'authenticated') return <AuthenticatedApp />;
  return <AuthStack.Navigator screenOptions={{ headerShown: false }}><AuthStack.Screen name="Login" component={LoginScreen} /><AuthStack.Screen name="Register" component={RegisterScreen} /></AuthStack.Navigator>;
}
