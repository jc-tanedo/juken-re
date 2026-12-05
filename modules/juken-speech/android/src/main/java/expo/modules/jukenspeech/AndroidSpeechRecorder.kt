package expo.modules.jukenspeech

import android.annotation.SuppressLint
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.os.SystemClock

internal val offlineMicrophone = OfflineMicrophone(::AndroidSpeechRecorder, SystemClock::elapsedRealtime)

internal class AndroidSpeechRecorder @SuppressLint("MissingPermission") constructor(bufferBytes: Int) : OfflineRecorder {
  private val recorder: AudioRecord

  init {
    val channel = AudioFormat.CHANNEL_IN_MONO
    val format = AudioFormat.ENCODING_PCM_16BIT
    val minimum = AudioRecord.getMinBufferSize(OFFLINE_SAMPLE_RATE, channel, format)
    check(minimum > 0)
    recorder = AudioRecord(
      MediaRecorder.AudioSource.VOICE_RECOGNITION,
      OFFLINE_SAMPLE_RATE,
      channel,
      format,
      maxOf(minimum, bufferBytes * 4),
    )
  }

  override fun start() {
    check(recorder.state == AudioRecord.STATE_INITIALIZED)
    recorder.startRecording()
    check(recorder.recordingState == AudioRecord.RECORDSTATE_RECORDING)
  }

  fun read(buffer: ByteArray) = recorder.read(buffer, 0, buffer.size)
  fun read(buffer: ShortArray) = recorder.read(buffer, 0, buffer.size)

  override fun stop() {
    if (recorder.recordingState == AudioRecord.RECORDSTATE_RECORDING) recorder.stop()
  }

  override fun close() = recorder.release()
}
