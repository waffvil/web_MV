import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native'
import { router } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { getDeviceId, getPairId, savePairId } from '@/lib/deviceId'

type Screen = 'home' | 'creating' | 'joining'

function generateCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase()
}

export default function PairingScreen() {
  const [screen, setScreen] = useState<Screen>('home')
  const [code, setCode] = useState('')
  const [inputCode, setInputCode] = useState('')
  const [loading, setLoading] = useState(true)

  // Check if already paired on mount
  useEffect(() => {
    getPairId().then((id) => {
      if (id) router.replace('/canvas')
      else setLoading(false)
    })
  }, [])

  async function handleCreate() {
    setLoading(true)
    const deviceId = await getDeviceId()
    const newCode = generateCode()

    const { data, error } = await supabase
      .from('pairs')
      .insert({ code: newCode, creator_id: deviceId })
      .select()
      .single()

    if (error || !data) {
      Alert.alert('Error', 'Could not create pair. Try again.')
      setLoading(false)
      return
    }

    setCode(newCode)
    setScreen('creating')
    setLoading(false)

    // Listen for partner joining
    const channel = supabase
      .channel(`pair-wait-${data.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'pairs',
          filter: `id=eq.${data.id}`,
        },
        async (payload) => {
          if (payload.new.partner_id) {
            channel.unsubscribe()
            await savePairId(data.id)
            router.replace('/canvas')
          }
        }
      )
      .subscribe()
  }

  async function handleJoin() {
    if (inputCode.trim().length < 4) return
    setLoading(true)

    const deviceId = await getDeviceId()
    const upperCode = inputCode.trim().toUpperCase()

    // Find the pair
    const { data: pair, error } = await supabase
      .from('pairs')
      .select()
      .eq('code', upperCode)
      .is('partner_id', null)
      .single()

    if (error || !pair) {
      Alert.alert('Not found', 'That code is invalid or already used.')
      setLoading(false)
      return
    }

    // Set ourselves as partner
    const { error: updateError } = await supabase
      .from('pairs')
      .update({ partner_id: deviceId })
      .eq('id', pair.id)

    if (updateError) {
      Alert.alert('Error', 'Could not join. Try again.')
      setLoading(false)
      return
    }

    await savePairId(pair.id)
    router.replace('/canvas')
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#C46B6B" size="large" />
      </View>
    )
  }

  if (screen === 'creating') {
    return (
      <View style={styles.container}>
        <Text style={styles.emoji}>💌</Text>
        <Text style={styles.title}>Share this code</Text>
        <Text style={styles.subtitle}>
          Ask your partner to enter it in the app
        </Text>
        <View style={styles.codeBox}>
          <Text style={styles.codeText}>{code}</Text>
        </View>
        <Text style={styles.waiting}>Waiting for them to join…</Text>
        <ActivityIndicator color="#C46B6B" style={{ marginTop: 16 }} />
        <TouchableOpacity onPress={() => setScreen('home')} style={styles.back}>
          <Text style={styles.backText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    )
  }

  if (screen === 'joining') {
    return (
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Text style={styles.emoji}>🔑</Text>
        <Text style={styles.title}>Enter the code</Text>
        <Text style={styles.subtitle}>
          Your partner should see a 6-letter code
        </Text>
        <TextInput
          style={styles.input}
          value={inputCode}
          onChangeText={(t) => setInputCode(t.toUpperCase())}
          placeholder="XXXXXX"
          placeholderTextColor="#C9B8AD"
          autoCapitalize="characters"
          maxLength={6}
          autoFocus
        />
        <TouchableOpacity
          style={[styles.btn, !inputCode && styles.btnDisabled]}
          onPress={handleJoin}
          disabled={!inputCode}
        >
          <Text style={styles.btnText}>Connect</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setScreen('home')} style={styles.back}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    )
  }

  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>🎨</Text>
      <Text style={styles.title}>Doodle</Text>
      <Text style={styles.subtitle}>A private canvas for two</Text>
      <TouchableOpacity style={styles.btn} onPress={handleCreate}>
        <Text style={styles.btnText}>Create a pair</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.btn, styles.btnSecondary]}
        onPress={() => setScreen('joining')}
      >
        <Text style={[styles.btnText, styles.btnTextSecondary]}>
          Enter a code
        </Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8F5',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  center: {
    flex: 1,
    backgroundColor: '#FAF8F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 56,
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#3D2B1F',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#9B8B83',
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 22,
  },
  btn: {
    backgroundColor: '#C46B6B',
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 40,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },
  btnDisabled: {
    opacity: 0.4,
  },
  btnSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#C46B6B',
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  btnTextSecondary: {
    color: '#C46B6B',
  },
  codeBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 40,
    marginBottom: 24,
    shadowColor: '#3D2B1F',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  codeText: {
    fontSize: 40,
    fontWeight: '700',
    color: '#3D2B1F',
    letterSpacing: 8,
  },
  waiting: {
    color: '#9B8B83',
    fontSize: 15,
  },
  back: {
    marginTop: 32,
  },
  backText: {
    color: '#C46B6B',
    fontSize: 16,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 24,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 8,
    color: '#3D2B1F',
    width: '100%',
    textAlign: 'center',
    marginBottom: 24,
    borderWidth: 1.5,
    borderColor: '#E8E0D5',
  },
})
