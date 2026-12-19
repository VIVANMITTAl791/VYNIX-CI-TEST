package ai.vynix.owner;

import android.Manifest;
import android.app.*;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.*;
import android.speech.*;
import java.util.ArrayList;
import java.util.regex.Pattern;

/** Explicitly armed, bounded wake listener. No recording storage or remote actions. */
public final class WakeService extends Service {
    private static final String CHANNEL = "vynix_wake";
    private static final int NOTICE = 7412;
    private static final Pattern WAKE = Pattern.compile("(?iu)^(?:hey|hi|hello|हे|हाय|हैलो|हेलो)\\s+(?:vynix|विनिक्स|वाइनिक्स|वायनिक्स)(?:[\\s,.!।-].*|$)");
    private final Handler handler = new Handler(Looper.getMainLooper());
    private SpeechRecognizer recognizer;
    private boolean running;
    private long deadline;
    private int failures;
    private String language = "en-IN";

    @Override public IBinder onBind(Intent intent) { return null; }

    private Notification notification(boolean detected) {
        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (detected) open.putExtra("vynix_wake_detected", true);
        PendingIntent launch = PendingIntent.getActivity(this, detected ? 2 : 1, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent stop = new Intent(this, WakeService.class).setAction("stop");
        PendingIntent halt = PendingIntent.getService(this, 3, stop,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Builder(this, CHANNEL)
                .setSmallIcon(android.R.drawable.ic_btn_speak_now)
                .setContentTitle(detected ? "Hey Vynix detected" : "Vynix wake listening")
                .setContentText(detected ? "Tap to open Vynix Voice Assistant" : "Microphone active · tap Stop anytime")
                .setContentIntent(launch).setOngoing(!detected)
                .addAction(new Notification.Action.Builder(null, "Stop", halt).build()).build();
    }
    @Override public int onStartCommand(Intent intent, int flags, int id) {
        if (intent == null || "stop".equals(intent.getAction())) { stopSelf(); return START_NOT_STICKY; }
        if (running) return START_NOT_STICKY;
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED ||
            (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) ||
            Build.VERSION.SDK_INT < 31 || !SpeechRecognizer.isOnDeviceRecognitionAvailable(this)) {
            stopSelf(); return START_NOT_STICKY;
        }
        String requested = intent.getStringExtra("language");
        if ("hi-IN".equals(requested)) language = requested;
        NotificationManager nm = getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL, "Vynix wake listener", NotificationManager.IMPORTANCE_LOW));
        startForeground(NOTICE, notification(false));
        running = true;
        deadline = SystemClock.elapsedRealtime() + 30 * 60 * 1000L;
        handler.postDelayed(() -> stopSelf(), 30 * 60 * 1000L);
        handler.post(this::listen);
        return START_NOT_STICKY;
    }
    private void retry(long delay) {
        if (running) handler.postDelayed(this::listen, delay);
    }
    private void listen() {
        if (!running || SystemClock.elapsedRealtime() >= deadline) { stopSelf(); return; }
        try {
            if (recognizer != null) recognizer.destroy();
            recognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(this);
            recognizer.setRecognitionListener(new RecognitionListener() {
                public void onReadyForSpeech(Bundle p) {}
                public void onBeginningOfSpeech() {}
                public void onRmsChanged(float v) {}
                public void onBufferReceived(byte[] b) {}
                public void onEndOfSpeech() {}
                public void onPartialResults(Bundle b) {}
                public void onEvent(int t, Bundle b) {}
                public void onError(int error) {
                    if (!running) return;
                    if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) { failures=0; retry(500); }
                    else if (++failures <= 3) retry(1500);
                    else stopSelf();
                }
                public void onResults(Bundle b) {
                    if (!running) return;
                    failures=0;
                    ArrayList<String> results = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if (results != null && !results.isEmpty() && WAKE.matcher(results.get(0).trim()).matches()) {
                        running=false;
                        stopForeground(STOP_FOREGROUND_REMOVE);
                        getSystemService(NotificationManager.class).notify(NOTICE+1, notification(true));
                        stopSelf();
                    } else retry(500);
                }
            });
            Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, language);
            i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
            i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            recognizer.startListening(i);
        } catch (Exception e) { stopSelf(); }
    }
    @Override public void onDestroy() {
        running=false;
        handler.removeCallbacksAndMessages(null);
        if (recognizer != null) { recognizer.cancel(); recognizer.destroy(); recognizer=null; }
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }
}
