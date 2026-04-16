// DoodleNativeModule.m
// Objective-C bridge — add to the main app target alongside DoodleNativeModule.swift

#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(DoodleNativeModule, NSObject)

RCT_EXTERN_METHOD(
  saveDrawing:(NSString *)base64String
  resolver:(RCTPromiseResolveBlock)resolve
  rejecter:(RCTPromiseRejectBlock)reject
)

@end
