import { View, Text, ScrollView, Pressable, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMobileAuthStore } from '../../store/authStore';

export default function ProfileScreen() {
  const { publicKey, userName, network, clearSession, isAuthenticated } = useMobileAuthStore();

  const shortKey = publicKey
    ? `${publicKey.slice(0, 10)}…${publicKey.slice(-8)}`
    : null;

  const explorerUrl = publicKey
    ? `https://stellar.expert/explorer/testnet/account/${publicKey}`
    : null;

  const LINKS = [
    { label: 'Stellar Expert Explorer', url: explorerUrl },
    { label: 'Stellar Developer Docs',  url: 'https://developers.stellar.org' },
    { label: 'Freighter Wallet',        url: 'https://www.freighter.app' },
    { label: 'Hackathon Submission',    url: 'https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail' },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0f172a' }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text style={{ color: '#f1f5f9', fontSize: 22, fontWeight: '700', marginBottom: 4 }}>Profile</Text>
        <Text style={{ color: '#64748b', fontSize: 13, marginBottom: 24 }}>Account & settings</Text>

        {/* Wallet info */}
        <View style={{ backgroundColor: '#1e293b', borderRadius: 16, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: '#334155' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#1e3a5f', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
              <Text style={{ fontSize: 22 }}>🌐</Text>
            </View>
            <View>
              <Text style={{ color: '#f1f5f9', fontSize: 16, fontWeight: '700' }}>
                {userName ?? 'OrbitPay User'}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: isAuthenticated() ? '#4ade80' : '#64748b' }} />
                <Text style={{ color: '#64748b', fontSize: 12 }}>
                  {isAuthenticated() ? 'Connected' : 'Not connected'}
                </Text>
              </View>
            </View>
          </View>

          {shortKey && (
            <View style={{ backgroundColor: '#0f172a', borderRadius: 10, padding: 12 }}>
              <Text style={{ color: '#64748b', fontSize: 11, marginBottom: 4 }}>Stellar Address</Text>
              <Text style={{ color: '#cbd5e1', fontSize: 11, fontFamily: 'monospace' }}>{shortKey}</Text>
            </View>
          )}

          {network && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
              <Text style={{ color: '#64748b', fontSize: 13 }}>Network</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#4ade80' }} />
                <Text style={{ color: '#f1f5f9', fontSize: 13 }}>Stellar {network}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Links */}
        <View style={{ backgroundColor: '#1e293b', borderRadius: 16, padding: 4, marginBottom: 16, borderWidth: 1, borderColor: '#334155' }}>
          {LINKS.filter((l) => l.url).map((link, i) => (
            <Pressable
              key={link.label}
              onPress={() => Linking.openURL(link.url!)}
              style={{
                flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
                padding: 14,
                borderBottomWidth: i < LINKS.length - 1 ? 1 : 0,
                borderBottomColor: '#334155',
              }}
            >
              <Text style={{ color: '#e2e8f0', fontSize: 14 }}>{link.label}</Text>
              <Text style={{ color: '#475569', fontSize: 16 }}>→</Text>
            </Pressable>
          ))}
        </View>

        {/* App info */}
        <View style={{ backgroundColor: '#1e293b', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#334155' }}>
          <Text style={{ color: '#64748b', fontSize: 12, marginBottom: 8 }}>About OrbitPay</Text>
          <Text style={{ color: '#94a3b8', fontSize: 13, lineHeight: 20 }}>
            Stellar-powered payments for African freelancers and businesses.
            Built for Stellar Hacks: Full Orbit 2026.
          </Text>
          <Text style={{ color: '#475569', fontSize: 11, marginTop: 8 }}>v0.1.0 · Stellar Testnet</Text>
        </View>

        {/* Disconnect */}
        {isAuthenticated() && (
          <Pressable
            onPress={clearSession}
            style={{ backgroundColor: '#1e293b', borderRadius: 14, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: '#7f1d1d' }}
          >
            <Text style={{ color: '#f87171', fontSize: 14, fontWeight: '600' }}>Disconnect Wallet</Text>
          </Pressable>
        )}

        {/* Testnet notice */}
        <View style={{ marginTop: 20, backgroundColor: '#451a03', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#92400e' }}>
          <Text style={{ color: '#fbbf24', fontSize: 12, textAlign: 'center' }}>
            ⚠️ Running on Stellar Testnet — no real funds are used
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
