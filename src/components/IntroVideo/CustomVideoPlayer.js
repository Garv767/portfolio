import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  FaPlay,
  FaPause,
  FaVolumeUp,
  FaVolumeDown,
  FaVolumeMute,
  FaExpand,
  FaCompress,
  FaUndo,
  FaRedo,
} from "react-icons/fa";
import { BsSpeedometer2 } from "react-icons/bs";

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const MIN_PLAY_BUFFER_SECS = 5.0; // Preload at least 5 seconds of stream ahead before starting playback
const MIN_STALL_BUFFER_SECS = 3.5; // Preload at least 3.5 seconds of stream ahead if stalled

function formatTime(seconds) {
  if (isNaN(seconds) || seconds < 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins < 10 ? "0" : ""}${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

function getBufferAhead(video, atTime = null) {
  if (!video || !video.buffered || video.buffered.length === 0) return 0;
  const current = atTime !== null ? atTime : video.currentTime;
  for (let i = 0; i < video.buffered.length; i++) {
    const start = video.buffered.start(i);
    const end = video.buffered.end(i);
    if (current >= start - 0.25 && current <= end) {
      return Math.max(0, end - current);
    }
  }
  if (video.buffered.length > 0 && current < video.buffered.start(0) && (video.buffered.start(0) - current < 0.5)) {
    return Math.max(0, video.buffered.end(0) - current);
  }
  return 0;
}

export default function CustomVideoPlayer({ src, title, companyName }) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const timelineRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isPreloading, setIsPreloading] = useState(false);
  const [preloadPercent, setPreloadPercent] = useState(0);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [hoverTime, setHoverTime] = useState(null);
  const [hoverPosition, setHoverPosition] = useState(0);

  const isWaitingForBufferRef = useRef(false);
  const targetBufferSecsRef = useRef(MIN_PLAY_BUFFER_SECS);
  const hideTimeoutRef = useRef(null);

  // Background preload initiation on mount
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.load();
    }
  }, [src]);

  // Auto-hide controls during playback
  const resetHideTimer = useCallback(() => {
    setShowControls(true);
    if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    if (isPlaying) {
      hideTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
        setShowSpeedMenu(false);
      }, 2500);
    }
  }, [isPlaying]);

  useEffect(() => {
    resetHideTimer();
    return () => {
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    };
  }, [isPlaying, resetHideTimer]);

  // Buffer monitor: checks if preloaded buffer meets threshold then plays
  const checkAndResumeIfBuffered = useCallback(() => {
    if (!isWaitingForBufferRef.current || !videoRef.current) return;
    const video = videoRef.current;
    const current = video.currentTime;
    const remaining = (video.duration || 0) - current;
    const target = Math.min(targetBufferSecsRef.current, Math.max(remaining, 0.5));
    const ahead = getBufferAhead(video, current);

    const percent = target > 0 ? Math.min(Math.round((ahead / target) * 100), 100) : 100;
    setPreloadPercent(percent);

    if (ahead >= target || video.readyState === 4) {
      isWaitingForBufferRef.current = false;
      setIsBuffering(false);
      setIsPreloading(false);
      video.play().then(() => {
        setIsPlaying(true);
      }).catch(() => {});
    }
  }, []);

  // Polling interval while waiting for preloaded buffer
  useEffect(() => {
    let interval = null;
    if (isBuffering && isWaitingForBufferRef.current) {
      interval = setInterval(() => {
        checkAndResumeIfBuffered();
      }, 150);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isBuffering, checkAndResumeIfBuffered]);

  // Video event handlers
  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration || 0);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
      const buffered = videoRef.current.buffered;
      if (buffered.length > 0) {
        setBufferedEnd(buffered.end(buffered.length - 1));
      }
    }
  };

  const handleProgress = () => {
    if (!videoRef.current) return;
    const buffered = videoRef.current.buffered;
    if (buffered.length > 0) {
      setBufferedEnd(buffered.end(buffered.length - 1));
    }
    checkAndResumeIfBuffered();
  };

  const handleWaiting = () => {
    setIsBuffering(true);
    isWaitingForBufferRef.current = true;
    targetBufferSecsRef.current = MIN_STALL_BUFFER_SECS;
    setIsPreloading(true);
    checkAndResumeIfBuffered();
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;

    if (video.paused || video.ended) {
      const ahead = getBufferAhead(video);
      const remaining = (video.duration || 0) - video.currentTime;
      const target = Math.min(MIN_PLAY_BUFFER_SECS, Math.max(remaining, 0.5));

      if (ahead >= target || video.readyState === 4) {
        // Adequate buffer already in place: play immediately
        isWaitingForBufferRef.current = false;
        setIsBuffering(false);
        setIsPreloading(false);
        video.play();
        setIsPlaying(true);
      } else {
        // Preload first then play!
        isWaitingForBufferRef.current = true;
        targetBufferSecsRef.current = target;
        setIsBuffering(true);
        setIsPreloading(true);
        const percent = target > 0 ? Math.min(Math.round((ahead / target) * 100), 99) : 0;
        setPreloadPercent(percent);

        // Nudge browser pipeline to begin streaming bytes
        video.play().then(() => {
          video.pause();
        }).catch(() => {});
      }
    } else {
      isWaitingForBufferRef.current = false;
      setIsBuffering(false);
      setIsPreloading(false);
      video.pause();
      setIsPlaying(false);
    }
    resetHideTimer();
  };

  const handleSkip = (seconds) => {
    if (!videoRef.current) return;
    const newTime = Math.min(Math.max(videoRef.current.currentTime + seconds, 0), duration);
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);

    const ahead = getBufferAhead(videoRef.current, newTime);
    if (isPlaying && ahead < 2.5) {
      isWaitingForBufferRef.current = true;
      targetBufferSecsRef.current = 3.0;
      setIsBuffering(true);
      setIsPreloading(true);
      setPreloadPercent(Math.min(Math.round((ahead / 3.0) * 100), 99));
    }
    resetHideTimer();
  };

  const handleSeek = (e) => {
    if (!timelineRef.current || !videoRef.current || duration <= 0) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const pos = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    const newTime = pos * duration;
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);

    const ahead = getBufferAhead(videoRef.current, newTime);
    if (isPlaying && ahead < 2.5) {
      isWaitingForBufferRef.current = true;
      targetBufferSecsRef.current = 3.0;
      setIsBuffering(true);
      setIsPreloading(true);
      setPreloadPercent(Math.min(Math.round((ahead / 3.0) * 100), 99));
    }
    resetHideTimer();
  };

  const handleTimelineHover = (e) => {
    if (!timelineRef.current || duration <= 0) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const pos = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    setHoverPosition(pos * 100);
    setHoverTime(pos * duration);
  };

  const handleTimelineLeave = () => {
    setHoverTime(null);
  };

  const handleVolumeChange = (e) => {
    const newVol = parseFloat(e.target.value);
    setVolume(newVol);
    if (videoRef.current) {
      videoRef.current.volume = newVol;
      videoRef.current.muted = newVol === 0;
      setIsMuted(newVol === 0);
    }
    resetHideTimer();
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    videoRef.current.muted = nextMuted;
    if (!nextMuted && volume === 0) {
      setVolume(0.5);
      videoRef.current.volume = 0.5;
    }
    resetHideTimer();
  };

  const handleSpeedSelect = (rate) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
    setShowSpeedMenu(false);
    resetHideTimer();
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
    resetHideTimer();
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore if user is focused on an input/textarea
      if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;

      if (e.code === "Space" || e.key === "k") {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowLeft" || e.key === "j") {
        e.preventDefault();
        handleSkip(-10);
      } else if (e.code === "ArrowRight" || e.key === "l") {
        e.preventDefault();
        handleSkip(10);
      } else if (e.code === "ArrowUp") {
        e.preventDefault();
        setVolume((v) => {
          const next = Math.min(v + 0.1, 1);
          if (videoRef.current) {
            videoRef.current.volume = next;
            videoRef.current.muted = false;
            setIsMuted(false);
          }
          return next;
        });
        resetHideTimer();
      } else if (e.code === "ArrowDown") {
        e.preventDefault();
        setVolume((v) => {
          const next = Math.max(v - 0.1, 0);
          if (videoRef.current) {
            videoRef.current.volume = next;
            if (next === 0) setIsMuted(true);
          }
          return next;
        });
        resetHideTimer();
      } else if (e.key === "m") {
        e.preventDefault();
        toggleMute();
      } else if (e.key === "f") {
        e.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const bufferedPercent = duration > 0 ? (bufferedEnd / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={resetHideTimer}
      onTouchStart={resetHideTimer}
      onMouseLeave={() => {
        if (isPlaying) setShowControls(false);
        setShowSpeedMenu(false);
      }}
      style={{
        position: "relative",
        width: "100%",
        maxWidth: "960px",
        margin: "0 auto",
        backgroundColor: "#000000",
        borderRadius: "16px",
        overflow: "hidden",
        boxShadow: "0 25px 60px rgba(0, 0, 0, 0.8), 0 0 30px rgba(138, 43, 226, 0.15)",
        border: "1px solid rgba(255, 255, 255, 0.12)",
        userSelect: "none",
      }}
    >
      {/* Video Element (disables native download & right-click menu, auto-preloads stream) */}
      <video
        ref={videoRef}
        src={src}
        playsInline
        preload="auto"
        controlsList="nodownload noplaybackrate nofullscreen"
        disablePictureInPicture
        onContextMenu={(e) => e.preventDefault()}
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onProgress={handleProgress}
        onWaiting={handleWaiting}
        onCanPlayThrough={() => {
          if (isWaitingForBufferRef.current) checkAndResumeIfBuffered();
        }}
        onPlaying={() => {
          setIsBuffering(false);
          setIsPreloading(false);
          setIsPlaying(true);
        }}
        onPause={() => {
          if (!isWaitingForBufferRef.current) {
            setIsPlaying(false);
          }
        }}
        style={{
          width: "100%",
          display: "block",
          aspectRatio: "16 / 9",
          backgroundColor: "#000",
          cursor: "pointer",
        }}
      />

      {/* Preload & Buffering Overlay */}
      {isBuffering && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(0, 0, 0, 0.65)",
            backdropFilter: "blur(6px)",
            pointerEvents: "none",
            zIndex: 25,
          }}
        >
          <div
            style={{
              width: "52px",
              height: "52px",
              border: "3px solid rgba(192, 132, 245, 0.2)",
              borderTopColor: "#c084f5",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
              boxShadow: "0 0 25px rgba(192, 132, 245, 0.4)",
              marginBottom: "14px",
            }}
          />

          <span style={{ color: "#ffffff", fontSize: "13px", fontWeight: 600, fontFamily: "monospace", letterSpacing: "0.5px" }}>
            {isPreloading ? `Preloading stream... (${preloadPercent}%)` : "Buffering stream..."}
          </span>

          {/* Mini Preload Progress Bar */}
          <div
            style={{
              width: "180px",
              height: "4px",
              backgroundColor: "rgba(255, 255, 255, 0.15)",
              borderRadius: "2px",
              marginTop: "10px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${Math.max(preloadPercent, 6)}%`,
                height: "100%",
                background: "linear-gradient(90deg, #8a2be2, #c084f5)",
                borderRadius: "2px",
                transition: "width 0.15s ease",
                boxShadow: "0 0 8px rgba(192, 132, 245, 0.6)",
              }}
            />
          </div>

          <span style={{ color: "rgba(255, 255, 255, 0.5)", fontSize: "11px", marginTop: "8px" }}>
            Buffering ahead for smooth uninterrupted playback
          </span>
        </div>
      )}

      {/* Large Center Play Button when paused */}
      {!isPlaying && !isBuffering && (
        <div
          onClick={togglePlay}
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(0, 0, 0, 0.35)",
            cursor: "pointer",
            zIndex: 10,
          }}
        >
          <div
            style={{
              width: "76px",
              height: "76px",
              borderRadius: "50%",
              backgroundColor: "rgba(99, 102, 241, 0.9)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 0 35px rgba(99, 102, 241, 0.6)",
              transition: "transform 0.2s ease, background-color 0.2s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "scale(1.1)";
              e.currentTarget.style.backgroundColor = "rgba(129, 140, 248, 1)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "scale(1)";
              e.currentTarget.style.backgroundColor = "rgba(99, 102, 241, 0.9)";
            }}
          >
            <FaPlay style={{ color: "#ffffff", fontSize: "24px", marginLeft: "4px" }} />
          </div>
        </div>
      )}

      {/* Top Header Overlay Bar */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          padding: "16px 20px",
          background: "linear-gradient(to bottom, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0) 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          opacity: showControls ? 1 : 0,
          transition: "opacity 0.25s ease",
          pointerEvents: showControls ? "auto" : "none",
          zIndex: 20,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {companyName && (
            <span
              style={{
                backgroundColor: "rgba(99, 102, 241, 0.25)",
                border: "1px solid rgba(129, 140, 248, 0.4)",
                color: "#c7d2fe",
                fontSize: "11px",
                fontWeight: 600,
                padding: "3px 10px",
                borderRadius: "20px",
                fontFamily: "monospace",
                letterSpacing: "0.5px",
              }}
            >
              {companyName}
            </span>
          )}
          <span style={{ color: "#f8fafc", fontSize: "14px", fontWeight: 600 }}>
            {title || "Candidate Video Introduction"}
          </span>
        </div>
      </div>

      {/* Bottom Controls Overlay Bar */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          padding: "16px 20px 14px 20px",
          background: "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.5) 60%, rgba(0,0,0,0) 100%)",
          display: "flex",
          flexDirection: "column",
          gap: "8px",
          opacity: showControls ? 1 : 0,
          transition: "opacity 0.25s ease",
          pointerEvents: showControls ? "auto" : "none",
          zIndex: 20,
        }}
      >
        {/* Timeline Scrubber Bar */}
        <div
          ref={timelineRef}
          onClick={handleSeek}
          onMouseMove={handleTimelineHover}
          onMouseLeave={handleTimelineLeave}
          style={{
            position: "relative",
            width: "100%",
            height: "8px",
            backgroundColor: "rgba(255, 255, 255, 0.2)",
            borderRadius: "4px",
            cursor: "pointer",
            marginBottom: "4px",
          }}
        >
          {/* Buffered progress bar */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: `${bufferedPercent}%`,
              backgroundColor: "rgba(255, 255, 255, 0.35)",
              borderRadius: "4px",
              transition: "width 0.2s ease",
            }}
          />

          {/* Played progress bar */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: `${progressPercent}%`,
              background: "linear-gradient(90deg, #6366f1 0%, #a855f7 100%)",
              borderRadius: "4px",
              boxShadow: "0 0 10px rgba(168, 85, 247, 0.5)",
            }}
          />

          {/* Scrubber Knob */}
          <div
            style={{
              position: "absolute",
              left: `${progressPercent}%`,
              top: "50%",
              transform: "translate(-50%, -50%)",
              width: "14px",
              height: "14px",
              borderRadius: "50%",
              backgroundColor: "#ffffff",
              boxShadow: "0 0 8px rgba(0,0,0,0.6)",
              pointerEvents: "none",
            }}
          />

          {/* Hover Time Tooltip */}
          {hoverTime !== null && (
            <div
              style={{
                position: "absolute",
                left: `${hoverPosition}%`,
                bottom: "16px",
                transform: "translateX(-50%)",
                backgroundColor: "rgba(15, 23, 42, 0.95)",
                color: "#e2e8f0",
                fontSize: "11px",
                fontFamily: "monospace",
                padding: "3px 8px",
                borderRadius: "6px",
                border: "1px solid rgba(255, 255, 255, 0.15)",
                pointerEvents: "none",
                whiteSpace: "nowrap",
              }}
            >
              {formatTime(hoverTime)}
            </div>
          )}
        </div>

        {/* Buttons Row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            {/* Play / Pause Button */}
            <button
              onClick={togglePlay}
              style={{
                background: "none",
                border: "none",
                color: "#ffffff",
                fontSize: "16px",
                cursor: "pointer",
                padding: "6px",
                display: "flex",
                alignItems: "center",
              }}
              title={isPlaying ? "Pause (Space)" : "Play (Space)"}
            >
              {isPlaying ? <FaPause /> : <FaPlay />}
            </button>

            {/* Skip Backward 10s */}
            <button
              onClick={() => handleSkip(-10)}
              style={{
                background: "none",
                border: "none",
                color: "#cbd5e1",
                fontSize: "13px",
                cursor: "pointer",
                padding: "6px",
                display: "flex",
                alignItems: "center",
                gap: "4px",
              }}
              title="Skip backward 10s (←)"
            >
              <FaUndo style={{ fontSize: "11px" }} />
              <span style={{ fontSize: "11px", fontFamily: "monospace" }}>10s</span>
            </button>

            {/* Skip Forward 10s */}
            <button
              onClick={() => handleSkip(10)}
              style={{
                background: "none",
                border: "none",
                color: "#cbd5e1",
                fontSize: "13px",
                cursor: "pointer",
                padding: "6px",
                display: "flex",
                alignItems: "center",
                gap: "4px",
              }}
              title="Skip forward 10s (→)"
            >
              <FaRedo style={{ fontSize: "11px" }} />
              <span style={{ fontSize: "11px", fontFamily: "monospace" }}>10s</span>
            </button>

            {/* Volume Control */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button
                onClick={toggleMute}
                style={{
                  background: "none",
                  border: "none",
                  color: "#ffffff",
                  fontSize: "16px",
                  cursor: "pointer",
                  padding: "4px",
                  display: "flex",
                  alignItems: "center",
                }}
                title={isMuted ? "Unmute (M)" : "Mute (M)"}
              >
                {isMuted || volume === 0 ? (
                  <FaVolumeMute />
                ) : volume < 0.5 ? (
                  <FaVolumeDown />
                ) : (
                  <FaVolumeUp />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                style={{
                  width: "70px",
                  height: "4px",
                  accentColor: "#a855f7",
                  cursor: "pointer",
                }}
              />
            </div>

            {/* Time Display */}
            <span
              style={{
                color: "#94a3b8",
                fontSize: "12px",
                fontFamily: "monospace",
                letterSpacing: "0.5px",
                marginLeft: "4px",
              }}
            >
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px", position: "relative" }}>
            {/* Speed Change Switcher */}
            <div style={{ position: "relative" }}>
              <button
                onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                style={{
                  backgroundColor: "rgba(255, 255, 255, 0.08)",
                  border: "1px solid rgba(255, 255, 255, 0.15)",
                  borderRadius: "8px",
                  color: "#f8fafc",
                  fontSize: "12px",
                  padding: "4px 10px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  fontFamily: "monospace",
                }}
                title="Playback Speed"
              >
                <BsSpeedometer2 size={13} style={{ color: "#c084f5" }} />
                <span>{playbackRate}x</span>
              </button>

              {/* Speed Menu Popup */}
              {showSpeedMenu && (
                <div
                  style={{
                    position: "absolute",
                    bottom: "38px",
                    right: 0,
                    backgroundColor: "rgba(15, 23, 42, 0.95)",
                    backdropFilter: "blur(12px)",
                    border: "1px solid rgba(255, 255, 255, 0.15)",
                    borderRadius: "10px",
                    padding: "6px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "2px",
                    boxShadow: "0 10px 25px rgba(0,0,0,0.7)",
                    zIndex: 30,
                    minWidth: "80px",
                  }}
                >
                  {SPEED_OPTIONS.map((rate) => (
                    <button
                      key={rate}
                      onClick={() => handleSpeedSelect(rate)}
                      style={{
                        background: rate === playbackRate ? "rgba(99, 102, 241, 0.3)" : "none",
                        color: rate === playbackRate ? "#c7d2fe" : "#94a3b8",
                        fontWeight: rate === playbackRate ? "bold" : "normal",
                        border: "none",
                        padding: "4px 10px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        cursor: "pointer",
                        textAlign: "left",
                        fontFamily: "monospace",
                      }}
                    >
                      {rate}x
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Fullscreen Toggle */}
            <button
              onClick={toggleFullscreen}
              style={{
                background: "none",
                border: "none",
                color: "#ffffff",
                fontSize: "15px",
                cursor: "pointer",
                padding: "6px",
                display: "flex",
                alignItems: "center",
              }}
              title={isFullscreen ? "Exit Fullscreen (F)" : "Fullscreen (F)"}
            >
              {isFullscreen ? <FaCompress /> : <FaExpand />}
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
