package expo.modules.jukenspeech

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Test

class OfflineMicrophoneTest {
  private val events = mutableListOf<String>()
  private var now = 0L
  private var failStop = false
  private val microphone = OfflineMicrophone(
    open = { size ->
      events += "open:$size"
      object : OfflineRecorder {
        override fun start() { events += "start" }
        override fun stop() {
          events += "stop"
          if (failStop) error("stop failed")
        }
        override fun close() { events += "release" }
      }
    },
    elapsed = { now },
  )

  @Test fun timeoutReleasesBeforeReturning() {
    val result = microphone.capture(3200, { true }, { events += "ready" }) { _, canRead ->
      while (canRead()) {
        events += "read"
        now += 5000
      }
      "done"
    }

    assertEquals("done", result)
    assertEquals(listOf("open:3200", "start", "ready", "read", "read", "read", "stop", "release"), events)
  }

  @Test fun cancellationPreventsMoreReadsAndReleasesBeforeAnotherCapture() {
    var active = true
    microphone.capture(3200, { active }, {}) { _, canRead ->
      while (canRead()) {
        events += "read"
        active = false
      }
    }

    assertNull(microphone.capture(3200, { active }, {}) { _, _ -> error("stale capture") })
    microphone.capture(2048, { true }, {}) { _, _ -> events += "endpoint" }
    assertEquals(
      listOf("open:3200", "start", "read", "stop", "release", "open:2048", "start", "endpoint", "stop", "release"),
      events,
    )
  }

  @Test fun readAndStopFailuresStillRelease() {
    val failure = assertThrows(IllegalStateException::class.java) {
      microphone.capture(3200, { true }, {}) { _, _ -> error("read failed") }
    }
    assertEquals("read failed", failure.message)
    assertEquals(listOf("open:3200", "start", "stop", "release"), events)

    failStop = true
    assertThrows(IllegalStateException::class.java) {
      microphone.capture(3200, { true }, {}) { _, _ -> Unit }
    }
    assertEquals("release", events.last())
  }
}
