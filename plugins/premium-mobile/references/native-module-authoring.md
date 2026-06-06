# Native Module Authoring -- Expo Modules API

Author Expo Modules for platform APIs. Swift/Kotlin -> JS via Expo Modules API. New Architecture compatible by default.

## When to Write a Module

**Write when:** no existing Expo package covers the API, platform API has no community RN library, need fine-grained control, or existing native code needs JS exposure.

**Don't write when:** expo-* package exists (expo-camera, expo-notifications), well-maintained RN library exists (react-native-maps), feature can be implemented purely in JS.

## Scaffold

npx create-expo-module@latest my-module-name

Select target platform(s).

## Module Structure

my-module-name/
  ios/MyModuleNameModule.swift    # Swift
  android/...                      # Kotlin (if Android)
  src/index.ts                     # JS entry
  expo-module.config.json
  package.json

## Swift Implementation

import ExpoModulesCore

public class MyModuleNameModule: Module {
  public func definition() -> ModuleDefinition {
    Name("MyModuleName")
    Constants(["PI": Double.pi])

    Function("add") { (a: Int, b: Int) -> Int in
      return a + b
    }

    AsyncFunction("fetchData") { (url: String, promise: Promise) in
      guard let requestURL = URL(string: url) else {
        promise.reject("INVALID_URL", "The URL '\(url)' is malformed")
        return
      }
      Task {
        do {
          let (data, _) = try await URLSession.shared.data(from: requestURL)
          let json = try JSONSerialization.jsonObject(with: data)
          promise.resolve(json)
        } catch {
          promise.reject("NETWORK_ERR", error.localizedDescription, error)
        }
      }
    }

    Events("onValueChanged")
    OnCreate { /* start observing */ }
    OnDestroy { /* stop observing */ }
  }
}

## TypeScript Interface

import { requireNativeModule, EventEmitter } from 'expo-modules-core';
import type { Subscription } from 'expo-modules-core';

const MyModule = requireNativeModule('MyModuleName');
export const PI: number = MyModule.PI;
export function add(a: number, b: number): number { return MyModule.add(a, b); }
export async function fetchData(url: string): Promise<unknown> { return MyModule.fetchData(url); }

const emitter = new EventEmitter(MyModule);
export function onValueChanged(listener: (value: unknown) => void): Subscription {
  return emitter.addListener('onValueChanged', listener);
}

## Error Handling

Swift:
AsyncFunction("doWork") { (promise: Promise) in
  do {
    let result = try performWork()
    promise.resolve(result)
  } catch MyError.invalidInput {
    promise.reject("INVALID_INPUT", "The input was malformed")
  } catch {
    promise.reject("UNKNOWN", error.localizedDescription, error)
  }
}

TypeScript:
try {
  const result = await MyModule.doWork();
} catch (error: unknown) {
  const code = (error as { code?: string })?.code;
  switch (code) {
    case 'INVALID_INPUT': /* handle */ break;
    default: /* handle unknown */;
  }
}

## Complex Data: Record Protocol

struct UserRecord: Record {
  @Field var id: String
  @Field var name: String
  @Field var createdAt: Double
}

AsyncFunction("getUserTyped") { (userId: String) -> UserRecord in
  return UserRecord(id: userId, name: "Alice", createdAt: Date().timeIntervalSince1970 * 1000)
}

## Thread Safety

- Function (sync) -- JS thread, keep fast
- AsyncFunction -- module serial queue, safe for long work
- UI updates: DispatchQueue.main.async { ... }

## Platform-Specific Code

#if os(iOS)
import UIKit
#endif

## Registration

In consuming app's app.json: no explicit config plugin needed if module uses expo-module.config.json with autolinking.

## Local Development

npm install ../path/to/my-module-name

## Testing

- XCTest for Swift module logic
- Dev client integration test: eas build --profile development --platform ios
