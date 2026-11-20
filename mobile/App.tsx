import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from './src/auth/AuthContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { UiLanguageProvider } from './src/localization/UiLanguageContext';

export default function App() {
  return (
    <AuthProvider>
      <UiLanguageProvider>
        <NavigationContainer>
          <AppNavigator />
        </NavigationContainer>
      </UiLanguageProvider>
      <StatusBar style="dark" />
    </AuthProvider>
  );
}
