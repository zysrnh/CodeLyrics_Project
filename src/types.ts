export interface LyricWord {
  w: string;
  t: number;
  end: number;
}

export interface LyricLine {
  t: number;
  end: number;
  text: string;
  code: string;
  words: LyricWord[];
}

export interface CameraSettings {
  zoom: number;
  tiltDeg: number;
  shakeStrength: number;
  glowStrength: number;
  aspect: '9:16' | '16:9';
}
