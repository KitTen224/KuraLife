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

function MainTabsNavigator() {
  const { t } = useUiLanguage();
  return <MainTabs.Navigator screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.primary, tabBarLabelStyle: { fontWeight: '600' } }}><MainTabs.Screen name="Home" component={DashboardScreen} options={{ title: t('home'), tabBarLabel: t('home') }} /><MainTabs.Screen name="ToDo" component={TodoScreen} options={{ title: t('todoTab'), tabBarLabel: t('todoTab') }} /><MainTabs.Screen name="Payments" component={PaymentsScreen} options={{ title: t('bills'), tabBarLabel: t('bills') }} /><MainTabs.Screen name="Profile" component={ProfileScreen} options={{ title: t('profile'), tabBarLabel: t('profile') }} /></MainTabs.Navigator>;
}
function SessionUnavailable() {
  const { error, retrySession, signOut } = useAuth();
  return <View style={[styles.screen, { justifyContent: 'center', padding: 20, gap: 16 }]}><Text style={styles.title}>Session unavailable</Text><StateMessage message={error || 'Reconnect to restore your session.'} actionLabel="Retry" onAction={() => void retrySession()} /><PrimaryButton label="Use another account" onPress={() => void signOut()} /></View>;
}

function AuthenticatedApp() {
  return <DocumentFlowProvider><RootStack.Navigator screenOptions={{ headerShown: false }}><RootStack.Screen name="MainTabs" component={MainTabsNavigator} /><RootStack.Screen name="DocumentPreparation" component={DocumentPreparationScreen} /><RootStack.Screen name="DocumentReview" component={DocumentReviewScreen} /><RootStack.Screen name="MockAiReview" component={MockAiReviewScreen} /><RootStack.Screen name="MockAiResult" component={MockAiResultScreen} /><RootStack.Screen name="ProposedTaskCombo" component={CandidateReviewScreen} /><RootStack.Screen name="CandidateReview" component={CandidateReviewScreen} /><RootStack.Screen name="UsagePolicy" component={UsagePolicyScreen} /></RootStack.Navigator></DocumentFlowProvider>;
}

export function AppNavigator() {
  const { status } = useAuth();
  if (status === 'checking') return <LoadingState label="Checking session…" />;
  if (status === 'unavailable') return <SessionUnavailable />;
  if (status === 'authenticated') return <AuthenticatedApp />;
  return <AuthStack.Navigator screenOptions={{ headerShown: false }}><AuthStack.Screen name="Login" component={LoginScreen} /><AuthStack.Screen name="Register" component={RegisterScreen} /></AuthStack.Navigator>;
}
