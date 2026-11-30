import { useEffect, useRef, useState } from "react";
import { Pause, Play, Trash2 } from "lucide-react";
import { uploadFile } from "../../api/upload.api";
import { IconMic, IconSend } from "../ui/WaIcons";

const WAVE_BARS = 48;

function formatTimer(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function VoiceRecorder({
  disabled,
  onUploaded,
  onError,
  onActiveChange,
  idleComposer = null,
  showSendInsteadOfMic = false,
  sendDisabled = false,
  sendLabel = "Send",
  sendContent = null,
}) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [viewOnce, setViewOnce] = useState(false);
  const [levels, setLevels] = useState(() => Array(WAVE_BARS).fill(0.12));

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const rafRef = useRef(0);
  const timerRef = useRef(0);
  const mimeTypeRef = useRef("audio/webm");
  const shouldUploadRef = useRef(false);
  const secondsRef = useRef(0);

  useEffect(() => {
    onActiveChange?.(isRecording || isUploading);
  }, [isRecording, isUploading, onActiveChange]);

  useEffect(() => {
    return () => {
      window.clearInterval(timerRef.current);
      cancelAnimationFrame(rafRef.current);
      teardownAudio();
      stopTracks();
    };
  }, []);

  function stopTracks() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }

  function teardownAudio() {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
  }

  function sampleLoop() {
    if (!analyserRef.current) return;
    const data = new Uint8Array(analyserRef.current.frequencyBinCount);

    const tick = () => {
      if (!analyserRef.current) return;
      analyserRef.current.getByteTimeDomainData(data);

      let sum = 0;
      for (let i = 0; i < data.length; i += 1) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      const level = Math.min(1, Math.max(0.08, rms * 4.2));

      setLevels((prev) => {
        const next = prev.slice(1);
        next.push(level);
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }

  function startWaveform(stream) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.7;
    source.connect(analyser);

    audioContextRef.current = ctx;
    analyserRef.current = analyser;
    sampleLoop();
  }

  function startTimer() {
    window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      setSeconds((prev) => {
        const next = prev + 1;
        secondsRef.current = next;
        return next;
      });
    }, 1000);
  }

  function stopTimer() {
    window.clearInterval(timerRef.current);
    timerRef.current = 0;
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "audio/ogg";
      mimeTypeRef.current = mimeType;

      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      shouldUploadRef.current = false;
      secondsRef.current = 0;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stopTimer();
        teardownAudio();
        const upload = shouldUploadRef.current;
        shouldUploadRef.current = false;

        if (!upload) {
          chunksRef.current = [];
          stopTracks();
          setIsRecording(false);
          setIsPaused(false);
          setSeconds(0);
          setLevels(Array(WAVE_BARS).fill(0.12));
          return;
        }

        try {
          setIsUploading(true);
          const blob = new Blob(chunksRef.current, {
            type: mimeTypeRef.current,
          });
          if (blob.size < 1) {
            onError?.("Recording was empty");
            return;
          }
          const file = new File([blob], `voice-${Date.now()}.webm`, {
            type: mimeTypeRef.current,
          });
          const res = await uploadFile(file);
          const attachment = res.data?.data;
          if (attachment) {
            onUploaded?.({
              ...attachment,
              type: attachment.type || "voice",
              duration: secondsRef.current,
              viewOnce: viewOnce || undefined,
            });
          } else {
            onError?.("Voice upload failed");
          }
        } catch (error) {
          onError?.(error.response?.data?.message || "Voice upload failed");
        } finally {
          setIsUploading(false);
          setIsRecording(false);
          setIsPaused(false);
          setSeconds(0);
          setLevels(Array(WAVE_BARS).fill(0.12));
          setViewOnce(false);
          chunksRef.current = [];
          stopTracks();
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(100);
      startWaveform(stream);
      setSeconds(0);
      setIsPaused(false);
      setIsRecording(true);
      startTimer();
    } catch (error) {
      onError?.(error.message || "Microphone permission denied");
      stopTracks();
    }
  }

  function cancelRecording() {
    shouldUploadRef.current = false;
    stopTimer();
    teardownAudio();
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    } else {
      chunksRef.current = [];
      stopTracks();
      setIsRecording(false);
      setIsPaused(false);
      setSeconds(0);
      setLevels(Array(WAVE_BARS).fill(0.12));
    }
  }

  function togglePause() {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    if (recorder.state === "recording") {
      recorder.pause();
      setIsPaused(true);
      stopTimer();
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      return;
    }

    if (recorder.state === "paused") {
      recorder.resume();
      setIsPaused(false);
      startTimer();
      sampleLoop();
    }
  }

  function sendRecording() {
    if (isUploading) return;
    shouldUploadRef.current = true;
    stopTimer();
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      if (recorder.state === "paused") {
        try {
          recorder.resume();
        } catch {
          /* ignore */
        }
      }
      recorder.stop();
    }
  }

  if (isRecording || isUploading) {
    return (
      <div className="wa-voice-record-row">
        <div className="wa-voice-record-bar" aria-live="polite">
          <div className="wa-voice-record-spacer" />

          <div className="wa-voice-record-controls">
            <button
              type="button"
              className="wa-voice-record-icon"
              onClick={cancelRecording}
              disabled={isUploading}
              aria-label="Delete recording"
              title="Delete"
            >
              <Trash2 size={22} strokeWidth={1.75} />
            </button>

            <div className="wa-voice-record-status">
              <span
                className={`wa-voice-record-dot${isPaused ? " is-paused" : ""}`}
              />
              <span className="wa-voice-record-timer">
                {isUploading ? "…" : formatTimer(seconds)}
              </span>
            </div>

            <div className="wa-voice-waveform" aria-hidden="true">
              <span className="wa-voice-waveform-trail" />
              <div className="wa-voice-waveform-bars">
                {levels.map((level, index) => (
                  <span
                    key={`bar-${index}`}
                    className="wa-voice-waveform-bar"
                    style={{ height: `${Math.round(level * 100)}%` }}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              className="wa-voice-record-icon is-pause"
              onClick={togglePause}
              disabled={isUploading}
              aria-label={isPaused ? "Resume recording" : "Pause recording"}
              title={isPaused ? "Resume" : "Pause"}
            >
              {isPaused ? (
                <Play size={20} strokeWidth={2} fill="currentColor" />
              ) : (
                <Pause size={20} strokeWidth={2} fill="currentColor" />
              )}
            </button>

            <button
              type="button"
              className={`wa-voice-record-icon is-view-once${
                viewOnce ? " is-active" : ""
              }`}
              onClick={() => setViewOnce((v) => !v)}
              disabled={isUploading}
              aria-label="View once"
              title="View once"
            >
              <span className="wa-view-once-mark">1</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          className="wa-send-fab"
          onClick={sendRecording}
          disabled={isUploading}
          aria-label={isUploading ? "Sending voice" : "Send voice message"}
          title="Send"
        >
          {isUploading ? "…" : <IconSend />}
        </button>
      </div>
    );
  }

  return (
    <div className="wa-composer-input-wrap">
      {idleComposer}

      {showSendInsteadOfMic ? (
        <button
          type="submit"
          className="wa-send-fab"
          disabled={sendDisabled}
          aria-label={sendLabel}
        >
          {sendContent}
        </button>
      ) : (
        <div className="wa-mic-fab">
          <button
            type="button"
            className="wa-icon-btn"
            disabled={disabled}
            onClick={startRecording}
            aria-label="Record voice message"
            title="Voice message"
          >
            <IconMic />
          </button>
        </div>
      )}
    </div>
  );
}

export default VoiceRecorder;
