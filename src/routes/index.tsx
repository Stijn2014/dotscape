import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ornamentBrightness } from "@/lib/christmas-lights";
import { blendDot, transitionProgress, TRANSITION_SECONDS, type DotAppearance } from "@/lib/matrix-transition";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Lumen Grid — Ambient LED Matrix" },
      { name: "description", content: "A full-screen ambient LED matrix of glowing dots with slow, hypnotic color flows." },
      { property: "og:title", content: "Lumen Grid — Ambient LED Matrix" },
      { property: "og:description", content: "Glowing LED dots drifting through dreamy color palettes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type RGB = [number, number, number];
const PALETTES: Record<string, RGB[]> = {
  "Sunset Lava": [[255, 140, 40], [255, 95, 90], [220, 40, 140], [255, 190, 80]],
  Aurora: [[0, 120, 130], [110, 60, 200], [20, 200, 120], [40, 160, 200]],
  "Lo-Fi Midnight": [[60, 50, 170], [255, 150, 190], [180, 150, 240], [90, 80, 200]],
  "Forest Moss": [[6, 44, 30], [16, 185, 129], [110, 231, 183], [163, 230, 53]],
  "Warm Ember": [[160, 20, 20], [230, 70, 20], [255, 180, 50], [120, 10, 30]],
  "Christmas Eve": [[12, 60, 40], [170, 26, 40], [240, 200, 120], [235, 245, 250]],
};
const PATTERNS = ["Smooth Wave", "Organic Noise", "Gentle Pulse", "Floating Blobs", "Christmas Tree"] as const;
type Pattern = (typeof PATTERNS)[number];

// simple value noise
const perm = new Uint8Array(512);
{ let s = 1337; const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j]!, p[i]!]; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255]!; }
const fade = (t: number) => t * t * (3 - 2 * t);
function noise3(x: number, y: number, z: number) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const fx = fade(x - X), fy = fade(y - Y), fz = fade(z - Z);
  const h = (a: number, b: number, c: number) => perm[(perm[(perm[(a & 255)]! + (b & 255)) & 511]! + (c & 255)) & 511]! / 255;
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(
    l(l(h(X, Y, Z), h(X + 1, Y, Z), fx), l(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), fx), fy),
    l(l(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), fx), l(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), fx), fy), fz);
}
function samplePalette(p: RGB[], t: number): RGB {
  t = ((t % 1) + 1) % 1; const n = p.length; const f = t * n; const i = Math.floor(f); const k = fade(f - i);
  const a = p[i % n]!, b = p[(i + 1) % n]!;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

const ORN: RGB[] = [[230, 30, 45], [255, 190, 60], [240, 245, 255], [60, 140, 255], [255, 90, 160]];
const hash = (x: number, y: number) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
function treeDot(x: number, y: number, cols: number, rows: number, t: number): [RGB, number] {
  const top = Math.round(rows * 0.2), bottom = Math.round(rows * 0.8);
  const mid = cols / 2, dx = x + 0.5 - mid, H = bottom - top;
  const maxHalf = Math.min(cols * 0.32, H * 0.45);
  // star
  const sy = top - 1.5, sd = Math.hypot(dx, y - sy);
  const ray = Math.abs(dx) < 0.6 || Math.abs(y - sy) < 0.6;
  if (sd < 1.3 || (ray && sd < 2.6)) {
     const pulse = 0.88 + 0.12 * Math.sin(t * 5);
    return [sd < 0.8 ? [255, 240, 180] : [255, 195, 60], (sd < 1.3 ? 1 : 0.55) * pulse];
  }
  if (y >= top && y <= bottom) {
    const ty = (y - top) / H;
    const half = maxHalf * (0.12 + 0.88 * ty) * (0.72 + 0.28 * ((ty * 3) % 1));
    if (Math.abs(dx) < half) {
      const h = hash(x, y);
      if (h < 0.17) {
        const c = ORN[Math.floor(hash(y, x) * ORN.length)]!;
         return [c, ornamentBrightness(t, h)];
      }
      return [[20, 120 + 50 * noise3(x * 0.3, y * 0.3, t), 55], 0.45 + 0.25 * noise3(x * 0.4, y * 0.4, t * 2)];
    }
  }
  if (y > bottom && y <= bottom + 2 && Math.abs(dx) < Math.max(1, maxHalf * 0.12)) return [[120, 60, 25], 0.6];
  if (y > bottom + 2) return [[200, 215, 240], 0.12 + 0.05 * noise3(x * 0.5, y * 0.5, t)];
  return [[20, 30, 70], 0.08];
}

function Index() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
   const [palette, setPalette] = useState("Christmas Eve");
  const [pattern, setPattern] = useState<Pattern>("Christmas Tree");
  const [speed, setSpeed] = useState(1);
  const [visible, setVisible] = useState(false);
  const [snow, setSnow] = useState(true);
  type UserPreset = { id: string; name: string; palette: string; pattern: Pattern; speed: number; snow: boolean };
  const [presets, setPresets] = useState<UserPreset[]>(() => {
    if (typeof window === "undefined") return [];
    try { return JSON.parse(localStorage.getItem("dotscape-user-presets") || "[]") as UserPreset[]; }
    catch { return []; }
  });
  const [presetName, setPresetName] = useState("");
  const [selectedPreset, setSelectedPreset] = useState("");
  const [presetsOpen, setPresetsOpen] = useState(false);
  useEffect(() => {
    localStorage.setItem("dotscape-user-presets", JSON.stringify(presets));
  }, [presets]);
  const savePreset = () => {
    const name = presetName.trim();
    if (!name) return;
    const preset: UserPreset = { id: crypto.randomUUID(), name, palette, pattern, speed, snow };
    setPresets((current) => [...current, preset]);
    setSelectedPreset(preset.id);
    setPresetName("");
  };
  const applyPreset = (id: string) => {
    setSelectedPreset(id);
    const preset = presets.find((item) => item.id === id);
    if (!preset) return;
    setPalette(preset.palette);
    setPattern(preset.pattern);
    setSpeed(preset.speed);
    setSnow(preset.snow);
  };
  const deleteSelectedPreset = () => {
    if (!selectedPreset) return;
    setPresets((current) => current.filter((item) => item.id !== selectedPreset));
    setSelectedPreset("");
  };
  const cfg = useRef({ palette, pattern, speed, snow });
  cfg.current = { palette, pattern, speed, snow };

  useEffect(() => {
     const c = canvasRef.current;
     if (!c) return;
     const ctx = c.getContext("2d");
     if (!ctx) return;
    let raf = 0, t = 0, last = performance.now();
    let cols = 0, rows = 0, cell = 0, ox = 0, oy = 0;
    let displayed: DotAppearance[] = [], transitionFrom: DotAppearance[] = [];
    let selection = { palette: cfg.current.palette, pattern: cfg.current.pattern };
    let transitionElapsed = TRANSITION_SECONDS;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let sprite: HTMLCanvasElement;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth, h = window.innerHeight;
      c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.max(18, Math.min(w, h) / 32);
      cols = Math.max(1, Math.round(w / target)); cell = w / cols; rows = Math.ceil(h / cell);
      ox = 0; oy = (h - rows * cell) / 2;
      displayed = []; transitionFrom = [];
      transitionElapsed = TRANSITION_SECONDS;
      // white glow sprite, tinted per-dot via globalCompositeOperation trick avoided: draw glow with radial per color bucket
      sprite = document.createElement("canvas"); const s = 64; sprite.width = sprite.height = s;
      const g = sprite.getContext("2d")!; const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(0.35, "rgba(255,255,255,0.18)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
    };
    resize(); window.addEventListener("resize", resize);
    const flakes = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), s: 0.02 + Math.random() * 0.04, ph: Math.random() * 6.28, a: 0.35 + Math.random() * 0.5 }));
    let snowAmt = 1;
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt * cfg.current.speed * 0.15;
      if (selection.palette !== cfg.current.palette || selection.pattern !== cfg.current.pattern) {
        selection = { palette: cfg.current.palette, pattern: cfg.current.pattern };
        transitionFrom = displayed.slice();
        transitionElapsed = 0;
      }
      const progress = reducedMotion.matches ? 1 : transitionProgress(transitionElapsed);
      transitionElapsed += dt;
      const pal = PALETTES[cfg.current.palette]!; const pat = cfg.current.pattern;
      ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#050505";
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
      const r = cell * 0.32;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const u = x / cols, v = y / rows; let hue: number, br: number;
        if (pat === "Smooth Wave") {
          hue = 0.5 + 0.5 * Math.sin(u * 4 + t * 3 + Math.sin(v * 3 + t * 2));
          br = 0.55 + 0.45 * Math.sin(u * 6 - v * 4 + t * 4);
        } else if (pat === "Organic Noise") {
          hue = noise3(u * 3, v * 3, t) * 1.6; br = 0.3 + 0.8 * noise3(u * 5 + 40, v * 5, t * 1.5);
        } else if (pat === "Floating Blobs") {
          let f = 0, hs = 0;
          for (let b = 0; b < 6; b++) {
            const bx = 0.5 + 0.45 * Math.sin(t * (0.6 + b * 0.13) + b * 2.1) + 0.15 * (noise3(b * 7, t * 0.5, 1) - 0.5);
            const by = 0.5 + 0.45 * Math.cos(t * (0.5 + b * 0.17) + b * 1.3) + 0.15 * (noise3(b * 7, t * 0.5, 9) - 0.5);
            const rad = 0.08 + 0.07 * (0.5 + 0.5 * Math.sin(t * (0.9 + b * 0.2) + b));
            const dx = u - bx, dy = (v - by) * rows / cols;
            const w = (rad * rad) / (dx * dx + dy * dy + 1e-4);
            f += w; hs += w * (b / 6 + t * 0.1);
          }
          hue = hs / f + noise3(u * 2, v * 2, t * 0.7) * 0.3;
          br = Math.min(1, Math.max(0, (f - 0.6) * 0.9));
        } else if (pat === "Christmas Tree") {
          hue = 0; br = 0;
        } else {
          const d = Math.hypot(u - 0.5, (v - 0.5) * rows / cols);
          hue = d * 1.5 - t * 0.8; br = 0.5 + 0.5 * Math.sin(d * 14 - t * 8);
        }
        let col: RGB;
        if (pat === "Christmas Tree") { const tr = treeDot(x, y, cols, rows, t); col = tr[0]; br = tr[1]; }
        else { br = Math.max(0.08, Math.min(1, br)); col = samplePalette(pal, hue); }
        const index = y * cols + x;
        const target: DotAppearance = [col[0], col[1], col[2], br];
        const from = transitionFrom[index];
        const appearance = from && progress < 1 ? blendDot(from, target, progress) : target;
        displayed[index] = appearance;
        col = [appearance[0], appearance[1], appearance[2]]; br = appearance[3];
        const [R, G, B] = col;
        const cx = ox + (x + 0.5) * cell, cy = oy + (y + 0.5) * cell;
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = `rgb(${R * br * 0.9 + 8},${G * br * 0.9 + 8},${B * br * 0.9 + 8})`;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = br * 0.6; ctx.fillStyle = `rgb(${R | 0},${G | 0},${B | 0})`;
        ctx.beginPath(); ctx.arc(cx, cy, r * 1.6, 0, Math.PI * 2); ctx.globalAlpha = br * 0.12; ctx.fill();
        ctx.globalAlpha = br * 0.5; ctx.drawImage(sprite, cx - cell * 0.6, cy - cell * 0.6, cell * 1.2, cell * 1.2);
        ctx.globalAlpha = 1;
      }
      snowAmt += ((cfg.current.snow ? 1 : 0) - snowAmt) * Math.min(1, dt * 2);
      if (snowAmt > 0.01) {
        const W = window.innerWidth, H = window.innerHeight, sp = cfg.current.speed;
        ctx.globalCompositeOperation = "lighter";
        for (const f of flakes) {
          f.y += f.s * dt * sp; f.ph += dt * 0.6 * sp;
          if (f.y > 1.05) { f.y = -0.05; f.x = Math.random(); }
          const px = ((f.x + 0.03 * Math.sin(f.ph)) % 1 + 1) % 1 * W, py = f.y * H;
          const a = f.a * snowAmt;
          ctx.globalAlpha = a * 0.25; ctx.drawImage(sprite, px - cell * 0.9, py - cell * 0.9, cell * 1.8, cell * 1.8);
          ctx.globalAlpha = a; ctx.fillStyle = "rgb(225,235,255)";
          ctx.beginPath(); ctx.arc(px, py, cell * 0.14, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
     const show = () => { setVisible(true); clearTimeout(id); id = setTimeout(() => setVisible(false), 2500); };
    window.addEventListener("mousemove", show); window.addEventListener("touchstart", show);
     window.addEventListener("keydown", show);
     return () => { clearTimeout(id); window.removeEventListener("mousemove", show); window.removeEventListener("touchstart", show); window.removeEventListener("keydown", show); };
  }, []);

  const toggleFs = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  const sel = "bg-transparent text-sm text-foreground/90 outline-none cursor-pointer [&>option]:bg-background";

  return (
    <main className={`fixed inset-0 bg-matrix ${visible ? "" : "cursor-none"}`}>
      <canvas ref={canvasRef} className="block h-full w-full" />
       <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 flex w-max max-w-[calc(100%-2rem)] flex-wrap justify-center items-center gap-3 rounded-3xl sm:rounded-full border border-foreground/10 bg-background/40 px-4 py-2.5 backdrop-blur-xl transition-all duration-500 motion-reduce:transition-none ${visible ? "opacity-100 translate-y-0" : "pointer-events-none opacity-0 translate-y-4"}`}>
        <select aria-label="Palette" className={sel} value={palette} onChange={(e) => { setPalette(e.target.value); setSelectedPreset(""); }}>
          {Object.keys(PALETTES).map((p) => <option key={p}>{p}</option>)}
        </select>
        <span className="h-4 w-px bg-foreground/15" />
        <select aria-label="Pattern" className={sel} value={pattern} onChange={(e) => { setPattern(e.target.value as Pattern); setSelectedPreset(""); }}>
          {PATTERNS.map((p) => <option key={p}>{p}</option>)}
        </select>
        <span className="h-4 w-px bg-foreground/15" />
        <input aria-label="Speed" type="range" min={0.1} max={3} step={0.05} value={speed} onChange={(e) => { setSpeed(+e.target.value); setSelectedPreset(""); }} className="w-24 accent-foreground" />
        <span className="h-4 w-px bg-foreground/15" />
         <Button variant="ghost" size="icon" title="Toggle snow" aria-label="Toggle snow" aria-pressed={snow} onClick={() => { setSnow(!snow); setSelectedPreset(""); }} className={`h-7 w-7 hover:bg-foreground/10 ${snow ? "text-foreground" : "text-foreground/40 hover:text-foreground/80"}`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 2v20M4.9 7l14.2 10M4.9 17L19.1 7M9 4l3 2 3-2M9 20l3-2 3 2" /></svg>
         </Button>
        <span className="h-4 w-px bg-foreground/15" />
        <div className="relative">
          <Button variant="ghost" size="sm" onClick={() => setPresetsOpen((open) => !open)} aria-expanded={presetsOpen} className="h-7 px-2 text-xs hover:bg-foreground/10">
            Presets <span className="ml-1 text-foreground/50">{presets.length}</span>
          </Button>
          {presetsOpen && (
          <div className="absolute bottom-full right-0 mb-3 flex w-64 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-2xl border border-foreground/15 bg-background/95 p-3 text-foreground shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">My presets</span>
              <button type="button" onClick={() => setPresetsOpen(false)} className="text-xs text-foreground/50 hover:text-foreground" aria-label="Close presets">✕</button>
            </div>
            <select aria-label="Choose a preset" className="w-full rounded-lg border border-foreground/15 bg-background px-2 py-2 text-xs text-foreground" value={selectedPreset} onChange={(e) => applyPreset(e.target.value)}>
              <option value="">Choose saved preset...</option>
              {presets.map((preset) => <option key={preset.id} value={preset.id}>{preset.name}</option>)}
            </select>
            <div className="flex gap-2">
              <input aria-label="Preset name" value={presetName} onChange={(e) => setPresetName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") savePreset(); }} placeholder="Name this setup..." maxLength={32} className="min-w-0 flex-1 rounded-lg border border-foreground/15 bg-transparent px-2 py-2 text-xs text-foreground placeholder:text-foreground/50 outline-none" />
              <Button variant="ghost" size="sm" disabled={!presetName.trim()} onClick={savePreset} className="h-8 px-2 text-xs hover:bg-foreground/10">Save</Button>
            </div>
            <Button variant="ghost" size="sm" disabled={!selectedPreset} onClick={deleteSelectedPreset} className="h-7 justify-start px-2 text-xs text-red-300 hover:bg-red-500/10">Delete selected preset</Button>
          </div>
          )}
        </div>
        <span className="h-4 w-px bg-foreground/15" />
         <Button variant="ghost" size="icon" title="Fullscreen" aria-label="Fullscreen" onClick={toggleFs} className="h-7 w-7 text-foreground/80 hover:bg-foreground/10 hover:text-foreground">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
         </Button>
      </div>
    </main>
  );
}
