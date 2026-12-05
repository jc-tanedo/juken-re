package expo.modules.jukenspeech

internal const val OFFLINE_SAMPLE_RATE = 16000
private const val CAPTURE_LIMIT_MS = 15_000L

internal interface OfflineRecorder : AutoCloseable {
  fun start()
  fun stop()
}

internal class OfflineMicrophone<R : OfflineRecorder>(
  private val open: (bufferBytes: Int) -> R,
  private val elapsed: () -> Long,
) {
  fun <T> capture(
    bufferBytes: Int,
    active: () -> Boolean,
    ready: () -> Unit,
    read: (recorder: R, canRead: () -> Boolean) -> T,
  ): T? {
    if (!active()) return null
    val recorder = open(bufferBytes)
    try {
      recorder.start()
      ready()
      val deadline = elapsed() + CAPTURE_LIMIT_MS
      return read(recorder) { active() && elapsed() < deadline }
    } finally {
      try {
        recorder.stop()
      } finally {
        recorder.close()
      }
    }
  }
}
