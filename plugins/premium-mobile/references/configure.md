# Expo Configure

EAS build configuration, signing, app.json settings. Detection-first.

## Step 1: Detection

Check: `eas.json` exists, `eas credentials` works, `app.json` has required fields.

Present findings and ask: "Configure all missing? Or pick areas."

## Step 2: EAS Build Configuration

`eas init`

Replace `eas.json`:

{
  "cli": { "version": ">= 14.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "env": { "EXPO_PUBLIC_ENV": "development" }
    },
    "preview": {
      "distribution": "internal",
      "env": { "EXPO_PUBLIC_ENV": "preview" }
    },
    "production": {
      "autoIncrement": true,
      "env": { "EXPO_PUBLIC_ENV": "production" }
    }
  },
  "submit": {
    "production": {
      "ios": {
        "appleId": "${EXPO_APPLE_ID}",
        "ascAppId": "${EXPO_ASC_APP_ID}",
        "appleTeamId": "${EXPO_APPLE_TEAM_ID}"
      },
      "android": {
        "serviceAccountKeyPath": "${EXPO_ANDROID_SERVICE_ACCOUNT_KEY}"
      }
    }
  }
}

## Step 3: Signing

`eas credentials`

Follow prompts: select iOS bundle identifier, choose "Managed" for EAS to handle provisioning.
For Android: upload keystore or let EAS manage it.

## Step 4: app.json Required Fields

{
  "expo": {
    "name": "MyApp",
    "slug": "my-app",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "automatic",
    "scheme": "myapp",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#ffffff"
    },
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.example.myapp",
      "deploymentTarget": "26.0",
      "infoPlist": { "UIRequiresFullscreen": false }
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#ffffff"
      },
      "package": "com.example.myapp"
    },
    "plugins": ["expo-router", "react-native-revenuecat"],
    "experiments": { "typedRoutes": true }
  }
}

## Step 5: Environment Variables

Create `.env.example`:

EXPO_PUBLIC_RC_IOS_API_KEY=your_revenuecat_apple_api_key
EXPO_PUBLIC_RC_ANDROID_API_KEY=your_revenuecat_google_api_key
EXPO_PUBLIC_ENV=development
EXPO_APPLE_ID=user@example.com
EXPO_ASC_APP_ID=1234567890
EXPO_APPLE_TEAM_ID=ABCDEF1234

Real values in `.env.local` (gitignored). For CI: `eas secret:create`.

## Step 6: Verify

`eas build:configure`

Must configure without errors.
