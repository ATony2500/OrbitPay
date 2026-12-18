import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, Pressable, ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMobileAuthStore } from '../../store/authStore';
import { mobileApi } from '../../lib/api';

interface Invoice {
  id: string;
  invoiceNumber: string;
  clientName: string;
  amount: string;
  currency: string;
  status: 'PENDING' | 'PAID' | 'OVERDUE' | 'CANCELLED' | 'DRAFT';
  dueDate: string;
  paymentLink?: string;
}

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  PENDING:   { bg: '#422006', text: '#fbbf24' },
  PAID:      { bg: '#14532d', text: '#4ade80' },
  OVERDUE:   { bg: '#450a0a', text: '#f87171' },
  CANCELLED: { bg: '#1e293b', text: '#64748b' },
  DRAFT:     { bg: '#1e293b', text: '#64748b' },
};

export default function InvoicesScreen() {
  const { token, isAuthenticated } = useMobileAuthStore();
  const [invoices, setInvoices]   = useState<Invoice[]>([]);
  const [loading, setLoading]     = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter]       = useState<string>('');

  const load = async (isRefresh = false) => {
    if (!token || !isAuthenticated()) return;
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const params = filter ? `?status=${filter}` : '';
      const data = await mobileApi.get<{ items: Invoice[] }>(`/invoices${params}`, token);
      setInvoices(data.items ?? []);
    } catch {}
    finally { isRefresh ? setRefreshing(false) : setLoading(false); }
  };

  useEffect(() => { load(); }, [token, filter]);

  const FILTERS = [
    { label: 'All',     value: '' },
    { label: 'Pending', value: 'PENDING' },
    { label: 'Paid',    value: 'PAID' },
    { label: 'Overdue', value: 'OVERDUE' },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0f172a' }}>
      <ScrollView
        contentContainerStyle={{ padding: 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor="#0ea5e9" />}
      >
        <Text style={{ color: '#f1f5f9', fontSize: 22, fontWeight: '700', marginBottom: 4 }}>Invoices</Text>
        <Text style={{ color: '#64748b', fontSize: 13, marginBottom: 20 }}>Payment requests</Text>

        {/* Filter pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {FILTERS.map((f) => (
              <Pressable
                key={f.value}
                onPress={() => setFilter(f.value)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 20,
                  backgroundColor: filter === f.value ? '#1e3a5f' : '#1e293b',
                  borderWidth: 1,
                  borderColor: filter === f.value ? '#0ea5e9' : '#334155',
                }}
              >
                <Text style={{ color: filter === f.value ? '#0ea5e9' : '#94a3b8', fontSize: 13, fontWeight: '600' }}>
                  {f.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        {!isAuthenticated() ? (
          <View style={{ backgroundColor: '#1e293b', borderRadius: 16, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: '#334155' }}>
            <Text style={{ color: '#64748b', fontSize: 13, textAlign: 'center' }}>
              Connect your wallet in the web app to view invoices.
            </Text>
          </View>
        ) : loading ? (
          <ActivityIndicator color="#0ea5e9" style={{ marginTop: 40 }} />
        ) : invoices.length === 0 ? (
          <View style={{ backgroundColor: '#1e293b', borderRadius: 16, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: '#334155' }}>
            <Text style={{ fontSize: 36, marginBottom: 12 }}>📄</Text>
            <Text style={{ color: '#94a3b8', fontSize: 14, fontWeight: '600', marginBottom: 6 }}>
              No invoices yet
            </Text>
            <Text style={{ color: '#64748b', fontSize: 12, textAlign: 'center' }}>
              Create your first invoice in the web app to get started.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {invoices.map((inv) => {
              const sc = STATUS_COLORS[inv.status] ?? STATUS_COLORS.DRAFT;
              return (
                <View
                  key={inv.id}
                  style={{ backgroundColor: '#1e293b', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#334155' }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                    <Text style={{ color: '#0ea5e9', fontSize: 12, fontFamily: 'monospace', fontWeight: '600' }}>
                      {inv.invoiceNumber}
                    </Text>
                    <View style={{ backgroundColor: sc.bg, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 }}>
                      <Text style={{ color: sc.text, fontSize: 11, fontWeight: '600' }}>{inv.status}</Text>
                    </View>
                  </View>
                  <Text style={{ color: '#f1f5f9', fontSize: 15, fontWeight: '600', marginBottom: 4 }}>
                    {inv.clientName}
                  </Text>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ color: '#64748b', fontSize: 12 }}>
                      Due {new Date(inv.dueDate).toLocaleDateString()}
                    </Text>
                    <Text style={{ color: '#f1f5f9', fontSize: 16, fontWeight: '700' }}>
                      {parseFloat(inv.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}{' '}
                      <Text style={{ color: '#64748b', fontSize: 12, fontWeight: '400' }}>{inv.currency}</Text>
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
