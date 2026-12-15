import React, { useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, RotateCcw, Square, Volume2, AlertCircle } from 'lucide-react';
import type { LanguageCode } from '../types';

interface VoicePlayerProps {
  text: string;
  language: LanguageCode;
  onLanguageChange?: (lang: LanguageCode) => void;
  title?: string;
  compact?: boolean;
}

const LANG_OPTIONS: Array<{ code: LanguageCode; label: string; bcp47: string }> = [
  { code: 'en', label: 'English', bcp47: 'en-US' },
  { code: 'ta', label: 'தமிழ் (Tamil)', bcp47: 'ta-IN' },
  { code: 'hi', label: 'हिन्दी (Hindi)', bcp47: 'hi-IN' },
];

export const VoicePlayer: React.FC<VoicePlayerProps> = ({
  text,
  language,
  onLanguageChange,
  title = 'Listen to Explanation',
  compact = false,
}) => {
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle');
  const [speed, setSpeed] = useState<number>(1);
  const [notice, setNotice] = useState<string | null>(null);
  const [engineUsed, setEngineUsed] = useState<'gemini' | 'browser' | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setStatus('idle');
  };

  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, []);

  // Stop playback if text or language changes
  useEffect(() => {
    stopPlayback();
    setNotice(null);
  }, [text, language]);

  // Apply playback rate live
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  const playWithBrowserFallback = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setNotice(
        'Voice playback is not supported in this browser. Please read the text explanation shown above.'
      );
      setStatus('idle');
      return;
    }

    window.speechSynthesis.cancel();
    const langMeta = LANG_OPTIONS.find((l) => l.code === language) || LANG_OPTIONS[0];
    const voices = window.speechSynthesis.getVoices();
    const matchingVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith(langMeta.code)
    );

    if (!matchingVoice && language !== 'en') {
      setNotice(
        `A ${langMeta.label} voice is unavailable on this device/cloud session. Showing text explanation; attempting default speech synthesis.`
      );
    }

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = langMeta.bcp47;
    if (matchingVoice) utter.voice = matchingVoice;
    utter.rate = speed;
    utter.onend = () => setStatus('idle');
    utter.onerror = () => {
      setStatus('idle');
      setNotice(
        'Audio playback could not start for this language on your browser. Text output remains available above.'
      );
    };
    utteranceRef.current = utter;
    setEngineUsed('browser');
    setStatus('playing');
    window.speechSynthesis.speak(utter);
  };

  const handlePlay = async () => {
    if (!text.trim()) return;
    setNotice(null);

    if (status === 'paused') {
      if (audioRef.current) {
        await audioRef.current.play();
        setStatus('playing');
        return;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.resume();
        setStatus('playing');
        return;
      }
    }

    stopPlayback();
    setStatus('loading');

    try {
      const res = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language }),
      });
      const data = await res.json();
      if (data.available && data.audioBase64) {
        const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
        audio.playbackRate = speed;
        audio.onended = () => setStatus('idle');
        audio.onerror = () => playWithBrowserFallback();
        audioRef.current = audio;
        setEngineUsed('gemini');
        setStatus('playing');
        await audio.play();
        return;
      }
      playWithBrowserFallback();
    } catch {
      playWithBrowserFallback();
    }
  };

  const handlePause = () => {
    if (audioRef.current && status === 'playing') {
      audioRef.current.pause();
      setStatus('paused');
    } else if (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      status === 'playing'
    ) {
      window.speechSynthesis.pause();
      setStatus('paused');
    }
  };

  const handleReplay = () => {
    stopPlayback();
    void handlePlay();
  };

  return (
    <div
      className={`rounded-2xl border border-[#CBB5FF]/55 bg-gradient-to-r from-[#FAF7FF] via-white/90 to-[#F8DDF2]/45 ${
        compact ? 'p-3.5' : 'p-4'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#542B91] text-white shadow-sm">
            {status === 'playing' ? (
              <Volume2 className="h-5 w-5" />
            ) : (
              <Mic className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-[#211746]">{title}</p>
            <div className="flex items-center gap-2 text-xs text-[#542B91]/80">
              <span>
                {status === 'loading'
                  ? 'Preparing audio...'
                  : status === 'playing'
                  ? engineUsed === 'gemini'
                    ? 'Playing neural voice'
                    : 'Playing device voice'
                  : status === 'paused'
                  ? 'Paused'
                  : 'Ready to read aloud'}
              </span>
              {status === 'playing' && (
                <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                  <span className="w-0.5 h-2 bg-[#542B91] animate-bounce rounded-full" />
                  <span className="w-0.5 h-3 bg-[#7C4DFF] animate-bounce rounded-full [animation-delay:120ms]" />
                  <span className="w-0.5 h-1.5 bg-[#542B91] animate-bounce rounded-full [animation-delay:240ms]" />
                  <span className="w-0.5 h-2.5 bg-[#7C4DFF] animate-bounce rounded-full [animation-delay:60ms]" />
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onLanguageChange && (
            <select
              aria-label="Audio explanation language"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className="rounded-lg border border-[#CBB5FF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#211746] focus:outline-none focus:ring-2 focus:ring-[#542B91]"
            >
              {LANG_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Speech speed"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="rounded-lg border border-[#CBB5FF] bg-white px-2 py-1.5 text-xs font-mono tabular-nums text-[#211746] focus:outline-none focus:ring-2 focus:ring-[#542B91]"
          >
            <option value={0.75}>0.75x</option>
            <option value={1}>1.0x</option>
            <option value={1.25}>1.25x</option>
          </select>

          <div className="flex items-center gap-1.5">
            {status === 'playing' ? (
              <button
                type="button"
                onClick={handlePause}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#542B91] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#3f1e70] whitespace-nowrap"
              >
                <Pause className="h-3.5 w-3.5" />
                Pause
              </button>
            ) : (
              <button
                type="button"
                disabled={status === 'loading'}
                onClick={handlePlay}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#542B91] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#3f1e70] disabled:opacity-60 whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5" />
                {status === 'paused' ? 'Resume' : 'Listen'}
              </button>
            )}

            {(status === 'playing' || status === 'paused') && (
              <>
                <button
                  type="button"
                  onClick={stopPlayback}
                  aria-label="Stop audio"
                  className="inline-flex items-center justify-center rounded-lg border border-[#CBB5FF] bg-white p-1.5 text-[#542B91] transition hover:bg-[#E8D8FF]/40"
                >
                  <Square className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleReplay}
                  aria-label="Replay audio"
                  className="inline-flex items-center justify-center rounded-lg border border-[#CBB5FF] bg-white p-1.5 text-[#542B91] transition hover:bg-[#E8D8FF]/40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {notice && (
        <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-[#FEF3C7]/80 px-3 py-2 text-xs text-[#92400E]">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
    </div>
  );
};
