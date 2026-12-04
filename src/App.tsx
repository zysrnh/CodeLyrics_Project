import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  FileJson,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Video,
} from 'lucide-react';
import { CameraState, renderLyricsCanvas } from './canvasRenderer';
import { buildLyricsFromText, THE_CURE_PRESET } from './presets';
import { CameraSettings, LyricLine } from './types';

export function App() {
  const [lyrics, setLyrics] = useState<LyricLine[]>(THE_CURE_PRESET);
  const [rawLyricsInput, setRawLyricsInput] = useState(
    THE_CURE_PRESET.map((l) => l.text).filter(Boolean).join('\n')
  );
  const [fileName, setFileName] = useState('theCure.ts');
  const [audioSrc, setAudioSrc] = useState('./song.mp4');
  const [audioLabel, setAudioLabel] = useState('song.mp4 (Demo The Cure)');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [syncMode, setSyncMode] = useState(false);
  const [syncCursor, setSyncCursor] = useState(0);
  const [timingOffset, setTimingOffset] = useState(0);
  const [settings, setSettings] = useState<CameraSettings>({
    zoom: 1.55,
    tiltDeg: 5,
    shakeStrength: 0.7,
    glowStrength: 18,
    aspect: '9:16',
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaRef = useRef<HTMLVideoElement | null>(null);
  const camRef = useRef<CameraState>({ camX: 0, camY: 0, camZoom: 1.55, lastTs: 0 });
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const destRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const freqDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const canvasW = settings.aspect === '9:16' ? 1080 : 1920;
  const canvasH = settings.aspect === '9:16' ? 1920 : 1080;

  const ensureAudioGraph = () => {
    const media = mediaRef.current;
    if (!media || audioCtxRef.current) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const src = ctx.createMediaElementSource(media);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    const dest = ctx.createMediaStreamDestination();

    src.connect(analyser);
    analyser.connect(ctx.destination);
    analyser.connect(dest);

    audioCtxRef.current = ctx;
    analyserRef.current = analyser;
    destRef.current = dest;
    freqDataRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
  };

  useEffect(() => {
    let rafId = 0;
    const loop = () => {
      const canvas = canvasRef.current;
      const media = mediaRef.current;
      if (canvas && media) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          let energy = 0.25;
          if (analyserRef.current && freqDataRef.current && isPlaying) {
            analyserRef.current.getByteFrequencyData(freqDataRef.current);
            let sum = 0;
            for (let i = 0; i < 8; i++) sum += freqDataRef.current[i];
            energy = sum / (8 * 255);
          }
          const now = Math.max(0, (media.currentTime || 0) - timingOffset);
          renderLyricsCanvas(
            ctx,
            canvas.width,
            canvas.height,
            lyrics,
            now,
            energy,
            camRef.current,
            settings,
            fileName
          );
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [lyrics, isPlaying, timingOffset, settings, fileName]);

  const togglePlay = async () => {
    const media = mediaRef.current;
    if (!media) return;
    ensureAudioGraph();
    if (audioCtxRef.current?.state === 'suspended') {
      await audioCtxRef.current.resume();
    }
    if (media.paused || media.ended) {
      if (media.ended) media.currentTime = 0;
      await media.play();
      setIsPlaying(true);
    } else {
      media.pause();
      setIsPlaying(false);
    }
  };

  const resetPlayback = () => {
    const media = mediaRef.current;
    if (!media) return;
    media.pause();
    media.currentTime = 0;
    camRef.current = { camX: 0, camY: 0, camZoom: settings.zoom, lastTs: 0 };
    setIsPlaying(false);
  };

  const handleUploadAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setAudioSrc(url);
    setAudioLabel(file.name);
    const cleanSlug = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9]+/g, '');
    if (cleanSlug && !/^(ssstik|snaptik|vid|audio|\d+)/i.test(cleanSlug)) {
      setFileName(`${cleanSlug}.ts`);
    }
    resetPlayback();
  };

  const handleApplyLyrics = () => {
    const media = mediaRef.current;
    const dur = media && Number.isFinite(media.duration) && media.duration > 2 ? media.duration : 35;
    const fnBase = fileName.replace(/\.ts$/, '') || 'song';
    const generated = buildLyricsFromText(rawLyricsInput, dur, fnBase);
    if (generated.length > 0) {
      setLyrics(generated);
      setSyncCursor(0);
      resetPlayback();
    }
  };

  const handleLoadJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          setLyrics(parsed as LyricLine[]);
          resetPlayback();
        }
      } catch {
        alert('Format lyrics.json tidak valid.');
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(lyrics, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'lyrics.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    const media = mediaRef.current;
    if (!canvas || !media || isExporting) return;

    ensureAudioGraph();
    if (audioCtxRef.current?.state === 'suspended') {
      await audioCtxRef.current.resume();
    }

    const canvasStream = canvas.captureStream(60);
    const combinedTracks = [...canvasStream.getVideoTracks()];
    if (destRef.current) {
      combinedTracks.push(...destRef.current.stream.getAudioTracks());
    }
    const stream = new MediaStream(combinedTracks);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : 'video/webm';

    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000 });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileName.replace(/\.ts$/, '')}_codelyrics.webm`;
      a.click();
      URL.revokeObjectURL(url);
      setIsExporting(false);
    };

    recorderRef.current = recorder;
    setIsExporting(true);
    media.currentTime = 0;
    camRef.current = { camX: 0, camY: 0, camZoom: settings.zoom, lastTs: 0 };
    recorder.start(200);
    await media.play();
    setIsPlaying(true);
  };

  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;
    const onEnded = () => {
      setIsPlaying(false);
      if (recorderRef.current && recorderRef.current.state === 'recording') {
        recorderRef.current.stop();
      }
    };
    media.addEventListener('ended', onEnded);
    return () => media.removeEventListener('ended', onEnded);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        void togglePlay();
      } else if (e.key === 'Enter' && syncMode) {
        e.preventDefault();
        const now = Number((mediaRef.current?.currentTime || 0).toFixed(2));
        setLyrics((prev) => {
          const next = structuredClone(prev);
          const flat: { lIdx: number; wIdx: number }[] = [];
          next.forEach((l, li) => l.words.forEach((_, wi) => flat.push({ lIdx: li, wIdx: wi })));
          if (syncCursor < flat.length) {
            const cur = flat[syncCursor];
            next[cur.lIdx].words[cur.wIdx].t = now;
            next[cur.lIdx].words[cur.wIdx].end = Number((now + 0.45).toFixed(2));
            if (cur.wIdx === 0) next[cur.lIdx].t = now;
            next[cur.lIdx].end = next[cur.lIdx].words[cur.wIdx].end;
            if (syncCursor > 0) {
              const pr = flat[syncCursor - 1];
              next[pr.lIdx].words[pr.wIdx].end = Math.max(
                next[pr.lIdx].words[pr.wIdx].t + 0.08,
                Number((now - 0.02).toFixed(2))
              );
              next[pr.lIdx].end =
                pr.lIdx === cur.lIdx
                  ? next[cur.lIdx].words[cur.wIdx].end
                  : next[pr.lIdx].words[pr.wIdx].end;
            }
          }
          return next;
        });
        setSyncCursor((c) => c + 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="studio-shell">
      {/* Left Studio Controls */}
      <aside className="studio-sidebar">
        <div className="brand">
          <Sparkles size={18} className="brand-icon" />
          <div>
            <h1>CodeLyrics Studio</h1>
            <p>1080×1920 Canvas + Audio Sync + Export</p>
          </div>
        </div>

        <section className="panel">
          <div className="panel-title">1. Lagu &amp; File Name</div>
          <label className="upload-btn">
            <Music size={15} />
            <span>Upload Lagu (.mp3 / .mp4 / .wav)</span>
            <input type="file" accept="audio/*,video/*" onChange={handleUploadAudio} hidden />
          </label>
          <div className="hint-text">Aktif: {audioLabel}</div>
          <input
            type="text"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            placeholder="theCure.ts"
            className="text-input"
          />
        </section>

        <section className="panel">
          <div className="panel-title">2. Lirik Lagu &rarr; Poetic TypeScript</div>
          <textarea
            rows={6}
            value={rawLyricsInput}
            onChange={(e) => setRawLyricsInput(e.target.value)}
            placeholder="Paste lirik lagu (1 baris per kalimat)..."
            className="textarea-input"
          />
          <div className="btn-row">
            <button type="button" onClick={handleApplyLyrics} className="btn-accent">
              Convert ke Kode TS
            </button>
            <label className="btn-ghost file-lbl">
              <FileJson size={14} />
              Load JSON
              <input type="file" accept=".json,application/json" onChange={handleLoadJson} hidden />
            </label>
          </div>
        </section>

        <section className="panel">
          <div className="panel-title">3. Sinkronisasi Suara</div>
          <div className="btn-row">
            <button
              type="button"
              onClick={() => setTimingOffset((v) => Math.round((v - 0.2) * 10) / 10)}
              className="btn-ghost"
            >
              -0.2s
            </button>
            <span className="offset-val">
              {timingOffset >= 0 ? `+${timingOffset.toFixed(1)}s` : `${timingOffset.toFixed(1)}s`}
            </span>
            <button
              type="button"
              onClick={() => setTimingOffset((v) => Math.round((v + 0.2) * 10) / 10)}
              className="btn-ghost"
            >
              +0.2s
            </button>
          </div>
          <div className="btn-row">
            <button
              type="button"
              onClick={() => {
                setSyncMode((s) => !s);
                setSyncCursor(0);
              }}
              className={syncMode ? 'btn-accent' : 'btn-ghost'}
            >
              <Timer size={14} />
              {syncMode ? 'Sync ON (Tap Enter)' : 'Tap Sync Mode'}
            </button>
            <button type="button" onClick={handleDownloadJson} className="btn-ghost">
              <Download size={14} />
              Save JSON
            </button>
          </div>
        </section>

        <section className="panel">
          <div className="panel-title">4. Kamera &amp; Efek Dramatis</div>
          <label className="slider-row">
            <span>Macro Zoom ({settings.zoom.toFixed(2)}x)</span>
            <input
              type="range"
              min="1.1"
              max="2.2"
              step="0.05"
              value={settings.zoom}
              onChange={(e) => setSettings((s) => ({ ...s, zoom: Number(e.target.value) }))}
            />
          </label>
          <label className="slider-row">
            <span>Camera Tilt ({settings.tiltDeg}&deg;)</span>
            <input
              type="range"
              min="0"
              max="12"
              step="1"
              value={settings.tiltDeg}
              onChange={(e) => setSettings((s) => ({ ...s, tiltDeg: Number(e.target.value) }))}
            />
          </label>
          <label className="slider-row">
            <span>Phrase Zoom ({settings.shakeStrength.toFixed(1)})</span>
            <input
              type="range"
              min="0"
              max="1.5"
              step="0.1"
              value={settings.shakeStrength}
              onChange={(e) => setSettings((s) => ({ ...s, shakeStrength: Number(e.target.value) }))}
            />
          </label>
        </section>
      </aside>

      {/* Right Live Canvas Preview + Video Export */}
      <main className="studio-stage">
        <div className="stage-toolbar">
          <button type="button" onClick={() => void togglePlay()} className="btn-accent">
            {isPlaying ? <Pause size={15} /> : <Play size={15} />}
            {isPlaying ? 'Pause' : 'Play (Space)'}
          </button>
          <button type="button" onClick={resetPlayback} className="btn-ghost">
            <RotateCcw size={15} />
            Reset
          </button>
          <button
            type="button"
            onClick={() =>
              setSettings((s) => ({ ...s, aspect: s.aspect === '9:16' ? '16:9' : '9:16' }))
            }
            className="btn-ghost"
          >
            {settings.aspect}
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleExportVideo()}
            className="btn-export"
          >
            <Video size={15} />
            {isExporting ? 'Recording...' : 'Export Video (.webm)'}
          </button>
        </div>

        <div className={`canvas-frame ${settings.aspect === '9:16' ? 'portrait' : 'landscape'}`}>
          <canvas ref={canvasRef} width={canvasW} height={canvasH} />
        </div>
      </main>

      <video ref={mediaRef} src={audioSrc} playsInline preload="auto" style={{ display: 'none' }} />
    </div>
  );
}

export default App;
