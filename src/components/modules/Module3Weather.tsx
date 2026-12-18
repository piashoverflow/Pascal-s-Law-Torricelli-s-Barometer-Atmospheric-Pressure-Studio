import React, { useEffect, useRef, useState } from 'react';
import {
  CloudRain,
  CloudLightning,
  Sun,
  Wind,
  Play,
  Pause,
  TrendingDown,
  TrendingUp,
  Activity,
} from 'lucide-react';
import { EmeraldSlider } from '../EmeraldSlider';
import { classifyWeather, WeatherCondition } from '../../physics/fluidMath';
import { TranslationDict } from '../../i18n/translations';

interface Module3WeatherProps {
  t: TranslationDict['module3'];
  resetSignal: number;
}

type ScenarioKey = 'rain' | 'storm' | 'clear' | 'gusty' | 'manual';

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

interface CloudPuff {
  x: number;
  y: number;
  scale: number;
  speed: number;
}

interface GustStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
}

function buildSeededHistory(endPressure: number, ratePer6h: number, points = 96): number[] {
  // 96 points spanning 24 hours (every 15 minutes)
  const arr: number[] = [];
  for (let i = 0; i < points; i++) {
    const fracFromStart = i / (points - 1); // 0 (-24h) .. 1 (Now)
    const hoursBack = (1 - fracFromStart) * 24;
    // Curve bends smoothly in the most recent 8 hours to match selected trend clearly
    const recentWeight = Math.min(1, hoursBack / 8);
    const earlyWeight = Math.max(0, (hoursBack - 8) / 16);
    const p =
      endPressure -
      (ratePer6h / 6) * (recentWeight * 7.2 + earlyWeight * 2.4) +
      Math.sin(i * 0.25) * 0.06;
    arr.push(Math.max(71.2, Math.min(78.8, p)));
  }
  return arr;
}

export const Module3Weather: React.FC<Module3WeatherProps> = ({ t, resetSignal }) => {
  const [scenario, setScenario] = useState<ScenarioKey>('rain');
  const [ratePer6h, setRatePer6h] = useState(-0.55); // -2.5 to +2.5 cmHg / 6h
  const [pressureCmHg, setPressureCmHg] = useState(74.8);
  const [isPlaying, setIsPlaying] = useState(true);

  const historyRef = useRef<number[]>(buildSeededHistory(74.8, -0.55));
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const stateRef = useRef({ ratePer6h, pressureCmHg, isPlaying });
  stateRef.current = { ratePer6h, pressureCmHg, isPlaying };

  const tRef = useRef(t);
  tRef.current = t;

  // Weather animation particles
  const rainRef = useRef<RainDrop[]>(
    Array.from({ length: 75 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 10 + Math.random() * 14,
      speed: 0.9 + Math.random() * 0.7,
    }))
  );

  const cloudsRef = useRef<CloudPuff[]>(
    Array.from({ length: 7 }, (_, i) => ({
      x: (i / 7) + Math.random() * 0.1,
      y: 0.1 + (i % 3) * 0.09,
      scale: 0.7 + (i % 3) * 0.25,
      speed: 0.015 + (i % 3) * 0.008,
    }))
  );

  const gustsRef = useRef<GustStreak[]>(
    Array.from({ length: 18 }, () => ({
      x: Math.random(),
      y: 0.18 + Math.random() * 0.66,
      len: 28 + Math.random() * 44,
      speed: 0.45 + Math.random() * 0.55,
    }))
  );

  const lightningFlashRef = useRef(0);

  const triggerScenario = (key: Exclude<ScenarioKey, 'manual'>) => {
    setScenario(key);
    setIsPlaying(true);
    if (key === 'rain') {
      setRatePer6h(-0.55);
      setPressureCmHg(74.8);
      historyRef.current = buildSeededHistory(74.8, -0.55);
    } else if (key === 'storm') {
      setRatePer6h(-1.95);
      setPressureCmHg(72.9);
      historyRef.current = buildSeededHistory(72.9, -1.95);
    } else if (key === 'clear') {
      setRatePer6h(0.55);
      setPressureCmHg(77.1);
      historyRef.current = buildSeededHistory(77.1, 0.55);
    } else if (key === 'gusty') {
      setRatePer6h(1.85);
      setPressureCmHg(77.9);
      historyRef.current = buildSeededHistory(77.9, 1.85);
    }
  };

  useEffect(() => {
    if (resetSignal > 0) {
      triggerScenario('rain');
    }
  }, [resetSignal]);

  // Live rolling pressure integrator (updates every 220ms when playing)
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setPressureCmHg((prev) => {
        const rate = stateRef.current.ratePer6h;
        // Drift gently according to rate, softly rebounding near physical bounds so trend stays readable
        let next = prev + rate * 0.022 + (Math.random() - 0.5) * 0.015;
        if (rate < -1.0) next = Math.max(71.8, Math.min(73.4, next));
        else if (rate < -0.2) next = Math.max(73.7, Math.min(75.3, next));
        else if (rate > 1.0) next = Math.max(77.1, Math.min(78.6, next));
        else if (rate > 0.2) next = Math.max(76.4, Math.min(78.0, next));
        else next = Math.max(75.5, Math.min(76.5, next));

        const hist = historyRef.current;
        hist.push(next);
        if (hist.length > 96) hist.shift();
        return next;
      });
    }, 220);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const analysis = classifyWeather(pressureCmHg, ratePer6h);
  const activeForecast = t.forecasts[analysis.condition];

  // 60 FPS Split-View Canvas Renderer (Barometer + Live Sky Scene + 24h Pressure Graph)
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = container.clientWidth;
    let height = container.clientHeight;

    const resize = () => {
      if (!container || !canvas) return;
      width = Math.max(320, container.clientWidth);
      height = Math.max(380, container.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let lastTime = performance.now();
    let smoothP = stateRef.current.pressureCmHg;

    const drawCloud = (cx: number, cy: number, scale: number, fill: string) => {
      ctx.save();
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(cx, cy, 18 * scale, 0, Math.PI * 2);
      ctx.arc(cx + 16 * scale, cy - 6 * scale, 22 * scale, 0, Math.PI * 2);
      ctx.arc(cx + 35 * scale, cy - 2 * scale, 17 * scale, 0, Math.PI * 2);
      ctx.arc(cx + 22 * scale, cy + 8 * scale, 18 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawTree = (bx: number, by: number, scale: number, bend: number, leafColor: string) => {
      ctx.save();
      // Bending trunk
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 4.5 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      const topX = bx + bend * 24 * scale;
      const topY = by - 36 * scale;
      ctx.quadraticCurveTo(bx + bend * 8 * scale, by - 18 * scale, topX, topY);
      ctx.stroke();

      // Foliage crown
      ctx.fillStyle = leafColor;
      ctx.beginPath();
      ctx.arc(topX, topY - 4 * scale, 15 * scale, 0, Math.PI * 2);
      ctx.arc(topX - 10 * scale, topY + 4 * scale, 11 * scale, 0, Math.PI * 2);
      ctx.arc(topX + 11 * scale, topY + 3 * scale, 12 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      const labels = tRef.current.canvasLabels;

      smoothP += (s.pressureCmHg - smoothP) * Math.min(1, dt * 8);
      const wx = classifyWeather(smoothP, s.ratePer6h);
      const cond = wx.condition;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#f8fcff';
      ctx.fillRect(0, 0, width, height);

      const isStacked = width < 640;
      const pad = 14;

      // Layout regions: Left Half (Barometer + Sky Window) | Right Half (24h Pressure Graph)
      const leftW = isStacked ? width - pad * 2 : Math.floor(width * 0.47) - pad * 1.5;
      const leftH = isStacked ? Math.floor(height * 0.5) - pad * 1.5 : height - pad * 2;
      const leftX = pad;
      const leftY = pad;

      const rightX = isStacked ? pad : leftX + leftW + pad;
      const rightY = isStacked ? leftY + leftH + pad : pad;
      const rightW = isStacked ? width - pad * 2 : width - rightX - pad;
      const rightH = isStacked ? height - rightY - pad : height - pad * 2;

      // =====================================================
      // 1. LEFT HALF: SYNCHRONIZED BAROMETER + LIVE SKY SCENE
      // =====================================================
      const baroColW = Math.min(72, Math.max(58, leftW * 0.22));
      const skyX = leftX + baroColW + 10;
      const skyW = leftW - baroColW - 10;

      // --- 1A. SYNCHRONIZED MERCURY BAROMETER COLUMN ---
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(leftX, leftY, baroColW, leftH, 12);
      ctx.fill();
      ctx.stroke();

      const tubeCX = leftX + baroColW * 0.44;
      const tubeTopY = leftY + 34;
      const tubeBotY = leftY + leftH - 36;
      const tubeH = tubeBotY - tubeTopY;
      const pMin = 71;
      const pMax = 79;
      const pNorm = Math.max(0, Math.min(1, (smoothP - pMin) / (pMax - pMin)));
      const mercY = tubeBotY - pNorm * tubeH;

      // Tube glass interior
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.roundRect(tubeCX - 7, tubeTopY, 14, tubeH + 8, [7, 7, 0, 0]);
      ctx.fill();

      // Mercury fill
      const mGrad = ctx.createLinearGradient(tubeCX - 6, 0, tubeCX + 6, 0);
      mGrad.addColorStop(0, '#475569');
      mGrad.addColorStop(0.45, '#cbd5e1');
      mGrad.addColorStop(1, '#334155');
      ctx.fillStyle = mGrad;
      ctx.fillRect(tubeCX - 5, mercY, 10, tubeBotY - mercY + 8);

      // Reservoir bulb at base
      ctx.beginPath();
      ctx.arc(tubeCX, tubeBotY + 12, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#64748b';
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Tube outline
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(tubeCX - 7, tubeTopY, 14, tubeH + 4, [7, 7, 0, 0]);
      ctx.stroke();

      // Scale ticks (71..79 cmHg)
      for (let v = 72; v <= 78; v += 2) {
        const ty = tubeBotY - ((v - pMin) / (pMax - pMin)) * tubeH;
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tubeCX + 8, ty);
        ctx.lineTo(tubeCX + 13, ty);
        ctx.stroke();

        ctx.fillStyle = '#334155';
        ctx.font = '600 9px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${v}`, tubeCX + 15, ty + 3);
      }

      // Live Meniscus Marker
      ctx.fillStyle = '#059669';
      ctx.beginPath();
      ctx.moveTo(tubeCX - 14, mercY - 4);
      ctx.lineTo(tubeCX - 7, mercY);
      ctx.lineTo(tubeCX - 14, mercY + 4);
      ctx.closePath();
      ctx.fill();

      // Header digital reading
      ctx.fillStyle = '#020617';
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${smoothP.toFixed(1)}`, leftX + baroColW / 2, leftY + 17);
      ctx.fillStyle = '#64748b';
      ctx.font = '600 8.5px "IBM Plex Mono", monospace';
      ctx.fillText('cmHg', leftX + baroColW / 2, leftY + 27);
      ctx.restore();

      // --- 1B. ANIMATED ATMOSPHERIC SKY WINDOW ---
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(skyX, leftY, skyW, leftH, 14);
      ctx.clip();

      // Sky gradient tuned to active weather condition
      const skyGrad = ctx.createLinearGradient(0, leftY, 0, leftY + leftH);
      if (cond === 'storm') {
        skyGrad.addColorStop(0, '#0f172a');
        skyGrad.addColorStop(0.6, '#334155');
        skyGrad.addColorStop(1, '#475569');
      } else if (cond === 'rain') {
        skyGrad.addColorStop(0, '#334155');
        skyGrad.addColorStop(0.55, '#64748b');
        skyGrad.addColorStop(1, '#94a3b8');
      } else if (cond === 'gusty') {
        skyGrad.addColorStop(0, '#0284c7');
        skyGrad.addColorStop(0.55, '#7dd3fc');
        skyGrad.addColorStop(1, '#fef3c7');
      } else {
        // clear / steady
        skyGrad.addColorStop(0, '#0284c7');
        skyGrad.addColorStop(0.55, '#38bdf8');
        skyGrad.addColorStop(1, '#e0f2fe');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(skyX, leftY, skyW, leftH);

      // Sun for clear / steady / gusty conditions
      if (cond === 'clear' || cond === 'steady' || cond === 'gusty') {
        const sunX = skyX + skyW * 0.78;
        const sunY = leftY + leftH * 0.22;
        const sunR = cond === 'clear' ? 24 : 20;

        // Warm glow halo
        const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 2.7);
        glow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
        glow.addColorStop(0.45, 'rgba(253, 224, 71, 0.35)');
        glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR * 2.7, 0, Math.PI * 2);
        ctx.fill();

        // Rotating sun rays
        ctx.save();
        ctx.translate(sunX, sunY);
        ctx.rotate(now * 0.0004);
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.75)';
        ctx.lineWidth = 2;
        for (let r = 0; r < 10; r++) {
          const a = (r / 10) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (sunR + 5), Math.sin(a) * (sunR + 5));
          ctx.lineTo(Math.cos(a) * (sunR + 13), Math.sin(a) * (sunR + 13));
          ctx.stroke();
        }
        ctx.restore();

        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Clouds moving across sky
      const cloudSpeedMult =
        cond === 'storm' ? 4.2 : cond === 'gusty' ? 3.5 : cond === 'rain' ? 1.8 : 0.7;
      const cloudFill =
        cond === 'storm'
          ? '#1e293b'
          : cond === 'rain'
            ? '#475569'
            : cond === 'gusty'
              ? 'rgba(255,255,255,0.78)'
              : 'rgba(255,255,255,0.92)';
      const visibleClouds = cond === 'clear' ? 2 : cond === 'steady' ? 3 : 7;

      cloudsRef.current.slice(0, visibleClouds).forEach((cl) => {
        cl.x = (cl.x + cl.speed * cloudSpeedMult * dt) % 1.35;
        const cx = skyX + (cl.x - 0.18) * skyW;
        const cy = leftY + 34 + cl.y * (leftH * 0.52);
        drawCloud(cx, cy, cl.scale, cloudFill);
      });

      // Occasional Lightning Flash in Storm
      if (cond === 'storm') {
        if (Math.random() < dt * 0.65 && lightningFlashRef.current <= 0) {
          lightningFlashRef.current = 1.0;
        }
        if (lightningFlashRef.current > 0) {
          ctx.fillStyle = `rgba(224, 242, 254, ${lightningFlashRef.current * 0.35})`;
          ctx.fillRect(skyX, leftY, skyW, leftH);

          // Crisp jagged lightning bolt
          if (lightningFlashRef.current > 0.5) {
            const lx = skyX + skyW * 0.45;
            const ly = leftY + leftH * 0.24;
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.lineTo(lx - 14, ly + 34);
            ctx.lineTo(lx + 4, ly + 42);
            ctx.lineTo(lx - 18, ly + 92);
            ctx.stroke();
          }
          lightningFlashRef.current = Math.max(0, lightningFlashRef.current - dt * 3.8);
        }
      }

      // Rain Droplets for Rain & Storm
      if (cond === 'rain' || cond === 'storm') {
        const dropCount = cond === 'storm' ? 75 : 40;
        const windSlope = cond === 'storm' ? -0.45 : -0.14;
        const speedMult = cond === 'storm' ? 1.85 : 1.0;

        ctx.strokeStyle =
          cond === 'storm' ? 'rgba(224, 242, 254, 0.72)' : 'rgba(224, 242, 254, 0.58)';
        ctx.lineWidth = cond === 'storm' ? 1.8 : 1.3;

        for (let i = 0; i < dropCount; i++) {
          const r = rainRef.current[i];
          r.y += r.speed * speedMult * dt;
          r.x += windSlope * r.speed * dt;
          if (r.y > 1) {
            r.y = 0.14;
            r.x = Math.random() * 1.2;
          }
          if (r.x < -0.1) r.x += 1.2;

          const rx = skyX + r.x * skyW;
          const ry = leftY + r.y * leftH;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx + windSlope * r.len * 1.6, ry + r.len);
          ctx.stroke();
        }
      }

      // Wind Streamlines for Gusty & Storm
      if (cond === 'gusty' || cond === 'storm') {
        const streakColor =
          cond === 'gusty' ? 'rgba(255, 255, 255, 0.65)' : 'rgba(186, 230, 253, 0.45)';
        ctx.strokeStyle = streakColor;
        ctx.lineWidth = 1.6;
        gustsRef.current.forEach((g) => {
          g.x = (g.x + g.speed * (cond === 'storm' ? 1.4 : 1.2) * dt) % 1.3;
          const gx = skyX + (g.x - 0.15) * skyW;
          const gy = leftY + g.y * leftH + Math.sin(now * 0.004 + g.y * 10) * 6;
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.quadraticCurveTo(gx + g.len * 0.5, gy - 5, gx + g.len, gy);
          ctx.stroke();
        });
      }

      // Rolling Green Hills & Swaying Trees
      const groundY = leftY + leftH - 42;
      ctx.fillStyle = cond === 'storm' ? '#064e3b' : cond === 'rain' ? '#047857' : '#10b981';
      ctx.beginPath();
      ctx.moveTo(skyX, leftY + leftH);
      ctx.lineTo(skyX, groundY);
      ctx.quadraticCurveTo(skyX + skyW * 0.35, groundY - 22, skyX + skyW * 0.68, groundY - 6);
      ctx.quadraticCurveTo(skyX + skyW * 0.88, groundY + 4, skyX + skyW, groundY - 12);
      ctx.lineTo(skyX + skyW, leftY + leftH);
      ctx.closePath();
      ctx.fill();

      // Tree sway dynamics driven by live wind speed
      const windNorm = wx.windSpeedKmh / 100;
      const swayBase =
        windNorm * 0.85 + Math.sin(now * (0.003 + windNorm * 0.008)) * (0.1 + windNorm * 0.32);
      const treeLeaf = cond === 'storm' ? '#065f46' : '#059669';
      drawTree(skyX + skyW * 0.24, groundY - 4, 0.95, swayBase, treeLeaf);
      drawTree(skyX + skyW * 0.52, groundY - 6, 0.78, swayBase * 1.1, treeLeaf);
      drawTree(skyX + skyW * 0.8, groundY - 1, 0.88, swayBase * 0.92, treeLeaf);

      // Floating Air Composition Inset (N2/O2 vs H2O vapor ratio)
      const insetW = Math.min(132, skyW * 0.52);
      const insetH = 44;
      const insetX = skyX + 10;
      const insetY = leftY + 10;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.beginPath();
      ctx.roundRect(insetX, insetY, insetW, insetH, 8);
      ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 9.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(labels.moistureInset, insetX + 8, insetY + 14);

      // Draw 12 representative molecules (H2O in cyan vs N2/O2 in white/slate)
      const totalDots = 12;
      const h2oDots = Math.max(1, Math.round(wx.vaporFraction * 20));
      for (let d = 0; d < totalDots; d++) {
        const dx = insetX + 12 + d * ((insetW - 22) / (totalDots - 1));
        const dy = insetY + 30 + Math.sin(now * 0.004 + d) * 2.5;
        ctx.fillStyle = d < h2oDots ? '#38bdf8' : '#cbd5e1';
        ctx.beginPath();
        ctx.arc(dx, dy, d < h2oDots ? 3.5 : 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Frame around Sky Window
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(skyX, leftY, skyW, leftH, 14);
      ctx.stroke();

      // =====================================================
      // 2. RIGHT HALF: 24-HOUR BAROMETRIC PRESSURE GRAPH
      // =====================================================
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(rightX, rightY, rightW, rightH, 14);
      ctx.fill();
      ctx.stroke();

      // Graph Header
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 12px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(labels.historyChart, rightX + 14, rightY + 22);

      const gLeft = rightX + 46;
      const gRight = rightX + rightW - 18;
      const gTop = rightY + 36;
      const gBot = rightY + rightH - 36;
      const gW = Math.max(80, gRight - gLeft);
      const gH = Math.max(90, gBot - gTop);

      const valToY = (cmHgVal: number) =>
        gBot - ((cmHgVal - pMin) / (pMax - pMin)) * gH;

      // Meteorological Threshold Bands
      const bands = [
        { from: 76.6, to: 79, color: 'rgba(16, 185, 129, 0.11)', label: labels.fairBand, txt: '#047857' },
        { from: 75.4, to: 76.6, color: 'rgba(14, 165, 233, 0.07)', label: labels.normalBand, txt: '#0369a1' },
        { from: 73.5, to: 75.4, color: 'rgba(245, 158, 11, 0.1)', label: labels.rainBand, txt: '#b45309' },
        { from: 71.0, to: 73.5, color: 'rgba(225, 29, 72, 0.1)', label: labels.stormBand, txt: '#be123c' },
      ];

      bands.forEach((b) => {
        const yTop = valToY(b.to);
        const yBot = valToY(b.from);
        ctx.fillStyle = b.color;
        ctx.fillRect(gLeft, yTop, gW, yBot - yTop);

        ctx.fillStyle = b.txt;
        ctx.font = '600 9.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(b.label, gRight - 6, yTop + 13);
      });

      // Horizontal Gridlines & Y-axis ticks
      for (let v = 71; v <= 79; v += 1) {
        const y = valToY(v);
        ctx.strokeStyle = v === 76 ? 'rgba(15, 23, 42, 0.28)' : 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = v === 76 ? 1.3 : 1;
        if (v === 76) ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(gLeft, y);
        ctx.lineTo(gRight, y);
        ctx.stroke();
        ctx.setLineDash([]);

        if (v % 2 === 1 || v === 76) {
          ctx.fillStyle = '#475569';
          ctx.font = '600 10px "IBM Plex Mono", monospace';
          ctx.textAlign = 'right';
          ctx.fillText(`${v}`, gLeft - 7, y + 3.5);
        }
      }

      // Vertical Time Gridlines (-24h to Now)
      const timeMarks = ['-24h', '-18h', '-12h', '-6h', labels.now];
      timeMarks.forEach((tm, idx) => {
        const tx = gLeft + (idx / (timeMarks.length - 1)) * gW;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tx, gTop);
        ctx.lineTo(tx, gBot);
        ctx.stroke();

        ctx.fillStyle = idx === timeMarks.length - 1 ? '#0f172a' : '#64748b';
        ctx.font = idx === timeMarks.length - 1 ? '700 10px "IBM Plex Mono", monospace' : '600 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(tm, tx, gBot + 16);
      });

      // Plot Live Pressure Curve
      const hist = historyRef.current;
      if (hist.length > 1) {
        const lineColor =
          cond === 'storm'
            ? '#e11d48'
            : cond === 'rain'
              ? '#d97706'
              : cond === 'gusty'
                ? '#0284c7'
                : '#059669';

        // Subtle area fill below curve
        const areaGrad = ctx.createLinearGradient(0, gTop, 0, gBot);
        areaGrad.addColorStop(0, `${lineColor}33`);
        areaGrad.addColorStop(1, `${lineColor}03`);

        ctx.beginPath();
        hist.forEach((val, i) => {
          const px = gLeft + (i / (hist.length - 1)) * gW;
          const py = valToY(val);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.lineTo(gRight, gBot);
        ctx.lineTo(gLeft, gBot);
        ctx.closePath();
        ctx.fillStyle = areaGrad;
        ctx.fill();

        // Main crisp line stroke
        ctx.beginPath();
        hist.forEach((val, i) => {
          const px = gLeft + (i / (hist.length - 1)) * gW;
          const py = valToY(val);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 2.8;
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Glowing current point at right edge
        const lastVal = hist[hist.length - 1];
        const endY = valToY(lastVal);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(gRight, endY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Axes frame
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(gLeft, gTop, gW, gH);
      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, []);

  const renderConditionIcon = (cond: WeatherCondition) => {
    if (cond === 'storm') return <CloudLightning className="w-5 h-5 text-rose-600 shrink-0" />;
    if (cond === 'rain') return <CloudRain className="w-5 h-5 text-amber-600 shrink-0" />;
    if (cond === 'gusty') return <Wind className="w-5 h-5 text-sky-600 shrink-0" />;
    return <Sun className="w-5 h-5 text-emerald-600 shrink-0" />;
  };

  const bannerTone =
    analysis.condition === 'storm'
      ? 'bg-rose-50 border-rose-200 text-rose-950'
      : analysis.condition === 'rain'
        ? 'bg-amber-50 border-amber-200 text-amber-950'
        : analysis.condition === 'gusty'
          ? 'bg-sky-50 border-sky-200 text-sky-950'
          : 'bg-emerald-50 border-emerald-200 text-emerald-950';

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full min-h-0">
      {/* LEFT CONTROL DOCK */}
      <aside className="w-full lg:w-[340px] shrink-0 bg-white/95 backdrop-blur-sm border border-sky-200 rounded-2xl shadow-sm p-5 flex flex-col gap-5 overflow-y-auto studio-scroll">
        <div>
          <h2 className="text-base font-bold text-slate-950 font-display">{t.controlsTitle}</h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{t.subheading}</p>
        </div>

        {/* One-Click Weather Scenarios */}
        <div className="space-y-2 pt-2 border-t border-sky-100">
          <div className="text-xs font-bold text-slate-600">{t.scenariosTitle}</div>

          <button
            type="button"
            onClick={() => triggerScenario('rain')}
            className={`w-full p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-2.5 ${
              scenario === 'rain'
                ? 'bg-amber-50 border-amber-400 shadow-xs'
                : 'bg-slate-50/70 border-sky-200 hover:bg-sky-50'
            }`}
          >
            <CloudRain className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-950 leading-snug">
                {t.scenarioGradualDrop}
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">{t.scenarioGradualDropSub}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => triggerScenario('storm')}
            className={`w-full p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-2.5 ${
              scenario === 'storm'
                ? 'bg-rose-50 border-rose-400 shadow-xs'
                : 'bg-slate-50/70 border-sky-200 hover:bg-sky-50'
            }`}
          >
            <CloudLightning className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-950 leading-snug">
                {t.scenarioSuddenDrop}
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">{t.scenarioSuddenDropSub}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => triggerScenario('clear')}
            className={`w-full p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-2.5 ${
              scenario === 'clear'
                ? 'bg-emerald-50 border-emerald-400 shadow-xs'
                : 'bg-slate-50/70 border-sky-200 hover:bg-sky-50'
            }`}
          >
            <Sun className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-950 leading-snug">
                {t.scenarioGradualRise}
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">{t.scenarioGradualRiseSub}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => triggerScenario('gusty')}
            className={`w-full p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-2.5 ${
              scenario === 'gusty'
                ? 'bg-sky-50 border-sky-400 shadow-xs'
                : 'bg-slate-50/70 border-sky-200 hover:bg-sky-50'
            }`}
          >
            <Wind className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-950 leading-snug">
                {t.scenarioSuddenRise}
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">{t.scenarioSuddenRiseSub}</div>
            </div>
          </button>
        </div>

        {/* Manual Rate of Change Slider */}
        <div className="pt-3 border-t border-sky-100 space-y-4">
          <EmeraldSlider
            id="rate-slider"
            label={t.manualRateLabel}
            value={ratePer6h}
            min={-2.5}
            max={2.5}
            step={0.05}
            unit="cmHg/6h"
            displayValue={`${ratePer6h >= 0 ? '+' : ''}${ratePer6h.toFixed(2)}`}
            minLabel="-2.5 (Storm)"
            maxLabel="+2.5 (Gusts)"
            onChange={(val) => {
              setScenario('manual');
              setRatePer6h(val);
            }}
          />

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              isPlaying
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-emerald-600 text-white hover:bg-emerald-700'
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isPlaying ? t.pauseSim : t.resumeSim}</span>
          </button>
        </div>
      </aside>

      {/* CENTER CANVAS STAGE (Split Barometer+Sky & 24h Pressure Graph + Forecast Banner) */}
      <section className="flex-1 min-w-0 bg-white/95 backdrop-blur-sm border border-sky-200 rounded-2xl shadow-sm flex flex-col overflow-hidden min-h-[480px]">
        <div className="px-5 py-3 border-b border-sky-100 flex flex-wrap items-center justify-between gap-2 bg-white">
          <div className="flex items-center gap-2 min-w-0">
            <Activity className="w-4 h-4 text-sky-600 shrink-0" />
            <h1 className="text-sm sm:text-base font-bold text-slate-950 truncate font-display">
              {t.heading}
            </h1>
          </div>
          <div className="font-mono-num text-xs font-bold text-slate-700 flex items-center gap-1.5">
            {ratePer6h < -0.1 ? (
              <TrendingDown className="w-4 h-4 text-rose-600" />
            ) : ratePer6h > 0.1 ? (
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            ) : null}
            <span>
              {pressureCmHg.toFixed(2)} cmHg ({analysis.hPa.toFixed(0)} hPa)
            </span>
          </div>
        </div>

        <div ref={containerRef} className="relative flex-1 w-full min-h-[360px]">
          <canvas ref={canvasRef} className="block w-full h-full" />
        </div>

        {/* Automated Meteorological Forecast Banner */}
        <div className={`mx-4 mb-4 p-3.5 rounded-xl border flex items-start gap-3 ${bannerTone}`}>
          <div className="mt-0.5">{renderConditionIcon(analysis.condition)}</div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold">{activeForecast.title}</span>
              <span className="text-xs font-bold">{activeForecast.status}</span>
            </div>
            <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{activeForecast.detail}</p>
          </div>
        </div>
      </section>

      {/* RIGHT TELEMETRY PANEL */}
      <aside className="w-full xl:w-[330px] shrink-0 bg-white/95 backdrop-blur-sm border border-sky-200 rounded-2xl shadow-sm p-5 flex flex-col gap-4 overflow-y-auto studio-scroll">
        <h2 className="text-base font-bold text-slate-950 font-display">{t.telemetryTitle}</h2>

        {/* Meteorological Readouts */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-3 rounded-xl bg-sky-50/80 border border-sky-200 col-span-2 flex items-baseline justify-between">
            <div>
              <div className="text-[11px] font-semibold text-slate-500">{t.currentPressure}</div>
              <div className="font-mono-num text-2xl font-bold text-slate-950 mt-0.5">
                {pressureCmHg.toFixed(2)}
                <span className="text-xs font-medium text-slate-500 ml-1">cmHg</span>
              </div>
            </div>
            <div className="font-mono-num text-sm font-bold text-sky-700">
              {analysis.hPa.toFixed(1)} hPa
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500">{t.pressureTrend}</div>
            <div
              className={`font-mono-num text-lg font-bold mt-0.5 ${
                ratePer6h < -0.2
                  ? 'text-rose-600'
                  : ratePer6h > 0.2
                    ? 'text-emerald-700'
                    : 'text-slate-900'
              }`}
            >
              {ratePer6h >= 0 ? '+' : ''}
              {ratePer6h.toFixed(2)}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200">
            <div className="text-[11px] font-semibold text-slate-500">{t.humidityLabel}</div>
            <div className="font-mono-num text-lg font-bold text-sky-800 mt-0.5">
              {analysis.humidityPct}%
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500">{t.airDensityLabel}</div>
            <div className="font-mono-num text-base font-bold text-slate-950 mt-0.5">
              {analysis.airDensityKgM3.toFixed(3)}
              <span className="text-[10px] font-normal text-slate-500 ml-1">kg/m³</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200">
            <div className="text-[11px] font-semibold text-slate-500">{t.windSpeedLabel}</div>
            <div className="font-mono-num text-base font-bold text-emerald-800 mt-0.5">
              {analysis.windSpeedKmh}
              <span className="text-[10px] font-normal text-emerald-700 ml-1">km/h</span>
            </div>
          </div>
        </div>

        {/* Forecast Mechanism Summary */}
        <div className="pt-3 border-t border-sky-100 space-y-2">
          <div className="text-xs font-bold text-slate-900">{t.forecastTitle}</div>
          <div className="p-3 rounded-xl bg-slate-50 border border-sky-100 text-xs text-slate-700 leading-relaxed">
            <div className="font-bold text-slate-950 mb-1">{activeForecast.title}</div>
            {activeForecast.mechanism}
          </div>
        </div>

        {/* Molecular Mass Explanation Card */}
        <div className="pt-3 border-t border-sky-100 space-y-2.5">
          <div className="text-xs font-bold text-slate-900">{t.molecularPhysicsTitle}</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[10.5px] font-semibold text-slate-600">{t.dryAirMass}</div>
              <div className="font-mono-num text-sm font-bold text-slate-900 mt-0.5">≈ 29 g/mol</div>
            </div>
            <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200">
              <div className="text-[10.5px] font-semibold text-sky-800">{t.vaporMass}</div>
              <div className="font-mono-num text-sm font-bold text-sky-700 mt-0.5">18 g/mol</div>
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{t.molecularNote}</p>
        </div>
      </aside>
    </div>
  );
};
