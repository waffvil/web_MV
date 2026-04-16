import { NativeModules, Platform } from 'react-native'

const { DoodleNativeModule } = NativeModules

/**
 * Saves a base64 PNG to the App Group shared container and reloads the widget.
 * Only works on iOS after expo prebuild + the native files are added in Xcode.
 */
export async function saveDrawingToWidget(base64Image: string): Promise<void> {
  if (Platform.OS !== 'ios') return
  if (!DoodleNativeModule) {
    console.warn('DoodleNativeModule not available — widget will not update')
    return
  }
  try {
    await DoodleNativeModule.saveDrawing(base64Image)
  } catch (e) {
    console.warn('Widget update failed:', e)
  }
}
