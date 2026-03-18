# Notification Code Templates

Reference templates for Android notification infrastructure. Used by `/premium-android-notifications`.

## NotificationHelper

Centralized notification manager. All notifications go through this object.

```kotlin
object NotificationHelper {

    fun createChannels(context: Context) {
        val channels = listOf(
            NotificationChannel(
                "general", "General",
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply { description = "General notifications" },
            NotificationChannel(
                "messages", "Messages",
                NotificationManager.IMPORTANCE_HIGH
            ).apply { description = "New messages" },
            NotificationChannel(
                "reminders", "Reminders",
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply { description = "Scheduled reminders" },
        )
        val manager = context.getSystemService(NotificationManager::class.java)
        channels.forEach { manager.createNotificationChannel(it) }
    }

    fun post(
        context: Context,
        id: Int,
        channelId: String,
        title: String,
        body: String,
        intent: PendingIntent? = null,
        style: NotificationCompat.Style? = null,
    ) {
        val notification = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(title)
            .setContentText(body)
            .setAutoCancel(true)
            .apply {
                intent?.let { setContentIntent(it) }
                style?.let { setStyle(it) }
            }
            .build()

        if (ActivityCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
            == PackageManager.PERMISSION_GRANTED
        ) {
            NotificationManagerCompat.from(context).notify(id, notification)
        }
    }
}
```

## Permission Request (Compose)

Runtime permission handler for Android 13+ (API 33).

```kotlin
@Composable
fun NotificationPermissionHandler(
    onGranted: () -> Unit = {},
    onDenied: () -> Unit = {},
) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        val launcher = rememberLauncherForActivityResult(
            ActivityResultContracts.RequestPermission()
        ) { granted -> if (granted) onGranted() else onDenied() }

        LaunchedEffect(Unit) {
            launcher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }
}
```

## FCM Service

Firebase Cloud Messaging service for handling push notifications.

```kotlin
class AppMessagingService : FirebaseMessagingService() {

    override fun onNewToken(token: String) {
        // Send to your server
        CoroutineScope(Dispatchers.IO).launch {
            TokenRepository.upload(token)
        }
    }

    override fun onMessageReceived(message: RemoteMessage) {
        // Data-only message -> process silently
        message.data.isNotEmpty().let {
            handleDataMessage(message.data)
        }

        // Notification message -> show if app in background (auto-handled)
        // If in foreground, build and show manually
        message.notification?.let { notification ->
            NotificationHelper.post(
                context = this,
                id = System.currentTimeMillis().toInt(),
                channelId = "messages",
                title = notification.title ?: "",
                body = notification.body ?: "",
            )
        }
    }

    private fun handleDataMessage(data: Map<String, String>) {
        // Process data payload
    }
}
```

## WorkManager Notification Scheduler

Reliable scheduled notifications using WorkManager.

```kotlin
class ReminderWorker(
    context: Context,
    params: WorkerParameters,
) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result {
        val title = inputData.getString("title") ?: return Result.failure()
        val body = inputData.getString("body") ?: return Result.failure()

        NotificationHelper.post(
            context = applicationContext,
            id = inputData.getInt("notification_id", 0),
            channelId = "reminders",
            title = title,
            body = body,
        )
        return Result.success()
    }

    companion object {
        fun schedule(
            context: Context,
            id: String,
            title: String,
            body: String,
            delay: Duration,
            notificationId: Int,
        ) {
            val data = workDataOf(
                "title" to title,
                "body" to body,
                "notification_id" to notificationId,
            )
            val request = OneTimeWorkRequestBuilder<ReminderWorker>()
                .setInitialDelay(delay)
                .setInputData(data)
                .addTag("reminder_$id")
                .build()
            WorkManager.getInstance(context).enqueueUniqueWork(
                "reminder_$id", ExistingWorkPolicy.REPLACE, request
            )
        }

        fun cancel(context: Context, id: String) {
            WorkManager.getInstance(context).cancelUniqueWork("reminder_$id")
        }
    }
}
```

## Rich Notification Styles

Templates for different notification visual styles.

```kotlin
// Big Picture — for media content, product images
val style = NotificationCompat.BigPictureStyle()
    .bigPicture(bitmap)
    .bigLargeIcon(null as Bitmap?)

// Inbox — for message summaries
val style = NotificationCompat.InboxStyle()
    .setBigContentTitle("5 new messages")
    .addLine("Alice: Hey!")
    .addLine("Bob: Meeting at 3?")
    .setSummaryText("+3 more")

// Messaging — for chat conversations
val style = NotificationCompat.MessagingStyle(person)
    .setConversationTitle("Team Chat")
    .addMessage("Hello!", timestamp, sender)

// Actions with direct reply
val replyAction = NotificationCompat.Action.Builder(
    R.drawable.ic_reply, "Reply",
    replyPendingIntent
).addRemoteInput(
    RemoteInput.Builder("reply_text")
        .setLabel("Type a reply...")
        .build()
).build()
```

## Deep Link Intent

Create PendingIntent for notification tap navigation.

```kotlin
fun createDeepLinkIntent(
    context: Context,
    route: String,
): PendingIntent {
    val intent = Intent(
        Intent.ACTION_VIEW,
        "myapp://$route".toUri(),
        context,
        MainActivity::class.java,
    )
    return PendingIntent.getActivity(
        context, route.hashCode(), intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
}
```

## Manifest Entries

Required AndroidManifest.xml additions.

```xml
<!-- AndroidManifest.xml -->
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

<!-- FCM Service -->
<service
    android:name=".notifications.AppMessagingService"
    android:exported="false">
    <intent-filter>
        <action android:name="com.google.firebase.MESSAGING_EVENT" />
    </intent-filter>
</service>
```
