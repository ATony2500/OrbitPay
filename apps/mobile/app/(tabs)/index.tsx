import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, Pressable, ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMobileAuthStore } from '../../store/authStore';
import { mobileApi } from '../../lib/api';

interface Balance { assetCode: string; balance: string; isNative: boolean }
interface Payment {
  id: string; txHash: string; from: string; to: string;
  amount: string; assetCode: string; createdAt: string; isNative: boolean;
}

const S = {
  container:  { flex: 1, backgroundColor: '#0f172a' } as const,
  header:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 } as const,
  greeting:   { color: '#94a3b8', fontSize: 14 } as const,
  title:      { color: '#f1f5f9', fontSize: 22, fontWeight: '700' as const, marginTop: 2 },
  card:       { backgroundColor: '#1e293b', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#334155' } as const,
  balanceCard:{ backgroundColor: '#1e3a5f', borderRadius: 20, padding: 24, marginBottom: 16 } as const,
  label:      { color: '#94a3b8', fontSize: 13 } as const,
  bigAmount:  { color: '#ffffff', fontSize: 36, fontWeight: '800' as const },
  subLabel:   { color: '#64748b', fontSize: 12, marginTop: 4 } as const,
  row:        { flexDirection: 'row' as const, gap: 10, marginTop: 20 },
  actionBtn:  { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, paddingVertical: 10, alignItems: 'center' as const },
  actionText: { color: '#e2e8f0', fontSize: 13, fontWeight: '600' as const },
  sectionTitle:{ color: '#f1f5f9', fontSize: 15, fontWeight: '600' as const, marginBottom: 12 },
  txRow:      { flexDirection: 'row' as const, alignItems: 'center' as const, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#1e293b' },
  txBadge:    { width: 32, height: 32, borderRadius: 16, alignItems: 'center' as const, justifyContent: 'center' as const, marginRight: 10 },
  txHash:     { color: '#cbd5e1', fontSize: 12, fontFamily: 'monospace' } as const,
  txDate:     { color: '#64748b', fontSize: 11, marginTop: 2 } as const,
  txAmount:   { marginLeft: 'auto' as const, alignItems: 'flex-end' as const },
  emptyText:  { color: '#64748b', fontSize: 13, textAlign: 'center' as const, padding: 20 },
  testnetBar: { marginTop: 16, backgroundColor: '#451a03', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#92400e' } as const,
  testnetText:{ color: '#fbbf24', fontSize: 12, textAlign: 'center' as const },
};

export default function HomeScreen() {
  const router = useRouter();
  const { token, publicKey, userName, isAuthenticated } = useMobileAuthStore();
  const [balances, setBalances] = useState<Balance[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const usdcBalance = balances.find((b) => b.assetCode === 'USDC')?.balance ?? '0.00';
  const xlmBalance  = balances.find((b) => b.isNative)?.balance ?? '0.00';

  const loadData = async (isRefresh = false) => {
    if (!token || !isAuthenticated()) return;
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const [balData, payData] = await Promise.all([
        mobileApi.get<{ balances: Balance[] }>('/wallets/balance', token),
        mobileApi.get<Payment[]>('/wallets/payments?limit=5', token),
      ]);
      setBalances(balData.balances ?? []);
      setPayments(Array.isArray(payData) ? payData : []);
    } catch { /* silent — show cached data */ }
    finally { isRefresh ? setRefreshing(false) : setLoading(false); }
  };

  useEffect(() => { loadData(); }, [token]);

  const shortKey = publicKey
    ? `${publicKey.slice(0, 6)}…${publicKey.slice(-4)}`
    : null;

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <SafeAreaView style={S.container}>
      <ScrollView
        contentContainerStyle={{ padding: 20 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor="#0ea5e9"
          />
        }
      >
        {/* Header */}
        <View style={S.header}>
          <View>
            <Text style={S.greeting}>{greeting()}</Text>
            <Text style={S.title}>{userName ?? 'OrbitPay'}</Text>
          </View>
          {shortKey && (
            <View style={{ backgroundColor: '#1e293b', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: '#334155' }}>
              <Text style={{ color: '#94a3b8', fontSize: 11, fontFamily: 'monospace' }}>{shortKey}</Text>
            </View>
          )}
        </View>

        {/* Balance card */}
        <View style={S.balanceCard}>
          <Text style={S.label}>USDC Balance</Text>
          {loading ? (
            <ActivityIndicator color="#0ea5e9" style={{ marginTop: 8 }} />
          ) : (
            <>
              <Text style={S.bigAmount}>
                ${parseFloat(usdcBalance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
              <Text style={S.subLabel}>
                {parseFloat(xlmBalance).toFixed(4)} XLM · Stellar Testnet
              </Text>
            </>
          )}

          <View style={S.row}>
            {(['Send', 'Receive', 'Invoice'] as const).map((action) => (
              <Pressable
                key={action}
                style={S.actionBtn}
                onPress={() => {
                  if (action === 'Send')    router.push('/(tabs)/pay' as never);
                  if (action === 'Receive') router.push('/receive' as never);
                  if (action === 'Invoice') router.push('/(tabs)/invoices' as never);
                }}
              >
                <Text style={S.actionText}>{action}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Connect prompt if not authenticated */}
        {!isAuthenticated() && (
          <View style={[S.card, { alignItems: 'center' }]}>
            <Text style={{ fontSize: 32, marginBottom: 12 }}>🔭</Text>
            <Text style={[S.sectionTitle, { textAlign: 'center' }]}>Connect Your Wallet</Text>
            <Text style={[S.subLabel, { textAlign: 'center', marginBottom: 16 }]}>
              Use the web app at localhost:3000 to connect Freighter, then return here.
            </Text>
          </View>
        )}

        {/* Recent activity */}
        {isAuthenticated() && (
          <View style={[S.card, { marginTop: 0 }]}>
            <Text style={S.sectionTitle}>Recent Payments</Text>
            {loading ? (
              <ActivityIndicator color="#0ea5e9" />
            ) : payments.length === 0 ? (
              <Text style={S.emptyText}>No payments yet</Text>
            ) : (
              payments.map((p) => {
                const isIn = p.to === publicKey;
                return (
                  <View key={p.id} style={S.txRow}>
                    <View style={[S.txBadge, { backgroundColor: isIn ? '#14532d33' : '#1e3a5f33' }]}>
                      <Text style={{ fontSize: 16 }}>{isIn ? '↓' : '↑'}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={S.txHash}>
                        {p.txHash.slice(0, 8)}…{p.txHash.slice(-6)}
                      </Text>
                      <Text style={S.txDate}>{new Date(p.createdAt).toLocaleString()}</Text>
                    </View>
                    <View style={S.txAmount}>
                      <Text style={{ color: isIn ? '#4ade80' : '#cbd5e1', fontWeight: '600', fontSize: 13 }}>
                        {isIn ? '+' : '-'}{parseFloat(p.amount).toFixed(2)} {p.assetCode}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}

        <View style={S.testnetBar}>
          <Text style={S.testnetText}>⚠️ Stellar Testnet — no real funds</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
