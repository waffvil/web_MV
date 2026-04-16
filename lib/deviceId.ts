import AsyncStorage from '@react-native-async-storage/async-storage'

const DEVICE_ID_KEY = 'doodle_device_id'

function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

export async function getDeviceId(): Promise<string> {
  let id = await AsyncStorage.getItem(DEVICE_ID_KEY)
  if (!id) {
    id = uuid()
    await AsyncStorage.setItem(DEVICE_ID_KEY, id)
  }
  return id
}

export async function getPairId(): Promise<string | null> {
  return AsyncStorage.getItem('doodle_pair_id')
}

export async function savePairId(pairId: string): Promise<void> {
  await AsyncStorage.setItem('doodle_pair_id', pairId)
}

export async function clearPair(): Promise<void> {
  await AsyncStorage.multiRemove(['doodle_pair_id'])
}
