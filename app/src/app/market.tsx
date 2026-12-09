import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '@/theme';
import { T } from '@/ui';

// Placeholder: lower priority than Shoot for the demo.
export default function Market() {
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg, padding: 20, gap: 8 }}>
      <T bold size={26}>Market</T>
      <T color={C.muted}>Coming soon.</T>
    </SafeAreaView>
  );
}
