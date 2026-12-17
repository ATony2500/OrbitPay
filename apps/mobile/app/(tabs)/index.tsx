import { View, Text, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0f172a' }}>
      <ScrollView
        contentContainerStyle={{ padding: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <View>
            <Text style={{ color: '#94a3b8', fontSize: 14 }}>Good morning</Text>
            <Text style={{ color: '#f1f5f9', fontSize: 22, fontWeight: '700', marginTop: 2 }}>
              OrbitPay
            </Text>
          </View>
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#1e293b', alignItems: 'center', justifyContent: 'center' }}>
            <Text>🔔</Text>
          </View>
        </View>

        {/* Balance card */}
        <View style={{ backgroundColor: '#1e3a5f', borderRadius: 20, padding: 24, marginBottom: 20 }}>
          <Text style={{ color: '#94a3b8', fontSize: 13, marginBottom: 8 }}>Total Balance</Text>
          <Text style={{ color: '#ffffff', fontSize: 36, fontWeight: '800' }}>$0.00</Text>
          <Text style={{ color: '#64748b', fontSize: 12, marginTop: 4 }}>USDC on Stellar Testnet</Text>

          <View style={{ flexDirection: 'row', marginTop: 20, gap: 10 }}>
            {['Send', 'Receive', 'Invoice'].map((action) => (
              <Pressable
                key={action}
                style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, paddingVertical: 10, alignItems: 'center' }}
              >
                <Text style={{ color: '#e2e8f0', fontSize: 13, fontWeight: '600' }}>{action}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Connect prompt */}
        <View style={{ backgroundColor: '#1e293b', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#334155', alignItems: 'center' }}>
          <Text style={{ fontSize: 32, marginBottom: 12 }}>🔭</Text>
          <Text style={{ color: '#f1f5f9', fontSize: 15, fontWeight: '600', marginBottom: 6 }}>
            No Wallet Connected
          </Text>
          <Text style={{ color: '#64748b', fontSize: 13, textAlign: 'center', lineHeight: 20 }}>
            Connect your Freighter wallet to start sending and receiving payments on Stellar.
          </Text>
          <Pressable style={{ marginTop: 16, backgroundColor: '#0ea5e9', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24 }}>
            <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>Connect Wallet</Text>
          </Pressable>
        </View>

        {/* Testnet notice */}
        <View style={{ marginTop: 20, backgroundColor: '#451a03', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#92400e' }}>
          <Text style={{ color: '#fbbf24', fontSize: 12, textAlign: 'center' }}>
            ⚠️ Running on Stellar Testnet — no real funds
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
