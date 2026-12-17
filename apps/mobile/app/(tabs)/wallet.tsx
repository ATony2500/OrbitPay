import { View, Text, ScrollView, Pressable, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function WalletScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0f172a' }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text style={{ color: '#f1f5f9', fontSize: 22, fontWeight: '700', marginBottom: 4 }}>
          Wallet
        </Text>
        <Text style={{ color: '#64748b', fontSize: 14, marginBottom: 24 }}>
          Stellar Testnet
        </Text>

        <View style={{ backgroundColor: '#1e293b', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#334155' }}>
          <Text style={{ color: '#94a3b8', fontSize: 13, marginBottom: 16 }}>
            Mobile wallet connection uses Stellar WalletConnect. Full implementation coming in Stage 5 (AI & Mobile).
          </Text>
          <Text style={{ color: '#64748b', fontSize: 12, lineHeight: 18 }}>
            For now, use the web app at localhost:3000 to connect your Freighter wallet and access full balance and payment features.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
