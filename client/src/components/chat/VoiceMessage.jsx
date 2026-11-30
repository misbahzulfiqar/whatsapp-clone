import { useEffect, useRef, useState } from "react";
import { getUploadUrl } from "../../api/upload.api";
import { getInitials } from "../ui/WaIcons";

const PLAY_EVENT = "wa-voice-play";
const BAR_COUNT = 38;
const RATES = [1, 1.5, 2];

function formatVoiceDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

function fallbackBars(seed, count = BAR_COUNT) {
  let hash = 2166136261;
  const text = String(seed || "voice");
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars = [];
  for (let i = 0; i < count; i += 1) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const noise = ((hash >>> 0) % 1000) / 1000;
    const envelope = 0.35 + Math.sin((i / count) * Math.PI) * 0.45;
    bars.push(Math.round(3 + Math.min(1, noise * envelope) * 7));
  }
  return bars;
}

function PlayIcon() {
  return (
    <svg width="13" height="16" viewBox="0 0 13 16" aria-hidden="true">
      <path d="M1 1.15v13.7L12.1 8 1 1.15z" fill="currentColor" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="13" height="16" viewBox="0 0 13 16" aria-hidden="true">
      <rect x="0.5" y="0.8" width="4" height="14.4" rx="0.5" fill="currentColor" />
      <rect x="8.5" y="0.8" width="4" height="14.4" rx="0.5" fill="currentColor" />
    </svg>
  );
}

function MicGlyph({ size = 11 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <rect x="5.6" y="1" width="4.8" height="8.2" rx="2.4" fill="currentColor" />
      <path
        d="M3.4 7.4a4.6 4.6 0 0 0 9.2 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M8 12.1V14.4M5.8 14.4h4.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function VoiceAvatar({ photo, name, playing, rate, onCycleRate }) {
  if (playing) {
    const label = rate === 1 ? "1×" : `${rate}×`;
    return (
      <button
        type="button"
        className="wa-voice-rate"
        onClick={onCycleRate}
        aria-label={`Playback speed ${label}`}
      >
        {label}
      </button>
    );
  }

  return (
    <span className="wa-voice-avatar">
      {photo ? (
        <img src={photo} alt="" />
      ) : (
        <span className="wa-voice-avatar-fallback">{getInitials(name)}</span>
      )}
      <span className="wa-voice-mic" aria-hidden="true">
        <MicGlyph />
      </span>
    </span>
  );
}

function VoiceMessage({ src, mine, avatarUrl, avatarName, messageId }) {
  const audioRef = useRef(null);
  const trackRef = useRef(null);
  const probedRef = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const [rate, setRate] = useState(1);
  const [bars] = useState(() => fallbackBars(src));
  const [started, setStarted] = useState(false);

  const photo = avatarUrl ? getUploadUrl(avatarUrl) : "";
  const progress = duration > 0 ? Math.min(1, current / duration) : 0;
  const shownTime =
    started && (playing || current > 0.2) ? current : duration;

  useEffect(() => {
    function handleOther(event) {
      if (event.detail === messageId) return;
      audioRef.current?.pause();
    }
    window.addEventListener(PLAY_EVENT, handleOther);
    return () => window.removeEventListener(PLAY_EVENT, handleOther);
  }, [messageId]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  function rememberDuration(audio) {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      setDuration(audio.duration);
      return;
    }
    if (probedRef.current) return;
    probedRef.current = true;
    const onTime = () => {
      audio.removeEventListener("timeupdate", onTime);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
      if (audio.paused) audio.currentTime = 0;
    };
    audio.addEventListener("timeupdate", onTime);
    try {
      audio.currentTime = 1e101;
    } catch {
      probedRef.current = false;
    }
  }

  function togglePlay() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: messageId }));
      audio.playbackRate = rate;
      audio.play().catch(() => setPlaying(false));
      setStarted(true);
      return;
    }
    audio.pause();
  }

  function cycleRate(event) {
    event.stopPropagation();
    const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length] || 1;
    setRate(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  }

  function seek(event) {
    const audio = audioRef.current;
    const track = trackRef.current;
    if (!audio || !track || !duration) return;
    const rect = track.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * duration;
    setCurrent(audio.currentTime);
    setStarted(true);
  }

  return (
    <div className={`wa-voice${mine ? " is-me" : " is-other"}`}>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(event) => rememberDuration(event.currentTarget)}
        onDurationChange={(event) => rememberDuration(event.currentTarget)}
        onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime || 0)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={(event) => {
          event.currentTarget.currentTime = 0;
          setCurrent(0);
          setPlaying(false);
          setStarted(false);
        }}
      />
      <div className="wa-voice-row">
        {mine ? (
          <VoiceAvatar
            photo={photo}
            name={avatarName}
            playing={playing}
            rate={rate}
            onCycleRate={cycleRate}
          />
        ) : null}
        <button
          type="button"
          className="wa-voice-play"
          onClick={togglePlay}
          aria-label={playing ? "Pause voice message" : "Play voice message"}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <div
          ref={trackRef}
          className="wa-voice-track"
          role="slider"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration || 0)}
          aria-valuenow={Math.round(current)}
          aria-label="Voice message progress"
          tabIndex={0}
          onClick={seek}
          onKeyDown={(event) => {
            const audio = audioRef.current;
            if (!audio || !duration) return;
            if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
            event.preventDefault();
            const delta = event.key === "ArrowRight" ? 1 : -1;
            audio.currentTime = Math.min(duration, Math.max(0, current + delta));
            setCurrent(audio.currentTime);
            setStarted(true);
          }}
        >
          <span className="wa-voice-bars" aria-hidden="true">
            {bars.map((height, index) => {
              const played = (index + 0.5) / bars.length <= progress && progress > 0;
              return (
                <span
                  key={`${index}-${height}`}
                  className={`wa-voice-bar${played ? " is-played" : ""}`}
                  style={{ height }}
                />
              );
            })}
          </span>
          <span
            className="wa-voice-head"
            style={{ left: `calc(${progress} * (100% - 12px))` }}
            aria-hidden="true"
          />
        </div>
        {!mine ? (
          <VoiceAvatar
            photo={photo}
            name={avatarName}
            playing={playing}
            rate={rate}
            onCycleRate={cycleRate}
          />
        ) : null}
      </div>
      <div className="wa-voice-foot">
        <span className="wa-voice-duration">{formatVoiceDuration(shownTime)}</span>
        <span className="wa-bubble-time-space" aria-hidden="true" />
      </div>
    </div>
  );
}

export default VoiceMessage;
