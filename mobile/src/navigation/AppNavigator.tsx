import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text, View } from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { LoadingState, PrimaryButton, StateMessage } from '../components/Ui';
import { colors, styles } from '../theme';
import { DashboardScreen } from '../screens/DashboardScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { TodoScreen } from '../screens/TodoScreen';

type AuthStackParamList = { Login: undefined; Register: undefined };
type MainTabParamList = { Home: undefined; ToDo: undefined; Profile: undefined };

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MainTabs = createBottomTabNavigator<MainTabParamList>();

function SessionUnavailable() {
  const { error, retrySession, signOut } = useAuth();
  return <View style={[styles.screen, { justifyContent: 'center', padding: 20, gap: 16 }]}><Text style={styles.title}>Session unavailable</Text><StateMessage message={error || 'Reconnect to restore your session.'} actionLabel="Retry" onAction={() => void retrySession()} /><PrimaryButton label="Use another account" onPress={() => void signOut()} /></View>;
}

export function AppNavigator() {
  const { status } = useAuth();
  if (status === 'checking') return <LoadingState label="Checking session…" />;
  if (status === 'unavailable') return <SessionUnavailable />;
  if (status === 'authenticated') {
    return <MainTabs.Navigator screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.primary, tabBarLabelStyle: { fontWeight: '600' } }}><MainTabs.Screen name="Home" component={DashboardScreen} /><MainTabs.Screen name="ToDo" component={TodoScreen} /><MainTabs.Screen name="Profile" component={ProfileScreen} /></MainTabs.Navigator>;
  }
  return <AuthStack.Navigator screenOptions={{ headerShown: false }}><AuthStack.Screen name="Login" component={LoginScreen} /><AuthStack.Screen name="Register" component={RegisterScreen} /></AuthStack.Navigator>;
}
