import React, { useEffect, useRef, useState, useCallback } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native'
import { Image } from 'expo-image'
import { supabase } from '@/lib/supabase'
import { getDeviceId, getPairId, clearPair } from '@/lib/deviceId'
import { saveDrawingToWidget } from '@/lib/widgetBridge'
import DrawingCanvas, {
  DrawingCanvasHandle,
  CANVAS_SIZE,
} from '@/components/DrawingCanvas'
import { router } from 'expo-router'
import * as FileSystem from 'expo-file-system'

const COLORS = [
  { hex: '#3D2B1F', label: 'Ink' },
  { hex: '#C46B6B', label: 'Rose' },
  { hex: '#6B8F71', label: 'Sage' },
  { hex: '#4A6FA5', label: 'Blue' },
  { hex: '#9B7CC4', label: 'Lavender' },
]

const WIDTHS = [2, 4, 8, 14]

export default function CanvasScreen() {
  const canvasRef = useRef<DrawingCanvasHandle>(null)
  const [color, setColor] = useState(COLORS[0].hex)
  const [strokeWidth, setStrokeWidth] = useState(4)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [receivedUrl, setReceivedUrl] = useState<string | null>(null)
  const [pairId, setPairId] = useState<string | null>(null)
  const [deviceId, setDeviceId] = useState<string | null>(null)

  useEffect(() => {
    async function init() {
      const [pid, did] = await Promise.all([getPairId(), getDeviceId()])
      if (!pid) {
        router.replace('/')
        return
      }
      setPairId(pid)
      setDeviceId(did)

      // Load last received drawing
      const { data } = await supabase
        .from('drawings')
        .select()
        .eq('pair_id', pid)
        .neq('sender_id', did)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      if (data) {
        const { data: urlData } = supabase.storage
          .from('drawings')
          .getPublicUrl(data.image_path)
        setReceivedUrl(urlData.publicUrl)
      }
    }
    init()
  }, [])

  // Realtime subscription
  useEffect(() => {
    if (!pairId || !deviceId) return

    const channel = supabase
      .channel(`drawings-${pairId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'drawings',
          filter: `pair_id=eq.${pairId}`,
        },
        async (payload) => {
          const drawing = payload.new as { sender_id: string; image_path: string }
          if (drawing.sender_id === deviceId) return // ignore own sends

          const { data: urlData } = supabase.storage
            .from('drawings')
            .getPublicUrl(drawing.image_path)

          setReceivedUrl(urlData.publicUrl)

          // Download & push to widget
          try {
            const tmpPath = FileSystem.cacheDirectory + 'latest_widget.png'
            await FileSystem.downloadAsync(urlData.publicUrl, tmpPath)
            const base64 = await FileSystem.readAsStringAsync(tmpPath, {
              encoding: FileSystem.EncodingType.Base64,
            })
            await saveDrawingToWidget(base64)
          } catch (e) {
            console.warn('Widget push failed:', e)
          }
        }
      )
      .subscribe()

    return () => {
      channel.unsubscribe()
    }
  }, [pairId, deviceId])

  const handleSend = useCallback(async () => {
    if (!canvasRef.current || !pairId || !deviceId) return
    if (!canvasRef.current.hasStrokes()) {
      Alert.alert('Nothing to send', 'Draw something first!')
      return
    }

    setSending(true)
    try {
      const base64 = await canvasRef.current.capture()
      const path = `${pairId}/${Date.now()}.png`

      // Convert base64 to blob via fetch
      const dataUri = `data:image/png;base64,${base64}`
      const res = await fetch(dataUri)
      const blob = await res.blob()

      const { error: uploadError } = await supabase.storage
        .from('drawings')
        .upload(path, blob, { contentType: 'image/png' })

      if (uploadError) throw uploadError

      const { error: insertError } = await supabase
        .from('drawings')
        .insert({ pair_id: pairId, sender_id: deviceId, image_path: path })

      if (insertError) throw insertError

      canvasRef.current.clear()
      setSent(true)
      setTimeout(() => setSent(false), 2000)
    } catch (e) {
      Alert.alert('Send failed', 'Please try again.')
      console.error(e)
    } finally {
      setSending(false)
    }
  }, [pairId, deviceId])

  async function handleDisconnect() {
    Alert.alert('Disconnect', 'Leave this pair and start fresh?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Disconnect',
        style: 'destructive',
        onPress: async () => {
          await clearPair()
          router.replace('/')
        },
      },
    ])
  }

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Doodle 💌</Text>
        <TouchableOpacity onPress={handleDisconnect}>
          <Text style={styles.disconnect}>Disconnect</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} bounces={false}>
        {/* Received drawing */}
        <View style={styles.receivedSection}>
          <Text style={styles.sectionLabel}>From them ✨</Text>
          <View style={styles.receivedBox}>
            {receivedUrl ? (
              <Image
                source={{ uri: receivedUrl }}
                style={styles.receivedImage}
                contentFit="contain"
              />
            ) : (
              <Text style={styles.emptyReceived}>
                Nothing yet… send them something first 🥺
              </Text>
            )}
          </View>
        </View>

        {/* Canvas */}
        <View style={styles.canvasSection}>
          <Text style={styles.sectionLabel}>Your doodle ✏️</Text>
          <DrawingCanvas
            ref={canvasRef}
            color={color}
            strokeWidth={strokeWidth}
          />
        </View>

        {/* Color picker */}
        <View style={styles.toolRow}>
          {COLORS.map((c) => (
            <TouchableOpacity
              key={c.hex}
              onPress={() => setColor(c.hex)}
              style={[
                styles.colorDot,
                { backgroundColor: c.hex },
                color === c.hex && styles.colorDotSelected,
              ]}
            />
          ))}
        </View>

        {/* Stroke width picker */}
        <View style={styles.toolRow}>
          {WIDTHS.map((w) => (
            <TouchableOpacity
              key={w}
              onPress={() => setStrokeWidth(w)}
              style={[
                styles.widthBtn,
                strokeWidth === w && styles.widthBtnSelected,
              ]}
            >
              <View
                style={[
                  styles.widthDot,
                  { width: w * 2, height: w * 2, backgroundColor: color },
                ]}
              />
            </TouchableOpacity>
          ))}
        </View>

        {/* Actions */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.clearBtn}
            onPress={() => canvasRef.current?.clear()}
          >
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.sendBtn, sending && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={sending}
          >
            {sending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.sendText}>{sent ? 'Sent! 💕' : 'Send'}</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#3D2B1F',
  },
  disconnect: {
    fontSize: 14,
    color: '#C46B6B',
  },
  scroll: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  sectionLabel: {
    fontSize: 13,
    color: '#9B8B83',
    fontWeight: '500',
    marginBottom: 8,
    alignSelf: 'flex-start',
  },
  receivedSection: {
    width: '100%',
    marginBottom: 20,
  },
  receivedBox: {
    width: '100%',
    height: 160,
    backgroundColor: '#FFFDF9',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E8E0D5',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  receivedImage: {
    width: '100%',
    height: '100%',
  },
  emptyReceived: {
    color: '#C9B8AD',
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  canvasSection: {
    width: '100%',
    marginBottom: 16,
    alignItems: 'center',
  },
  toolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  colorDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  colorDotSelected: {
    borderWidth: 3,
    borderColor: '#3D2B1F',
  },
  widthBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E8E0D5',
  },
  widthBtnSelected: {
    borderColor: '#3D2B1F',
    borderWidth: 2,
  },
  widthDot: {
    borderRadius: 99,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
    width: '100%',
  },
  clearBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E8E0D5',
  },
  clearText: {
    color: '#9B8B83',
    fontSize: 17,
    fontWeight: '600',
  },
  sendBtn: {
    flex: 2,
    paddingVertical: 16,
    borderRadius: 20,
    backgroundColor: '#C46B6B',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.6,
  },
  sendText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
})
