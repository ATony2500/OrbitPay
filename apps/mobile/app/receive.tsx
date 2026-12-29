import { useState } from 'react';
import { View, Text, Pressable, Share, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMobileAuthStore } from '../store/authStore';

export default function ReceiveScreen() {
  const router = useRouter();
  const { publicKey, network } = useMobileAuthStore();
  const [copied, setCopied] = useState(false);

  const shareAddress = async () => {
    if (!publicKey) return;
    try {
      await Share.share({ message: publicKey });
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      Alert.alert('Error', 'Could not open the share sheet.');
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0f172a' }}>
      <View style={{ flex: 1, padding: 20 }}>
        {/* Back */}
        <Pressable onPress={() => router.back()} style={{ marginBottom: 24 }}>
          <Text style={{ color: '#0ea5e9', fontSize: 15 }}>← Back</Text>
        </Pressable>

        <Text style={{ color: '#f1f5f9', fontSize: 22, fontWeight: '700', marginBottom: 4 }}>
          Receive Payments
        </Text>
        <Text style={{ color: '#64748b', fontSize: 13, marginBottom: 24 }}>
          Share your Stellar address to receive USDC or XLM.
        </Text>

        {publicKey ? (
          <View
            style={{
              backgroundColor: '#1e293b',
              borderRadius: 16,
              padding: 20,
              borderWidth: 1,
              borderColor: '#334155',
            }}
          >
            <Text style={{ color: '#94a3b8', fontSize: 12, marginBottom: 8 }}>
              Your public address ({network})
            </Text>
            <Text
              selectable
              style={{
                color: '#e2e8f0',
                fontSize: 13,
                fontFamily: 'monospace',
                lineHeight: 20,
              }}
            >
              {publicKey}
            </Text>

            <Pressable
              onPress={shareAddress}
              style={{
                backgroundColor: '#0ea5e9',
                borderRadius: 12,
                paddingVertical: 13,
                alignItems: 'center',
                marginTop: 20,
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>
                {copied ? 'Shared ✓' : 'Share Address'}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View
            style={{
              backgroundColor: '#1e293b',
              borderRadius: 16,
              padding: 24,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#334155',
            }}
          >
            <Text style={{ fontSize: 40, marginBottom: 12 }}>🔭</Text>
            <Text
              style={{
                color: '#f1f5f9',
                fontSize: 16,
                fontWeight: '600',
                marginBottom: 6,
              }}
            >
              No wallet connected
            </Text>
            <Text style={{ color: '#64748b', fontSize: 13, textAlign: 'center' }}>
              Connect your Freighter wallet in the web app first, then return here to see your
              address.
            </Text>
          </View>
        )}

        <View
          style={{
            marginTop: 16,
            backgroundColor: '#451a03',
            borderRadius: 12,
            padding: 12,
            borderWidth: 1,
            borderColor: '#92400e',
          }}
        >
          <Text style={{ color: '#fbbf24', fontSize: 12, textAlign: 'center' }}>
            ⚠️ Stellar Testnet — no real funds
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
