
import { Slot } from 'expo-router';
import { PaperProvider } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <PaperProvider>
      <Slot />
      <StatusBar style="auto" />
    </PaperProvider>
  );
}