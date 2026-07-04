"use client";

import React, { useState, useEffect, useRef } from "react";

interface AudioPlayerProps {
  speechText: string;
}

export default function AudioPlayer({ speechText }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>("");
  const [speed, setSpeed] = useState(1);
  const [currentSentenceIdx, setCurrentSentenceIdx] = useState<number>(-1);

  // References
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const sentencesRef = useRef<string[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Split text into clean sentences for sequential reading
  useEffect(() => {
    if (speechText) {
      // Split sentences on punctuation followed by spaces
      sentencesRef.current = speechText
        .split(/(?<=[.!?])\s+/)
        .filter((s) => s.trim().length > 0);
      setCurrentSentenceIdx(-1);
    }
  }, [speechText]);

  // Load available voices
  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      synthRef.current = window.speechSynthesis;
      
      const loadVoices = () => {
        const availableVoices = window.speechSynthesis.getVoices();
        setVoices(availableVoices);
        
        // Pick a default high-quality English voice if possible
        const defaultVoice = availableVoices.find(
          (v) => v.lang.startsWith("en") && (v.name.includes("Google") || v.name.includes("Natural"))
        ) || availableVoices.find((v) => v.lang.startsWith("en")) || availableVoices[0];
        
        if (defaultVoice) {
          setSelectedVoiceName(defaultVoice.name);
        }
      };

      loadVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }

    return () => {
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, []);

  // Speak a specific sentence
  const speakSentence = (index: number) => {
    if (!synthRef.current || index < 0 || index >= sentencesRef.current.length) {
      // Finished speaking all sentences
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentSentenceIdx(-1);
      return;
    }

    // Cancel anything currently playing
    synthRef.current.cancel();

    const sentence = sentencesRef.current[index];
    const utterance = new SpeechSynthesisUtterance(sentence);
    utteranceRef.current = utterance;

    // Set voice
    const activeVoice = voices.find((v) => v.name === selectedVoiceName);
    if (activeVoice) {
      utterance.voice = activeVoice;
    }

    // Set speed
    utterance.rate = speed;

    // Callbacks
    utterance.onstart = () => {
      setCurrentSentenceIdx(index);
    };

    utterance.onend = () => {
      // Queue next sentence if we are still playing and not paused
      if (isPlaying && !isPaused) {
        speakSentence(index + 1);
      }
    };

    utterance.onerror = (e) => {
      console.error("Speech Synthesis Error:", e);
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentSentenceIdx(-1);
    };

    synthRef.current.speak(utterance);
  };

  // Play controls
  const handlePlay = () => {
    if (!synthRef.current) return;

    if (isPaused) {
      // Resume
      synthRef.current.resume();
      setIsPaused(false);
      setIsPlaying(true);
    } else {
      // Start from beginning or current sentence
      setIsPlaying(true);
      setIsPaused(false);
      const startFrom = currentSentenceIdx >= 0 ? currentSentenceIdx : 0;
      speakSentence(startFrom);
    }
  };

  const handlePause = () => {
    if (!synthRef.current) return;
    synthRef.current.pause();
    setIsPaused(true);
    setIsPlaying(false);
  };

  const handleStop = () => {
    if (!synthRef.current) return;
    synthRef.current.cancel();
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentSentenceIdx(-1);
  };

  // Adjust speed mid-speech
  const handleSpeedChange = (newSpeed: number) => {
    setSpeed(newSpeed);
    if (isPlaying && currentSentenceIdx >= 0) {
      // Re-trigger current sentence with new speed
      speakSentence(currentSentenceIdx);
    }
  };

  return (
    <div className="auditory-container fade-in">
      <div style={{ width: "100%", textAlign: "left" }}>
        <h3 style={{ fontSize: "18px", fontWeight: "600", color: "white" }}>Auditory Lecture Player</h3>
        <p style={{ color: "var(--text-muted)", fontSize: "14px", marginTop: "4px" }}>
          Listen to the customized explanation of your text. Follow along with the visual highlighter.
        </p>
      </div>

      {/* Rotating Vinyl Disk indicator */}
      <div className={`audio-disk ${isPlaying ? "playing" : ""}`}>
        <div className="audio-disk-inner" />
      </div>

      {/* Control Buttons */}
      <div className="audio-controls">
        {isPlaying ? (
          <button className="btn audio-btn" onClick={handlePause} title="Pause">
            ⏸️
          </button>
        ) : (
          <button className="btn audio-btn btn-primary" onClick={handlePlay} title="Play">
            ▶️
          </button>
        )}
        <button className="btn audio-btn" onClick={handleStop} title="Stop">
          ⏹️
        </button>
      </div>

      {/* Settings Grid */}
      <div className="audio-settings">
        <div className="slider-row">
          <span className="input-label" style={{ minWidth: "80px" }}>Voice Speed</span>
          <input
            type="range"
            min="0.5"
            max="2"
            step="0.1"
            value={speed}
            onChange={(e) => handleSpeedChange(parseFloat(e.target.value))}
            className="audio-slider"
          />
          <span style={{ fontSize: "13px", fontWeight: "600", width: "35px" }}>{speed}x</span>
        </div>

        <div className="input-group">
          <label className="input-label">Select Voice Accent</label>
          <select
            value={selectedVoiceName}
            onChange={(e) => setSelectedVoiceName(e.target.value)}
            className="audio-select"
          >
            {voices.map((voice, idx) => (
              <option key={idx} value={voice.name}>
                {voice.name} ({voice.lang})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Interactive Highlighter Transcript */}
      <div className="speech-transcript">
        {sentencesRef.current.map((sentence, idx) => {
          const isActive = idx === currentSentenceIdx;
          return (
            <span
              key={idx}
              className={isActive ? "highlighted-sentence" : ""}
              style={{
                transition: "background var(--transition-fast)",
                cursor: "pointer",
                marginRight: "6px",
                display: "inline-block",
                color: isActive ? "white" : "var(--text-muted)"
              }}
              onClick={() => {
                if (isPlaying) {
                  speakSentence(idx);
                } else {
                  setCurrentSentenceIdx(idx);
                  setIsPlaying(true);
                  speakSentence(idx);
                }
              }}
            >
              {sentence}{" "}
            </span>
          );
        })}
      </div>
    </div>
  );
}
