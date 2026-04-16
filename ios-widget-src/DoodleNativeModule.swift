// DoodleNativeModule.swift
// Drop into ios/doodle-app/ (your main app's Xcode target, NOT the widget target)
// See SETUP.md Step 6 for instructions.

import Foundation
import WidgetKit

@objc(DoodleNativeModule)
class DoodleNativeModule: NSObject {

  @objc
  func saveDrawing(
    _ base64String: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    guard let data = Data(base64Encoded: base64String) else {
      reject("INVALID_DATA", "Could not decode base64 string", nil)
      return
    }

    let defaults = UserDefaults(suiteName: "group.com.doodleapp.shared")
    defaults?.set(data, forKey: "latestDrawing")
    defaults?.set(Date().timeIntervalSince1970, forKey: "lastUpdated")
    defaults?.synchronize()

    WidgetCenter.shared.reloadAllTimelines()

    resolve(true)
  }

  @objc
  static func requiresMainQueueSetup() -> Bool {
    return false
  }
}
