import { useState } from 'react';
import {
  View, Text, ScrollView, TextInput, Pressable, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMobileAuthStore } from '../../store/authStore';
import { mobileApi } from '../../lib/api';

type Step = 'form' | 'preparing' | 'done' | 'error';

export default function PayScreen() {
  const { token, publicKey } = useMobileAuthStore();
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount]     = useState('');
  const [asset, setAsset]       = useState<'USDC' | 'XLM'>('USDC');
  const [memo, setMemo]         = useState('');
  const [step, setStep]         = useState<Step>('form');
  const [txHash, setTxHash]     = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const isValidKey = (k: string) => /^G[A-Z2-7]{55}$/.test(k);

  const handleSend = async () => {
    if (!token || !publicKey) {
      Alert.alert('Not connected', 'Please connect your wallet via the web app first.');
      return;
    }
    if (!isValidKey(recipient)) {
      Alert.alert('Invalid address', 'Enter a valid 56-character Stellar G… address.');
      return;
    }
    if (!parseFloat(amount) || parseFloat(amount) <= 0) {
      Alert.alert('Invalid amount', 'Enter a positive amount.');
      return;
    }

    setStep('preparing');
    setErrorMsg('');

    try {
      // 1. Prepare XDR on backend
      const prepared = await mobileApi.post<{
        paymentId: string;
        transactionXdr: string;
        networkPassphrase: string;
      }>(
        '/payments/prepare',
        { recipientPublicKey: recipient, amount, assetCode: asset, memo: memo || undefined },
        token,
      );

      // Mobile wallets sign differently — for the hackathon demo we show
      // the unsigned XDR and instruct the user to sign via the web app.
      // Full WalletConnect integration is the Stage 5 mobile enhancement.
      Alert.alert(
        'Sign in Web App',
        'Mobile signing via WalletConnect is coming in the full release.\n\nTo send this payment, open the web app, go to Payments → Send, and enter the same details.',
        [{ text: 'OK', onPress: () => setStep('form') }],
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Payment failed';
      setErrorMsg(msg);
      setStep('error');
    }
  };

  const reset = () => {
    setStep('form');
    setRecipient('');
    setAmount('');
    setMemo('');
    setTxHash('');
    setErrorMsg('');
  };

  if (step === 'done') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#0f172a' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Text style={{ fontSize: 56, marginBottom: 16 }}>✅</Text>
          <Text style={{ color: '#f1f5f9', fontSize: 20, fontWeight: '700', marginBottom: 8 }}>
            Payment Sent
          </Text>
          <Text style={{ color: '#64748b', fontSize: 13, textAlign: 'center', marginBottom: 8 }}>
            Transaction hash:
          </Text>
          <Text style={{ color: '#0ea5e9', fontSize: 11, fontFamily: 'monospace', textAlign: 'center', marginBottom: 24 }}>
            {txHash}
          </Text>
          <Pressable
            onPress={reset}
            style={{ backgroundColor: '#0ea5e9', borderRadius: 14, paddingVertical: 14, paddingHorizontal: 32 }}
          >
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>Send Another</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#0f172a' }}>
      <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: '#f1f5f9', fontSize: 22, fontWeight: '700', marginBottom: 4 }}>
          Send Payment
        </Text>
        <Text style={{ color: '#64748b', fontSize: 13, marginBottom: 24 }}>
          USDC or XLM on Stellar Testnet
        </Text>

        {step === 'error' && (
          <View style={{ backgroundColor: '#450a0a', borderRadius: 12, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: '#7f1d1d' }}>
            <Text style={{ color: '#fca5a5', fontSize: 13 }}>{errorMsg}</Text>
          </View>
        )}

        {/* Form */}
        <View style={{ backgroundColor: '#1e293b', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#334155', gap: 16 }}>
          {/* Recipient */}
          <View>
            <Text style={{ color: '#94a3b8', fontSize: 12, marginBottom: 6 }}>Recipient Address *</Text>
            <TextInput
              value={recipient}
              onChangeText={setRecipient}
              placeholder="GXXXXXXXX…"
              placeholderTextColor="#475569"
              autoCapitalize="characters"
              autoCorrect={false}
              style={{
                backgroundColor: '#0f172a',
                borderRadius: 10,
                padding: 12,
                color: '#f1f5f9',
                fontSize: 12,
                fontFamily: 'monospace',
                borderWidth: 1,
                borderColor: recipient && !isValidKey(recipient) ? '#7f1d1d' : '#334155',
              }}
            />
            {recipient && !isValidKey(recipient) && (
              <Text style={{ color: '#f87171', fontSize: 11, marginTop: 4 }}>Invalid address</Text>
            )}
          </View>

          {/* Amount + Asset */}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 2 }}>
              <Text style={{ color: '#94a3b8', fontSize: 12, marginBottom: 6 }}>Amount *</Text>
              <TextInput
                value={amount}
                onChangeText={setAmount}
                placeholder="100.00"
                placeholderTextColor="#475569"
                keyboardType="decimal-pad"
                style={{ backgroundColor: '#0f172a', borderRadius: 10, padding: 12, color: '#f1f5f9', fontSize: 15, borderWidth: 1, borderColor: '#334155' }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#94a3b8', fontSize: 12, marginBottom: 6 }}>Asset</Text>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 2 }}>
                {(['USDC', 'XLM'] as const).map((a) => (
                  <Pressable
                    key={a}
                    onPress={() => setAsset(a)}
                    style={{
                      flex: 1,
                      backgroundColor: asset === a ? '#1e3a5f' : '#0f172a',
                      borderRadius: 10,
                      paddingVertical: 11,
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: asset === a ? '#0ea5e9' : '#334155',
                    }}
                  >
                    <Text style={{ color: asset === a ? '#0ea5e9' : '#94a3b8', fontSize: 12, fontWeight: '600' }}>
                      {a}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          {/* Memo */}
          <View>
            <Text style={{ color: '#94a3b8', fontSize: 12, marginBottom: 6 }}>Memo (optional)</Text>
            <TextInput
              value={memo}
              onChangeText={(t) => setMemo(t.slice(0, 28))}
              placeholder="Invoice ref, project name…"
              placeholderTextColor="#475569"
              style={{ backgroundColor: '#0f172a', borderRadius: 10, padding: 12, color: '#f1f5f9', fontSize: 13, borderWidth: 1, borderColor: '#334155' }}
            />
            <Text style={{ color: '#475569', fontSize: 11, marginTop: 4 }}>{memo.length}/28</Text>
          </View>
        </View>

        {/* Notice */}
        <View style={{ backgroundColor: '#1c1917', borderRadius: 12, padding: 14, marginTop: 16, borderWidth: 1, borderColor: '#44403c' }}>
          <Text style={{ color: '#a8a29e', fontSize: 12, lineHeight: 18 }}>
            📱 Mobile signing uses WalletConnect. For the hackathon demo, use the web app to sign and broadcast transactions. The mobile app displays your balances and history from the same backend.
          </Text>
        </View>

        {/* Send button */}
        <Pressable
          onPress={handleSend}
          disabled={step === 'preparing'}
          style={{
            backgroundColor: step === 'preparing' ? '#1e3a5f' : '#0ea5e9',
            borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 20,
          }}
        >
          {step === 'preparing' ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>
              Send {amount ? `${amount} ${asset}` : 'Payment'}
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
