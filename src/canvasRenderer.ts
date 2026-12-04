import { CameraSettings, LyricLine } from './types';

interface Token {
  text: string;
  color: string;
  glow: string;
}

function tokenizeTs(snippet: string): Token[] {
  if (snippet.trimStart().startsWith('//')) {
    return [{ text: snippet, color: '#f9a8d4', glow: 'rgba(244,114,182,0.75)' }];
  }
  const re =
    /(\/\/.*$|"[^"]*"|'[^']*'|\b(?:async|function|const|let|await|if|return|throw|new|true|false)\b|[A-Za-z_]\w*(?=\s*\()|\b(?:you|head|heart|toxins|my|bloodstream|sure|Error|Pain)\b)/gm;
  const tokens: Token[] = [];
  let last = 0;
  let m: RegExpExecArray | null;

  while ((m = re.exec(snippet)) !== null) {
    if (m.index > last) {
      tokens.push({
        text: snippet.slice(last, m.index),
        color: '#f8fafc',
        glow: 'rgba(226,232,240,0.4)',
      });
    }
    const tok = m[0];
    let color = '#7dd3fc';
    let glow = 'rgba(56,189,248,0.8)';
    if (tok.startsWith('//')) {
      color = '#f9a8d4';
      glow = 'rgba(244,114,182,0.8)';
    } else if (tok.startsWith('"') || tok.startsWith("'")) {
      color = '#fde68a';
      glow = 'rgba(251,191,36,0.8)';
    } else if (/^(async|function|const|let|await|if|return|throw|new|true|false)$/.test(tok)) {
      color = '#d8b4fe';
      glow = 'rgba(192,132,252,0.85)';
    } else if (/^(you|head|heart|toxins|my|bloodstream|sure|Error|Pain)$/.test(tok)) {
      color = '#fca5a5';
      glow = 'rgba(248,113,113,0.75)';
    }
    tokens.push({ text: tok, color, glow });
    last = re.lastIndex;
  }

  if (last < snippet.length) {
    tokens.push({
      text: snippet.slice(last),
      color: '#f8fafc',
      glow: 'rgba(226,232,240,0.4)',
    });
  }
  return tokens;
}

export function getVisibleCode(line: LyricLine, now: number): string {
  if (now < line.t) return '';
  if (now >= line.end) return line.code || line.text || '';

  if (line.words && line.words.length > 0) {
    let out = '';
    for (const word of line.words) {
      if (now >= word.end) {
        out += word.w;
      } else if (now > word.t) {
        const ratio = Math.min(1, Math.max(0, (now - word.t) / Math.max(0.05, word.end - word.t)));
        out += word.w.slice(0, Math.ceil(ratio * word.w.length));
        break;
      } else {
        break;
      }
    }
    return out;
  }

  const full = line.code || line.text || '';
  const ratio = Math.min(1, Math.max(0, (now - line.t) / Math.max(0.1, line.end - line.t)));
  return full.slice(0, Math.ceil(ratio * full.length));
}

export interface CameraState {
  camX: number;
  camY: number;
  camZoom: number;
  lastTs: number;
}

export function renderLyricsCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  lyrics: LyricLine[],
  now: number,
  energy: number,
  camera: CameraState,
  settings: CameraSettings,
  fileName: string
): void {
  const perfNow = performance.now();
  const dt = camera.lastTs > 0 ? Math.min(0.05, (perfNow - camera.lastTs) / 1000) : 1 / 60;
  camera.lastTs = perfNow;

  // 1. Dark background & ambient radial glow
  ctx.save();
  ctx.fillStyle = '#04060b';
  ctx.fillRect(0, 0, width, height);

  const g1 = ctx.createRadialGradient(width * 0.35, height * 0.38, 20, width * 0.35, height * 0.38, width * 0.7);
  g1.addColorStop(0, `rgba(168, 85, 247, ${(0.14 + energy * 0.1).toFixed(2)})`);
  g1.addColorStop(1, 'transparent');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, width, height);

  const g2 = ctx.createRadialGradient(width * 0.68, height * 0.62, 20, width * 0.68, height * 0.62, width * 0.7);
  g2.addColorStop(0, `rgba(56, 189, 248, ${(0.12 + energy * 0.08).toFixed(2)})`);
  g2.addColorStop(1, 'transparent');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, width, height);

  // Determine active line
  let activeIdx = -1;
  for (let i = 0; i < lyrics.length; i++) {
    if (now >= lyrics[i].t) activeIdx = i;
  }

  const fontSize = 30;
  const lineHeight = 52;
  ctx.font = `500 ${fontSize}px "JetBrains Mono", Consolas, monospace`;

  // Measure active cursor target position in editor space
  const activeLine = activeIdx >= 0 ? lyrics[activeIdx] : null;
  const activeTyped = activeLine ? getVisibleCode(activeLine, now) : '';
  const activeWidth = ctx.measureText(activeTyped).width;
  const targetCamX = activeWidth * 0.62;
  const targetCamY = Math.max(0, activeIdx) * lineHeight;

  // Smooth exponential tracking (60fps butter-smooth)
  const panAlpha = 1 - Math.exp(-7.5 * dt);
  camera.camX += (targetCamX - camera.camX) * panAlpha;
  camera.camY += (targetCamY - camera.camY) * panAlpha;

  // Dramatic smooth zoom per phrase/sentence (zero random jitter)
  let phraseEase = 0;
  if (activeLine) {
    const span = Math.max(0.4, activeLine.end - activeLine.t);
    const p = Math.min(1, Math.max(0, (now - activeLine.t) / span));
    phraseEase = Math.sin(p * Math.PI); // 0 -> 1 (mid phrase) -> 0 (transition)
  }
  const targetZoom = settings.zoom * (0.9 + phraseEase * 0.24 * settings.shakeStrength);
  const zoomAlpha = 1 - Math.exp(-5.5 * dt);
  camera.camZoom = (camera.camZoom || settings.zoom) + (targetZoom - (camera.camZoom || settings.zoom)) * zoomAlpha;

  const tSec = perfNow / 1000;
  const swayX = Math.sin(tSec * 0.9) * 5;
  const swayY = Math.cos(tSec * 0.7) * 4;

  // Apply angled camera matrix + phrase zoom
  ctx.save();
  const rad = (-settings.tiltDeg * Math.PI) / 180;
  ctx.translate(width * 0.46 + swayX, height * 0.44 + swayY);
  ctx.scale(camera.camZoom, camera.camZoom);
  ctx.rotate(rad);
  ctx.transform(1, 0.035, -0.09, 0.97, -camera.camX - 160, -camera.camY);

  // Subtle IDE header bar
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.font = `500 18px "JetBrains Mono", Consolas, monospace`;
  ctx.fillText(`TS  ${fileName}   ›   fn ${fileName.replace(/\.ts$/, '')}`, 0, -48);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-40, -30);
  ctx.lineTo(900, -30);
  ctx.stroke();

  // Render code lines (NO ctx.filter blur so 60fps stays locked!)
  ctx.font = `500 ${fontSize}px "JetBrains Mono", Consolas, monospace`;
  for (let i = 0; i < lyrics.length; i++) {
    const line = lyrics[i];
    const y = i * lineHeight;
    const isActive = i === activeIdx;
    const isPast = i < activeIdx;
    const typed = getVisibleCode(line, now);

    ctx.save();
    ctx.globalAlpha = isActive ? 1 : isPast ? 0.36 : 0.14;

    // Line number
    ctx.fillStyle = 'rgba(255,255,255,0.24)';
    ctx.shadowBlur = 0;
    ctx.fillText(String(i + 1).padStart(2, '0'), -56, y);

    // Highlighted tokens (fast rendering: light glow on active line only)
    let x = 0;
    const tokens = tokenizeTs(typed);
    if (isActive) {
      ctx.shadowBlur = Math.min(14, settings.glowStrength * 0.65);
    } else {
      ctx.shadowBlur = 0;
    }
    for (const tok of tokens) {
      ctx.fillStyle = tok.color;
      if (isActive) ctx.shadowColor = tok.glow;
      ctx.fillText(tok.text, x, y);
      x += ctx.measureText(tok.text).width;
    }

    // Glowing white cursor + subtle reflection
    if (isActive) {
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 18 + energy * 18;
      ctx.fillRect(x + 2, y - fontSize + 5, 4, fontSize + 4);

      ctx.save();
      ctx.globalAlpha = 0.07;
      ctx.translate(0, y + 18);
      ctx.scale(1, -0.5);
      ctx.fillStyle = '#94a3b8';
      ctx.shadowBlur = 0;
      ctx.fillText(typed, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  ctx.restore(); // end camera matrix

  // Peripheral Vignette
  const vig = ctx.createRadialGradient(
    width / 2,
    height * 0.45,
    width * 0.25,
    width / 2,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  vig.addColorStop(0, 'transparent');
  vig.addColorStop(0.7, 'rgba(3, 5, 10, 0.48)');
  vig.addColorStop(1, 'rgba(2, 3, 6, 0.94)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  // Clean bottom lyric subtitle
  if (activeLine && activeLine.text) {
    ctx.save();
    ctx.font = '600 30px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
    ctx.shadowColor = 'rgba(0,0,0,0.95)';
    ctx.shadowBlur = 14;
    ctx.fillText(activeLine.text, width / 2, height - 120);
    ctx.restore();
  }

  ctx.restore();
}
