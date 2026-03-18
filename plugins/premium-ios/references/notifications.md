# Notification Code Templates

Reference templates for iOS notification architecture. Used by `/premium-ios-notifications`.

## NotificationManager

```swift
import UserNotifications

@MainActor
final class NotificationManager: ObservableObject {
    static let shared = NotificationManager()

    @Published var authorizationStatus: UNAuthorizationStatus = .notDetermined

    func requestAuthorization(provisional: Bool = false) async throws -> Bool {
        let options: UNAuthorizationOptions = provisional
            ? [.alert, .sound, .badge, .provisional]
            : [.alert, .sound, .badge]
        let granted = try await UNUserNotificationCenter.current().requestAuthorization(options: options)
        await refreshStatus()
        if granted { await registerForRemoteNotifications() }
        return granted
    }

    func refreshStatus() async {
        let settings = await UNUserNotificationCenter.current().notificationSettings()
        authorizationStatus = settings.authorizationStatus
    }

    private func registerForRemoteNotifications() async {
        await MainActor.run { UIApplication.shared.registerForRemoteNotifications() }
    }
}
```

## Local Notification Scheduling

```swift
extension NotificationManager {
    func scheduleLocal(
        id: String,
        title: String,
        body: String,
        trigger: UNNotificationTrigger,
        categoryIdentifier: String? = nil
    ) async throws {
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = .default
        if let category = categoryIdentifier {
            content.categoryIdentifier = category
        }
        let request = UNNotificationRequest(identifier: id, content: content, trigger: trigger)
        try await UNUserNotificationCenter.current().add(request)
    }

    func cancelPending(ids: [String]) {
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: ids)
    }

    func cancelAll() {
        UNUserNotificationCenter.current().removeAllPendingNotificationRequests()
    }
}
```

## Trigger Examples

```swift
// Daily at 9 AM
let daily = UNCalendarNotificationTrigger(
    dateMatching: DateComponents(hour: 9, minute: 0), repeats: true
)

// After 30 minutes
let delayed = UNTimeIntervalNotificationTrigger(timeInterval: 30 * 60, repeats: false)

// Location-based
let region = CLCircularRegion(center: coordinate, radius: 100, identifier: "office")
region.notifyOnEntry = true
let location = UNLocationNotificationTrigger(region: region, repeats: false)
```

## Notification Categories and Actions

```swift
extension NotificationManager {
    func registerCategories() {
        let replyAction = UNTextInputNotificationAction(
            identifier: "REPLY", title: "Reply",
            options: [], textInputButtonTitle: "Send",
            textInputPlaceholder: "Type a reply..."
        )
        let markReadAction = UNNotificationAction(
            identifier: "MARK_READ", title: "Mark as Read",
            options: []
        )
        let messageCategory = UNNotificationCategory(
            identifier: "MESSAGE",
            actions: [replyAction, markReadAction],
            intentIdentifiers: [], options: [.customDismissAction]
        )
        UNUserNotificationCenter.current().setNotificationCategories([messageCategory])
    }
}
```

## AppDelegate Push Handling

```swift
// In AppDelegate or App init
func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
    let token = deviceToken.map { String(format: "%02.2hhx", $0) }.joined()
    // Send token to your server or push provider
    Task { await PushTokenService.shared.upload(token: token) }
}

func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
    print("APNs registration failed: \(error.localizedDescription)")
}
```

## Notification Service Extension (Rich Push)

```swift
// NotificationServiceExtension/NotificationService.swift
class NotificationService: UNNotificationServiceExtension {
    var contentHandler: ((UNNotificationContent) -> Void)?
    var bestAttemptContent: UNMutableNotificationContent?

    override func didReceive(_ request: UNNotificationRequest,
                            withContentHandler contentHandler: @escaping (UNNotificationContent) -> Void) {
        self.contentHandler = contentHandler
        bestAttemptContent = (request.content.mutableCopy() as? UNMutableNotificationContent)

        guard let content = bestAttemptContent,
              let imageURLString = content.userInfo["image_url"] as? String,
              let imageURL = URL(string: imageURLString) else {
            contentHandler(request.content)
            return
        }

        // Download and attach image
        Task {
            do {
                let (data, _) = try await URLSession.shared.data(from: imageURL)
                let tempURL = FileManager.default.temporaryDirectory.appendingPathComponent("push-image.jpg")
                try data.write(to: tempURL)
                let attachment = try UNNotificationAttachment(identifier: "image", url: tempURL)
                content.attachments = [attachment]
                contentHandler(content)
            } catch {
                contentHandler(content)
            }
        }
    }

    override func serviceExtensionTimeWillExpire() {
        if let content = bestAttemptContent {
            contentHandler?(content)
        }
    }
}
```

## Permission Request Timing Strategy

Recommended approach for notification permissions:

1. **Provisional authorization on first launch (iOS 12+):** Request with `.provisional` option so notifications appear quietly in Notification Center without interrupting the user. This lets users experience notification value before committing.

2. **Pre-permission screen:** After the user has received several provisional notifications (e.g., Day 3), show an in-app screen explaining the value of full notifications before triggering the system prompt. This increases opt-in rates significantly.

3. **Deep link to Settings if denied:** If the user previously denied permission, provide a button that opens notification settings directly:
   ```swift
   if let url = URL(string: UIApplication.openNotificationSettingsURLString) {
       await UIApplication.shared.open(url)
   }
   ```

4. **Contextual requests:** For specific features (e.g., "Notify me when this task is due"), request permission in context where the value is immediately clear.
