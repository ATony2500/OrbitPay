import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, Pressable, ActivityIndicator,
  RefreshControl, Clipboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMobileAuthStore } from '../../store/authStore';
import { mobileApi } from '../../lib/api';

interface Balance { assetCode: string; balance: string; isNative: boolean; assetIssuer: string | null }

export default function WalletScreen() {
  const { token, publicKey } = useMobileAuthStore();
  const [balances, setBalances] = useState<Balance[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = async (isRefresh = false) => {
    if (!token) return;
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const data = await mobileApi.get<{ balances: Balance[] }>('/wallets/balance', token);
      setBalances(data.balances ?? []);
    } catch {}
    finally { isRefresh ? setRefreshing(false) : setLoading(false); }
  };

  useEffect(() => { load(); }, [token]);

  const copyAddress = () => {
    if (!publicKey) return;
    Clipboard.setString(publicKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0f172a' }}>
      <ScrollView
        contentContainerStyle={{ padding: 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor="#0ea5e9" />}
      >
        <Text style={{ color: '#f1f5f9', fontSize: 22, fontWeight: '700', marginBottom: 4 }}>Wallet</Text>
        <Text style={{ color: '#64748b', fontSize: 13, marginBottom: 24 }}>Stellar Testnet</Text>

        {/* Address card */}
        {publicKey && (
          <View style={{ backgroundColor: '#1e293b', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#334155' }}>
            <Text style={{ color: '#64748b', fontSize: 11, marginBottom: 6 }}>Stellar Address</Text>
            <Text style={{ color: '#cbd5e1', fontSize: 11, fontFamily: 'monospace', marginBottom: 12 }}>
              {publicKey}
            </Text>
            <Pressable
              onPress={copyAddress}
              style={{ backgroundColor: copied ? '#14532d' : '#334155', borderRadius: 10, padding: 10, alignItems: 'center' }}
            >
              <Text style={{ color: copied ? '#4ade80' : '#e2e8f0', fontSize: 13, fontWeight: '600' }}>
                {copied ? '✓ Copied' : 'Copy Address'}
              </Text>
            </Pressable>
          </View>
        )}

        {/* Balances */}
        <View style={{ backgroundColor: '#1e293b', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#334155' }}>
          <Text style={{ color: '#f1f5f9', fontSize: 15, fontWeight: '600', marginBottom: 16 }}>Balances</Text>
          {loading ? (
            <ActivityIndicator color="#0ea5e9" />
          ) : balances.length === 0 ? (
            <View>
              <Text style={{ color: '#64748b', fontSize: 13, textAlign: 'center', marginBottom: 8 }}>
                No balances found
              </Text>
              <Text style={{ color: '#475569', fontSize: 12, textAlign: 'center' }}>
                Fund via Friendbot: friendbot.stellar.org
              </Text>
            </View>
          ) : (
            balances.map((b) => (
              <View
                key={b.assetCode + (b.assetIssuer ?? '')}
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#334155' }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#1e3a5f', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>
                      {b.assetCode.slice(0, 3)}
                    </Text>
                  </View>
                  <View>
                    <Text style={{ color: '#f1f5f9', fontSize: 14, fontWeight: '600' }}>{b.assetCode}</Text>
                    <Text style={{ color: '#64748b', fontSize: 11 }}>
                      {b.isNative ? 'Native XLM' : `Issuer: ${b.assetIssuer?.slice(0, 8)}…`}
                    </Text>
                  </View>
                </View>
                <Text style={{ color: '#f1f5f9', fontSize: 15, fontWeight: '700' }}>
                  {parseFloat(b.balance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 7 })}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
