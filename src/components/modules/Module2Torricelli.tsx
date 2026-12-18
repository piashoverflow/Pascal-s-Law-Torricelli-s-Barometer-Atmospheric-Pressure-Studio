import React, { useEffect, useRef, useState } from 'react';
import { Mountain, Play, Pause, RotateCcw, Wind, AlertTriangle } from 'lucide-react';
import { EmeraldSlider } from '../EmeraldSlider';
import { computeCanCrush, computeTorricelliAltitude } from '../../physics/fluidMath';
import { TranslationDict } from '../../i18n/translations';

interface Module2TorricelliProps {
  t: TranslationDict['module2'];
  resetSignal: number;
}

interface AirDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tier: number; // 0..1 altitude band
}

export const Module2Torricelli: React.FC<Module2TorricelliProps> = ({ t, resetSignal }) => {
  const [mode, setMode] = useState<'barometer' | 'can'>('barometer');
  const [altitude, setAltitude] = useState(0); // 0..10000 m
  const [tiltAngle, setTiltAngle] = useState(0); // 0..55 deg
  const [fluid, setFluid] = useState<'mercury' | 'water'>('mercury');

  // Mode B state
  const [evacuation, setEvacuation] = useState(0); // 0..98 %
  const [autoPump, setAutoPump] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingAltRef = useRef(false);
  const altStripRef = useRef({ x: 0, y: 0, w: 0, h: 0 });

  const stateRef = useRef({ mode, altitude, tiltAngle, fluid, evacuation, autoPump });
  stateRef.current = { mode, altitude, tiltAngle, fluid, evacuation, autoPump };

  const tRef = useRef(t);
  tRef.current = t;

  // Ambient molecules for altitude strip & can interior
  const altDotsRef = useRef<AirDot[]>(
    Array.from({ length: 75 }, () => {
      // Bias distribution heavier toward sea level (tier near 0)
      const tier = Math.pow(Math.random(), 1.85);
      return {
        x: Math.random(),
        y: 1 - tier,
        vx: (Math.random() - 0.5) * 0.14,
        vy: (Math.random() - 0.5) * 0.08,
        tier,
      };
    })
  );

  const canMoleculesRef = useRef(
    Array.from({ length: 48 }, () => ({
      x: Math.random() * 0.86 + 0.07,
      y: Math.random() * 0.86 + 0.07,
      vx: (Math.random() - 0.5) * 1.4,
      vy: (Math.random() - 0.5) * 1.4,
    }))
  );

  const smoothTiltRef = useRef(0);
  const smoothAltRef = useRef(0);
  const smoothEvacRef = useRef(0);

  useEffect(() => {
    if (resetSignal > 0) {
      setAltitude(0);
      setTiltAngle(0);
      setFluid('mercury');
      setEvacuation(0);
      setAutoPump(false);
    }
  }, [resetSignal]);

  // Auto-evacuate pump timer in Mode B
  useEffect(() => {
    if (!autoPump || mode !== 'can') return;
    const id = window.setInterval(() => {
      setEvacuation((prev) => {
        if (prev >= 98) {
          setAutoPump(false);
          return 98;
        }
        return Math.min(98, prev + 1.5);
      });
    }, 55);
    return () => window.clearInterval(id);
  }, [autoPump, mode]);

  const baroData = computeTorricelliAltitude(altitude, tiltAngle, fluid);
  const canData = computeCanCrush(evacuation);

  // 60 FPS Canvas Rendering Loop for Mode A & Mode B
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
      height = Math.max(440, container.clientHeight);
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

    const drawArrow = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      color: string,
      lw = 2.2,
      head = 7
    ) => {
      const ang = Math.atan2(y2 - y1, x2 - x1);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - head * Math.cos(ang - Math.PI / 6), y2 - head * Math.sin(ang - Math.PI / 6));
      ctx.lineTo(x2 - head * Math.cos(ang + Math.PI / 6), y2 - head * Math.sin(ang + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const renderModeA = (now: number, dt: number) => {
      const s = stateRef.current;
      const labels = tRef.current.canvasLabels;

      smoothAltRef.current += (s.altitude - smoothAltRef.current) * Math.min(1, dt * 10);
      smoothTiltRef.current += (s.tiltAngle - smoothTiltRef.current) * Math.min(1, dt * 12);

      const curAlt = smoothAltRef.current;
      const curTilt = smoothTiltRef.current;
      const data = computeTorricelliAltitude(curAlt, curTilt, s.fluid);

      // Background
      ctx.fillStyle = '#f8fcff';
      ctx.fillRect(0, 0, width, height);

      // --- LEFT ALTITUDE PROFILE STRIP ---
      const stripX = 16;
      const stripY = 16;
      const stripW = Math.max(122, Math.min(182, width * 0.27));
      const stripH = height - 32;
      altStripRef.current = { x: stripX, y: stripY, w: stripW, h: stripH };

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(stripX, stripY, stripW, stripH, 14);
      ctx.clip();

      // Atmospheric altitude gradient (sea level bright sky -> 10km deep navy)
      const skyGrad = ctx.createLinearGradient(0, stripY, 0, stripY + stripH);
      skyGrad.addColorStop(0, '#0f172a');
      skyGrad.addColorStop(0.32, '#1e3a8a');
      skyGrad.addColorStop(0.68, '#38bdf8');
      skyGrad.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(stripX, stripY, stripW, stripH);

      const altToY = (m: number) => stripY + stripH - 22 - (m / 10000) * (stripH - 48);

      // Mountain silhouette (Darjeeling foothills + Mount Everest peak at 8848 m)
      const everestY = altToY(8848);
      const darjY = altToY(2042);
      const seaY = altToY(0);

      // Back ridge (Everest)
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(stripX, seaY + 24);
      ctx.lineTo(stripX + stripW * 0.16, darjY + 10);
      ctx.lineTo(stripX + stripW * 0.44, altToY(5600));
      ctx.lineTo(stripX + stripW * 0.64, everestY);
      ctx.lineTo(stripX + stripW * 0.92, altToY(4100));
      ctx.lineTo(stripX + stripW, seaY + 24);
      ctx.closePath();
      ctx.fill();

      // Snow cap on Everest
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.moveTo(stripX + stripW * 0.64, everestY);
      ctx.lineTo(stripX + stripW * 0.56, everestY + 34);
      ctx.lineTo(stripX + stripW * 0.63, everestY + 25);
      ctx.lineTo(stripX + stripW * 0.72, everestY + 38);
      ctx.closePath();
      ctx.fill();

      // Foreground green hill (Darjeeling)
      ctx.fillStyle = '#047857';
      ctx.beginPath();
      ctx.moveTo(stripX, seaY + 24);
      ctx.lineTo(stripX + stripW * 0.28, darjY);
      ctx.lineTo(stripX + stripW * 0.58, seaY + 24);
      ctx.closePath();
      ctx.fill();

      // Sea level water strip
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(stripX, seaY, stripW, stripY + stripH - seaY);

      // Animated air density molecules
      altDotsRef.current.forEach((dot) => {
        dot.x += dot.vx * dt;
        dot.y += dot.vy * dt;
        if (dot.x < 0.04 || dot.x > 0.96) dot.vx *= -1;
        const minY = Math.max(0.03, 1 - dot.tier - 0.08);
        const maxY = Math.min(0.96, 1 - dot.tier + 0.08);
        if (dot.y < minY || dot.y > maxY) dot.vy *= -1;

        const px = stripX + dot.x * stripW;
        const py = stripY + 14 + dot.y * (stripH - 36);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.22 + (1 - dot.tier) * 0.52})`;
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });

      // Milestone ticks
      const marks = [
        { m: 8848, label: '8.8 km' },
        { m: 5000, label: '5 km' },
        { m: 2042, label: '2 km' },
        { m: 0, label: '0 m' },
      ];
      marks.forEach((mk) => {
        const my = altToY(mk.m);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(stripX, my);
        ctx.lineTo(stripX + 10, my);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(mk.label, stripX + 13, my + 3);
      });

      // Current Altitude Indicator Bar
      const markerY = altToY(curAlt);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(stripX, markerY);
      ctx.lineTo(stripX + stripW, markerY);
      ctx.stroke();

      // Marker Pill
      ctx.fillStyle = '#059669';
      ctx.beginPath();
      ctx.roundRect(stripX + stripW - 64, markerY - 11, 60, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(curAlt)}m`, stripX + stripW - 34, markerY + 4);

      // Strip Header
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(stripX, stripY, stripW, 24);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 11px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels.altitudeProfile, stripX + stripW / 2, stripY + 15);
      ctx.restore();

      // Border around altitude strip
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(stripX, stripY, stripW, stripH, 14);
      ctx.stroke();

      // --- RIGHT MAIN BAROMETER APPARATUS AREA ---
      const stageX = stripX + stripW + 20;
      const stageW = width - stageX - 18;
      const stageCenterX = stageX + stageW * 0.5;

      // Subtle lab grid in barometer stage
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = stageX; gx < width - 16; gx += 26) {
        ctx.beginPath();
        ctx.moveTo(gx, 16);
        ctx.lineTo(gx, height - 16);
        ctx.stroke();
      }
      for (let gy = 16; gy < height - 16; gy += 26) {
        ctx.beginPath();
        ctx.moveTo(stageX, gy);
        ctx.lineTo(width - 16, gy);
        ctx.stroke();
      }

      const troughW = Math.min(240, stageW * 0.62);
      const troughH = 54;
      const troughBottomY = height - 42;
      const troughTopY = troughBottomY - troughH;
      const fluidSurfaceY = troughTopY + 14;

      const isMercury = s.fluid === 'mercury';
      const maxScaleUnits = isMercury ? 100 : 12; // 100 cm for Hg, 12 m for Water
      const columnUnits = isMercury ? data.columnHeightCm : data.columnHeightM;

      const topMarginY = 38;
      const usableH = Math.max(210, fluidSurfaceY - topMarginY - 12);
      const pxPerUnit = usableH / maxScaleUnits;

      const pivotX = isMercury ? stageCenterX - 36 : stageCenterX + 18;
      const pivotY = fluidSurfaceY;

      // If WATER mode: draw 3-story building & human scale reference on the left of the barometer!
      if (!isMercury) {
        const bldgH = 10.5 * pxPerUnit;
        const bldgW = Math.min(82, stageW * 0.24);
        const bldgX = stageX + 14;
        const bldgBottomY = fluidSurfaceY;

        ctx.save();
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.fillRect(bldgX, bldgBottomY - bldgH, bldgW, bldgH);
        ctx.strokeRect(bldgX, bldgBottomY - bldgH, bldgW, bldgH);

        // 3 floor dividers + windows
        for (let floor = 0; floor < 3; floor++) {
          const fy = bldgBottomY - ((floor + 1) * bldgH) / 3;
          ctx.beginPath();
          ctx.moveTo(bldgX, fy);
          ctx.lineTo(bldgX + bldgW, fy);
          ctx.strokeStyle = '#94a3b8';
          ctx.stroke();

          ctx.fillStyle = '#bae6fd';
          const winW = (bldgW - 20) / 2;
          const winH = Math.min(18, bldgH / 3 - 12);
          ctx.fillRect(bldgX + 7, fy + 7, winW, winH);
          ctx.fillRect(bldgX + 13 + winW, fy + 7, winW, winH);
        }

        // Building height label
        ctx.fillStyle = '#334155';
        ctx.font = '600 10.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(labels.buildingScale, bldgX + bldgW / 2, bldgBottomY - bldgH - 8);

        // Tiny human figure (1.7 m) next to building
        const humH = 1.7 * pxPerUnit;
        const humX = bldgX + bldgW + 16;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(humX, bldgBottomY - humH + 4, Math.max(2.5, humH * 0.14), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(humX, bldgBottomY - humH + 7);
        ctx.lineTo(humX, bldgBottomY - humH * 0.32);
        ctx.moveTo(humX, bldgBottomY - humH * 0.32);
        ctx.lineTo(humX - 4, bldgBottomY);
        ctx.moveTo(humX, bldgBottomY - humH * 0.32);
        ctx.lineTo(humX + 4, bldgBottomY);
        ctx.stroke();

        // Tiny 0.76 m Mercury comparison tube right next to human!
        const tinyHgH = 0.76 * pxPerUnit;
        ctx.fillStyle = '#64748b';
        ctx.fillRect(humX + 12, bldgBottomY - tinyHgH, 4, tinyHgH);
        ctx.fillStyle = '#475569';
        ctx.font = '600 9.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('Hg 0.76m', humX + 8, bldgBottomY - tinyHgH - 5);
        ctx.restore();
      }

      // --- FIXED VERTICAL GRADUATED RULER (Right Side) ---
      const rulerX = Math.min(width - 42, pivotX + (isMercury ? 132 : 95));
      ctx.save();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rulerX, fluidSurfaceY);
      ctx.lineTo(rulerX, fluidSurfaceY - usableH);
      ctx.stroke();

      const majorStep = isMercury ? 10 : 2;
      for (let u = 0; u <= maxScaleUnits; u += majorStep) {
        const ty = fluidSurfaceY - u * pxPerUnit;
        ctx.beginPath();
        ctx.moveTo(rulerX - 6, ty);
        ctx.lineTo(rulerX + 5, ty);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = '#334155';
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${u}${isMercury ? '' : 'm'}`, rulerX + 8, ty + 3.5);
      }
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 10.5px "IBM Plex Mono", monospace';
      ctx.fillText(isMercury ? 'cm' : 'm', rulerX + 8, fluidSurfaceY - usableH - 10);
      ctx.restore();

      // --- TILTED TORRICELLI GLASS TUBE ---
      const tubeLenPx = usableH; // Represents 100 cm (Hg) or 12 m (Water)
      const tubeW = isMercury ? 24 : 20;
      const tiltRad = (curTilt * Math.PI) / 180;
      const colVerticalPx = columnUnits * pxPerUnit;
      const slantedPx = Math.min(tubeLenPx, colVerticalPx / Math.max(0.25, Math.cos(tiltRad)));

      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(tiltRad);

      // Submersion tail below surface
      const submergePx = 22;

      // Glass tube interior (Torricelli Vacuum region)
      const vacGrad = ctx.createLinearGradient(-tubeW / 2, 0, tubeW / 2, 0);
      vacGrad.addColorStop(0, 'rgba(226, 232, 240, 0.55)');
      vacGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.85)');
      vacGrad.addColorStop(1, 'rgba(203, 213, 225, 0.5)');
      ctx.fillStyle = vacGrad;
      ctx.beginPath();
      ctx.roundRect(-tubeW / 2, -tubeLenPx, tubeW, tubeLenPx + submergePx, [tubeW / 2, tubeW / 2, 0, 0]);
      ctx.fill();

      // Liquid column inside tilted tube
      const liqGrad = ctx.createLinearGradient(-tubeW / 2, 0, tubeW / 2, 0);
      if (isMercury) {
        liqGrad.addColorStop(0, '#475569');
        liqGrad.addColorStop(0.35, '#e2e8f0');
        liqGrad.addColorStop(0.65, '#94a3b8');
        liqGrad.addColorStop(1, '#334155');
      } else {
        liqGrad.addColorStop(0, '#0284c7');
        liqGrad.addColorStop(0.4, '#7dd3fc');
        liqGrad.addColorStop(1, '#0369a1');
      }

      ctx.fillStyle = liqGrad;
      ctx.beginPath();
      const topLiqY = -slantedPx;
      ctx.moveTo(-tubeW / 2 + 2, submergePx);
      ctx.lineTo(-tubeW / 2 + 2, topLiqY);
      // Meniscus: convex upward for Mercury, concave downward for Water
      if (isMercury) {
        ctx.quadraticCurveTo(0, topLiqY - 6, tubeW / 2 - 2, topLiqY);
      } else {
        ctx.quadraticCurveTo(0, topLiqY + 5, tubeW / 2 - 2, topLiqY);
      }
      ctx.lineTo(tubeW / 2 - 2, submergePx);
      ctx.closePath();
      ctx.fill();

      // Fine graduation lines etched on glass tube
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.lineWidth = 1;
      for (let g = 1; g < 10; g++) {
        const gy = -(g / 10) * tubeLenPx;
        ctx.beginPath();
        ctx.moveTo(-tubeW / 2 + 2, gy);
        ctx.lineTo(-tubeW / 2 + 7, gy);
        ctx.stroke();
      }

      // Outer glass tube outline
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-tubeW / 2, submergePx);
      ctx.lineTo(-tubeW / 2, -tubeLenPx + tubeW / 2);
      ctx.arc(0, -tubeLenPx + tubeW / 2, tubeW / 2, Math.PI, 0, false);
      ctx.lineTo(tubeW / 2, submergePx);
      ctx.stroke();

      // Specular glass highlight stripe
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-tubeW * 0.25, submergePx - 6);
      ctx.lineTo(-tubeW * 0.25, -tubeLenPx + tubeW * 0.7);
      ctx.stroke();
      ctx.restore();

      // --- OPEN MERCURY/WATER RESERVOIR TROUGH ---
      const troughX = pivotX - troughW * 0.42;
      ctx.save();
      const poolGrad = ctx.createLinearGradient(troughX, fluidSurfaceY, troughX, troughBottomY);
      if (isMercury) {
        poolGrad.addColorStop(0, '#cbd5e1');
        poolGrad.addColorStop(0.35, '#94a3b8');
        poolGrad.addColorStop(1, '#475569');
      } else {
        poolGrad.addColorStop(0, '#38bdf8');
        poolGrad.addColorStop(1, '#0284c7');
      }
      ctx.fillStyle = poolGrad;
      ctx.fillRect(troughX + 3, fluidSurfaceY, troughW - 6, troughBottomY - fluidSurfaceY - 3);

      // Trough glass walls
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(troughX, troughTopY);
      ctx.lineTo(troughX, troughBottomY);
      ctx.lineTo(troughX + troughW, troughBottomY);
      ctx.lineTo(troughX + troughW, troughTopY);
      ctx.stroke();

      // Trough label
      ctx.fillStyle = '#1e293b';
      ctx.font = '600 11.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        isMercury ? labels.mercuryTrough : labels.waterTrough,
        troughX + troughW / 2,
        troughBottomY + 20
      );
      ctx.restore();

      // --- ATMOSPHERIC PRESSURE ARROWS PUSHING DOWN ON OPEN TROUGH ---
      const arrowBounce = Math.sin(now * 0.005) * 4;
      const arrowStrength = 0.4 + 0.6 * data.relativeAirDensity;
      const arrowLen = 22 + 24 * data.relativeAirDensity;
      const pArrowColor = `rgba(2, 132, 199, ${0.45 + 0.55 * arrowStrength})`;

      const leftArrowX = troughX + 24;
      const rightArrowX = troughX + troughW - 24;
      drawArrow(leftArrowX, fluidSurfaceY - arrowLen - 14 + arrowBounce, leftArrowX, fluidSurfaceY - 6 + arrowBounce, pArrowColor, 2.8, 8);
      drawArrow(rightArrowX, fluidSurfaceY - arrowLen - 14 + arrowBounce, rightArrowX, fluidSurfaceY - 6 + arrowBounce, pArrowColor, 2.8, 8);

      ctx.fillStyle = '#0369a1';
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('P_atm', leftArrowX, fluidSurfaceY - arrowLen - 20 + arrowBounce);
      ctx.fillText('P_atm', rightArrowX, fluidSurfaceY - arrowLen - 20 + arrowBounce);

      // --- HORIZONTAL LASER LEVEL LINE PROVING CONSTANT VERTICAL HEIGHT h ---
      const meniscusWorldX = pivotX + Math.sin(tiltRad) * slantedPx;
      const meniscusWorldY = pivotY - Math.cos(tiltRad) * slantedPx;

      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(Math.min(pivotX - 24, meniscusWorldX - 18), meniscusWorldY);
      ctx.lineTo(rulerX, meniscusWorldY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Laser dot on ruler
      ctx.fillStyle = '#059669';
      ctx.beginPath();
      ctx.arc(rulerX, meniscusWorldY, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Laser label
      const hDisplay = isMercury
        ? `h = ${data.columnHeightCm.toFixed(1)} cm`
        : `h = ${data.columnHeightM.toFixed(2)} m`;
      ctx.fillStyle = '#065f46';
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(hDisplay, rulerX - 10, meniscusWorldY - 8);

      // Torricelli Vacuum Callout (when vacuum exists)
      if (!data.isTubeFilled && tubeLenPx - slantedPx > 26) {
        const vacMidDist = (slantedPx + tubeLenPx) / 2;
        const vacX = pivotX + Math.sin(tiltRad) * vacMidDist;
        const vacY = pivotY - Math.cos(tiltRad) * vacMidDist;

        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(vacX + 14, vacY);
        ctx.lineTo(vacX + 38, vacY - 8);
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.font = '600 11px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(labels.torricelliVacuum, Math.min(width - 148, vacX + 42), vacY - 4);
      }

      // Tilt Angle Arc & Label when tilted > 2 deg
      if (curTilt > 2) {
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(pivotX, pivotY - 76);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.beginPath();
        ctx.arc(pivotX, pivotY, 48, -Math.PI / 2, -Math.PI / 2 + tiltRad);
        ctx.stroke();

        ctx.fillStyle = '#0369a1';
        ctx.font = '700 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`θ=${curTilt.toFixed(0)}°`, pivotX + 14, pivotY - 56);
      }
      ctx.restore();
    };

    const renderModeB = (now: number, dt: number) => {
      const s = stateRef.current;
      const labels = tRef.current.canvasLabels;

      smoothEvacRef.current += (s.evacuation - smoothEvacRef.current) * Math.min(1, dt * 10);
      const curEvac = smoothEvacRef.current;
      const crush = computeCanCrush(curEvac);

      ctx.fillStyle = '#f8fcff';
      ctx.fillRect(0, 0, width, height);

      // Blueprint grid
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < width; gx += 28) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = 0; gy < height; gy += 28) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      const floorY = height - 64;
      // Lab bench top
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(24, floorY, width - 48, 12);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(24, floorY, width - 48, 12);

      // --- VACUUM PUMP UNIT (LEFT) ---
      const pumpW = Math.min(156, width * 0.26);
      const pumpH = 92;
      const pumpX = Math.max(36, width * 0.09);
      const pumpY = floorY - pumpH;

      ctx.save();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(pumpX, pumpY, pumpW, pumpH, 12);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Pump flywheel spinning when auto-pumping or actively evacuating
      const wheelR = 24;
      const wheelX = pumpX + 40;
      const wheelY = pumpY + pumpH / 2;
      const spinAngle = s.autoPump ? now * 0.012 : curEvac * 0.25;

      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(wheelX, wheelY, wheelR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      for (let sp = 0; sp < 4; sp++) {
        const a = spinAngle + (sp * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(wheelX, wheelY);
        ctx.lineTo(wheelX + Math.cos(a) * (wheelR - 3), wheelY + Math.sin(a) * (wheelR - 3));
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Digital vacuum readout on pump housing
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(pumpX + 76, pumpY + 24, pumpW - 88, 34);
      ctx.strokeStyle = '#334155';
      ctx.strokeRect(pumpX + 76, pumpY + 24, pumpW - 88, 34);

      ctx.fillStyle = '#34d399';
      ctx.font = '700 13px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(curEvac)}%`, pumpX + 76 + (pumpW - 88) / 2, pumpY + 46);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 10px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.fillText(labels.vacuumPump, pumpX + pumpW / 2, floorY + 28);
      ctx.restore();

      // --- METAL CAN GEOMETRY (CENTER-RIGHT) ---
      const canCX = Math.max(pumpX + pumpW + 145, width * 0.64);
      const canW = Math.min(184, width * 0.3);
      const canH = Math.min(250, height * 0.56);
      const canTopY = floorY - canH;

      // Reinforced Vacuum Hose from pump to can top valve
      ctx.save();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pumpX + pumpW, pumpY + 28);
      ctx.bezierCurveTo(
        pumpX + pumpW + 55,
        pumpY - 40,
        canCX - 65,
        canTopY - 56,
        canCX,
        canTopY - 12
      );
      ctx.stroke();

      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = s.autoPump ? now * 0.04 : curEvac * 0.5;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Can buckling tremor during active deformation
      const tremor =
        crush.stage === 'buckling' ? Math.sin(now * 0.06) * 1.8 * crush.crushFactor : 0;
      const cf = crush.crushFactor; // 0..1

      // Compute crumpled side walls (pinch sharply inward near middle!)
      const halfW = canW / 2;
      const pinchLeft = cf * halfW * 0.58;
      const pinchRight = cf * halfW * 0.62;
      const topNarrow = cf * halfW * 0.09;

      const lxTop = canCX - halfW + topNarrow + tremor;
      const rxTop = canCX + halfW - topNarrow + tremor;
      const lxBot = canCX - halfW + tremor;
      const rxBot = canCX + halfW + tremor;

      const lMid1Y = canTopY + canH * 0.28;
      const lMid2Y = canTopY + canH * 0.54;
      const lMid3Y = canTopY + canH * 0.78;

      const rMid1Y = canTopY + canH * 0.32;
      const rMid2Y = canTopY + canH * 0.58;
      const rMid3Y = canTopY + canH * 0.8;

      // Draw Can Body
      ctx.save();
      const canPath = new Path2D();
      canPath.moveTo(lxTop, canTopY);
      canPath.lineTo(rxTop, canTopY);
      canPath.lineTo(rxTop - pinchRight * 0.52, rMid1Y);
      canPath.lineTo(rxTop - pinchRight, rMid2Y);
      canPath.lineTo(rxTop - pinchRight * 0.42, rMid3Y);
      canPath.lineTo(rxBot, floorY);
      canPath.lineTo(lxBot, floorY);
      canPath.lineTo(lxTop + pinchLeft * 0.35, lMid3Y);
      canPath.lineTo(lxTop + pinchLeft, lMid2Y);
      canPath.lineTo(lxTop + pinchLeft * 0.6, lMid1Y);
      canPath.closePath();

      const metalGrad = ctx.createLinearGradient(canCX - halfW, 0, canCX + halfW, 0);
      metalGrad.addColorStop(0, '#94a3b8');
      metalGrad.addColorStop(0.28, '#f1f5f9');
      metalGrad.addColorStop(0.52, '#cbd5e1');
      metalGrad.addColorStop(0.8, '#e2e8f0');
      metalGrad.addColorStop(1, '#64748b');

      ctx.fillStyle = metalGrad;
      ctx.fill(canPath);

      // Cutaway translucent window showing internal molecules
      ctx.save();
      ctx.clip(canPath);

      // Crumple shading creases when buckled
      if (cf > 0.08) {
        ctx.strokeStyle = `rgba(30, 41, 59, ${cf * 0.48})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lxTop + pinchLeft, lMid2Y);
        ctx.lineTo(canCX - halfW * 0.1, canTopY + canH * 0.36);
        ctx.lineTo(rxTop - pinchRight, rMid2Y);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(lxTop + pinchLeft, lMid2Y);
        ctx.lineTo(canCX + halfW * 0.08, canTopY + canH * 0.72);
        ctx.lineTo(rxTop - pinchRight, rMid2Y);
        ctx.stroke();

        // Dark shadowed fold triangle
        ctx.fillStyle = `rgba(15, 23, 42, ${cf * 0.16})`;
        ctx.beginPath();
        ctx.moveTo(lxTop + pinchLeft, lMid2Y);
        ctx.lineTo(canCX - halfW * 0.1, canTopY + canH * 0.36);
        ctx.lineTo(canCX + halfW * 0.08, canTopY + canH * 0.72);
        ctx.closePath();
        ctx.fill();
      }

      // Internal bouncing air molecules (count scales strictly with remaining internal air!)
      const activeCount = Math.round(canMoleculesRef.current.length * (1 - curEvac / 100));
      const innerHalfW = Math.max(18, halfW - Math.max(pinchLeft, pinchRight) - 10);

      for (let i = 0; i < activeCount; i++) {
        const m = canMoleculesRef.current[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x < 0.08 || m.x > 0.92) m.vx *= -1;
        if (m.y < 0.08 || m.y > 0.92) m.vy *= -1;

        const mx = canCX - innerHalfW + m.x * (innerHalfW * 2);
        const my = canTopY + 14 + m.y * (canH - 28);
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(mx, my, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outward internal pressure arrows inside can (shrink as evacuation increases)
      const intStrength = 1 - curEvac / 100;
      if (intStrength > 0.08) {
        const iLen = 10 + intStrength * 26;
        const iColor = `rgba(5, 150, 105, ${0.25 + intStrength * 0.75})`;
        const midY1 = canTopY + canH * 0.36;
        const midY2 = canTopY + canH * 0.66;
        drawArrow(canCX - 8, midY1, canCX - 8 - iLen, midY1, iColor, 2.2, 6);
        drawArrow(canCX + 8, midY1, canCX + 8 + iLen, midY1, iColor, 2.2, 6);
        drawArrow(canCX - 8, midY2, canCX - 8 - iLen, midY2, iColor, 2.2, 6);
        drawArrow(canCX + 8, midY2, canCX + 8 + iLen, midY2, iColor, 2.2, 6);
      }

      ctx.restore();

      // Can border stroke & top valve nozzle
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.6;
      ctx.stroke(canPath);

      // Top rim & nozzle
      ctx.fillStyle = '#475569';
      ctx.fillRect(canCX - 14, canTopY - 14, 28, 14);
      ctx.strokeRect(canCX - 14, canTopY - 14, 28, 14);

      // --- STRONG EXTERNAL ATMOSPHERIC PRESSURE ARROWS CRUSHING INWARD ---
      const extPulse = Math.sin(now * 0.006) * 4;
      const extColor = '#e11d48';
      const arrowYs = [0.24, 0.48, 0.72];

      arrowYs.forEach((fy) => {
        const ay = canTopY + canH * fy;
        const leftWallX = lxTop + (fy === 0.48 ? pinchLeft : pinchLeft * 0.5) - 10;
        const rightWallX = rxTop - (fy === 0.48 ? pinchRight : pinchRight * 0.5) + 10;
        drawArrow(leftWallX - 44 + extPulse, ay, leftWallX + extPulse, ay, extColor, 3, 8.5);
        drawArrow(rightWallX + 44 - extPulse, ay, rightWallX - extPulse, ay, extColor, 3, 8.5);
      });

      // External pressure label
      ctx.fillStyle = '#be123c';
      ctx.font = '700 11.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('P_atm = 101.3 kPa', canCX + halfW + 52, canTopY + canH * 0.14);

      // Internal pressure readout on can
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.fillText(`P_in = ${(crush.internalPa / 1000).toFixed(1)} kPa`, canCX, floorY + 28);
      ctx.restore();
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      if (stateRef.current.mode === 'barometer') {
        renderModeA(now, dt);
      } else {
        renderModeB(now, dt);
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, []);

  // Direct drag on altitude profile strip in Mode A
  const updateAltitudeFromPointer = (clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const py = clientY - rect.top;
    const strip = altStripRef.current;
    const bottomY = strip.y + strip.h - 22;
    const topY = strip.y + 26;
    const ratio = (bottomY - py) / Math.max(1, bottomY - topY);
    const nextAlt = Math.max(0, Math.min(10000, Math.round((ratio * 10000) / 50) * 50));
    setAltitude(nextAlt);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'barometer') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const s = altStripRef.current;
    if (px >= s.x && px <= s.x + s.w && py >= s.y && py <= s.y + s.h) {
      e.currentTarget.setPointerCapture(e.pointerId);
      draggingAltRef.current = true;
      updateAltitudeFromPointer(e.clientY);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingAltRef.current) {
      updateAltitudeFromPointer(e.clientY);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingAltRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      draggingAltRef.current = false;
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full min-h-0">
      {/* LEFT CONTROL DOCK */}
      <aside className="w-full lg:w-[340px] shrink-0 bg-white/95 backdrop-blur-sm border border-sky-200 rounded-2xl shadow-sm p-5 flex flex-col gap-5 overflow-y-auto studio-scroll">
        {/* Apparatus Mode Switcher */}
        <div className="grid grid-cols-1 gap-1.5 p-1 bg-sky-50 border border-sky-200 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setMode('barometer');
              setAutoPump(false);
            }}
            className={`px-3 py-2 rounded-lg text-xs font-bold text-left transition-colors cursor-pointer ${
              mode === 'barometer'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-700 hover:bg-sky-100'
            }`}
          >
            {t.modeA}
          </button>
          <button
            type="button"
            onClick={() => setMode('can')}
            className={`px-3 py-2 rounded-lg text-xs font-bold text-left transition-colors cursor-pointer ${
              mode === 'can'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-700 hover:bg-sky-100'
            }`}
          >
            {t.modeB}
          </button>
        </div>

        {mode === 'barometer' ? (
          <>
            <div>
              <h2 className="text-base font-bold text-slate-950 font-display">{t.controlsTitle}</h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{t.subheading}</p>
            </div>

            <div className="space-y-5 pt-2 border-t border-sky-100">
              <EmeraldSlider
                id="altitude-slider"
                label={t.altitudeLabel}
                value={altitude}
                min={0}
                max={10000}
                step={50}
                unit="m"
                displayValue={altitude.toLocaleString()}
                minLabel="0 m"
                maxLabel="10,000 m"
                onChange={setAltitude}
              />

              <div>
                <div className="text-xs font-semibold text-slate-500 mb-2">{t.presetsTitle}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAltitude(0)}
                    className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer truncate ${
                      altitude === 0
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                        : 'bg-sky-50 border-sky-200 text-slate-800 hover:bg-sky-100'
                    }`}
                  >
                    {t.presetSeaLevel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAltitude(2042)}
                    className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer truncate ${
                      altitude === 2042
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                        : 'bg-sky-50 border-sky-200 text-slate-800 hover:bg-sky-100'
                    }`}
                  >
                    {t.presetDarjeeling}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAltitude(8848)}
                    className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer truncate ${
                      altitude === 8848
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                        : 'bg-sky-50 border-sky-200 text-slate-800 hover:bg-sky-100'
                    }`}
                  >
                    {t.presetEverest}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAltitude(10000)}
                    className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer truncate ${
                      altitude === 10000
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                        : 'bg-sky-50 border-sky-200 text-slate-800 hover:bg-sky-100'
                    }`}
                  >
                    {t.presetJet}
                  </button>
                </div>
              </div>

              <EmeraldSlider
                id="tilt-slider"
                label={t.tiltAngleLabel}
                value={tiltAngle}
                min={0}
                max={55}
                step={1}
                unit="°"
                minLabel="0°"
                maxLabel="55°"
                onChange={setTiltAngle}
              />

              {/* Barometer Fluid Selector */}
              <div className="space-y-2 pt-1 border-t border-sky-100">
                <div className="text-sm font-semibold text-slate-900">{t.fluidLabel}</div>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setFluid('mercury')}
                    className={`px-3 py-2.5 rounded-xl text-xs font-bold border text-left transition-colors cursor-pointer ${
                      fluid === 'mercury'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-800 border-sky-200 hover:bg-sky-50'
                    }`}
                  >
                    {t.mercury}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFluid('water')}
                    className={`px-3 py-2.5 rounded-xl text-xs font-bold border text-left transition-colors cursor-pointer ${
                      fluid === 'water'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-sky-50 text-slate-800 border-sky-200 hover:bg-sky-100'
                    }`}
                  >
                    {t.water}
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <div>
              <h2 className="text-base font-bold text-slate-950 font-display">
                {t.canControlsTitle}
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{t.canExplanation}</p>
            </div>

            <div className="space-y-4 pt-2 border-t border-sky-100">
              <EmeraldSlider
                id="evac-slider"
                label={t.vacuumLevelLabel}
                value={evacuation}
                min={0}
                max={98}
                step={1}
                unit="%"
                displayValue={Math.round(evacuation).toString()}
                minLabel="0%"
                maxLabel="98%"
                onChange={(v) => {
                  setAutoPump(false);
                  setEvacuation(v);
                }}
              />

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    if (evacuation >= 98) setEvacuation(0);
                    setAutoPump((p) => !p);
                  }}
                  className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    autoPump
                      ? 'bg-slate-900 text-white hover:bg-slate-800'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  {autoPump ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{autoPump ? t.stopEvacuate : t.autoEvacuate}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAutoPump(false);
                    setEvacuation((prev) => Math.min(98, prev + 14));
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs font-bold bg-sky-50 text-sky-900 border border-sky-200 hover:bg-sky-100 transition-colors cursor-pointer"
                >
                  <Wind className="w-3.5 h-3.5" />
                  <span>{t.pumpOnce}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAutoPump(false);
                    setEvacuation(0);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.refillCan}</span>
                </button>
              </div>
            </div>
          </>
        )}
      </aside>

      {/* CENTER CANVAS STAGE */}
      <section className="flex-1 min-w-0 bg-white/95 backdrop-blur-sm border border-sky-200 rounded-2xl shadow-sm flex flex-col overflow-hidden min-h-[480px]">
        <div className="px-5 py-3 border-b border-sky-100 flex flex-wrap items-center justify-between gap-2 bg-white">
          <div className="flex items-center gap-2 min-w-0">
            <Mountain className="w-4 h-4 text-sky-600 shrink-0" />
            <h1 className="text-sm sm:text-base font-bold text-slate-950 truncate font-display">
              {mode === 'barometer' ? t.modeA : t.modeB}
            </h1>
          </div>
          <div className="font-mono-num text-xs font-semibold text-slate-600">
            {mode === 'barometer'
              ? `z = ${altitude.toLocaleString()} m · θ = ${tiltAngle}°`
              : `ΔP = ${canData.netCrushKPa.toFixed(1)} kPa`}
          </div>
        </div>

        <div ref={containerRef} className="relative flex-1 w-full min-h-[440px] select-none touch-none">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="block w-full h-full cursor-crosshair"
          />
        </div>
      </section>

      {/* RIGHT TELEMETRY PANEL */}
      <aside className="w-full xl:w-[330px] shrink-0 bg-white/95 backdrop-blur-sm border border-sky-200 rounded-2xl shadow-sm p-5 flex flex-col gap-4 overflow-y-auto studio-scroll">
        <h2 className="text-base font-bold text-slate-950 font-display">{t.telemetryTitle}</h2>

        {mode === 'barometer' ? (
          <>
            {/* Live Multi-Unit Pressure Converter Card */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700">{t.converterTitle}</div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-sky-50/80 border border-sky-200">
                  <div className="text-[11px] font-semibold text-slate-500">cmHg</div>
                  <div className="font-mono-num text-xl font-bold text-slate-950 mt-0.5">
                    {baroData.cmHg.toFixed(1)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-sky-50/80 border border-sky-200">
                  <div className="text-[11px] font-semibold text-slate-500">mmHg (Torr)</div>
                  <div className="font-mono-num text-xl font-bold text-slate-950 mt-0.5">
                    {baroData.mmHg.toFixed(0)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <div className="text-[11px] font-semibold text-slate-500">kPa (Pa × 10³)</div>
                  <div className="font-mono-num text-xl font-bold text-emerald-700 mt-0.5">
                    {baroData.pressureKPa.toFixed(2)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-semibold text-slate-500">atm</div>
                  <div className="font-mono-num text-xl font-bold text-slate-950 mt-0.5">
                    {baroData.pressureAtm.toFixed(3)}
                  </div>
                </div>
              </div>
            </div>

            {/* Vertical Height vs Slanted Length Comparison */}
            <div className="pt-3 border-t border-sky-100 space-y-2.5">
              <div className="text-xs font-bold text-slate-900">{t.hydrostaticTitle}</div>
              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">{t.verticalHeight}</span>
                  <span className="font-mono-num text-base font-bold text-emerald-700">
                    {fluid === 'mercury'
                      ? `${baroData.columnHeightCm.toFixed(1)} cm`
                      : `${baroData.columnHeightM.toFixed(2)} m`}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">{t.slantedLength}</span>
                  <span className="font-mono-num text-base font-bold text-sky-700">
                    {fluid === 'mercury'
                      ? `${baroData.slantedLengthCm.toFixed(1)} cm`
                      : `${baroData.slantedLengthM.toFixed(2)} m`}
                  </span>
                </div>
              </div>

              <div className="font-mono-num text-[11.5px] bg-slate-50 border border-sky-100 rounded-xl p-3 text-slate-800 space-y-1">
                <div>P = h · ρ · g</div>
                <div>
                  = {baroData.columnHeightM.toFixed(3)} m ×{' '}
                  {fluid === 'mercury' ? '13,595' : '1,000'} × 9.81
                </div>
                <div className="font-bold text-sky-700">
                  = {Math.round(baroData.pressurePa).toLocaleString()} Pa
                </div>
              </div>

              {baroData.isTubeFilled ? (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex gap-2 items-start leading-relaxed">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{t.tubeFullNote}</span>
                </div>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">{t.invarianceNote}</p>
              )}

              {fluid === 'water' && (
                <div className="p-3 rounded-xl bg-sky-50 border border-sky-300 text-xs text-sky-950 leading-relaxed">
                  {t.waterWarning}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            {/* Mode B Can Crushing Telemetry */}
            <div className="space-y-2.5">
              <div className="text-xs font-bold text-slate-700">{t.canTelemetryTitle}</div>

              <div
                className={`p-3 rounded-xl border text-xs font-bold ${
                  canData.stage === 'crushed'
                    ? 'bg-rose-50 border-rose-300 text-rose-700'
                    : canData.stage === 'buckling'
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                }`}
              >
                {canData.stage === 'crushed'
                  ? t.canCrushed
                  : canData.stage === 'buckling'
                    ? t.canBuckling
                    : t.canIntact}
              </div>

              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">{t.externalPressure}</span>
                  <span className="font-mono-num text-sm font-bold text-slate-950">101.3 kPa</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">{t.internalPressure}</span>
                  <span className="font-mono-num text-sm font-bold text-emerald-700">
                    {(canData.internalPa / 1000).toFixed(1)} kPa
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 flex items-center justify-between">
                  <span className="text-xs font-semibold text-rose-900">{t.netCrushPressure}</span>
                  <span className="font-mono-num text-base font-bold text-rose-700">
                    {canData.netCrushKPa.toFixed(1)} kPa
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900 text-white flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200">{t.netCrushForce}</span>
                  <span className="font-mono-num text-base font-bold text-emerald-400">
                    {Math.round(canData.netForceN).toLocaleString()} N
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed pt-1">{t.canExplanation}</p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
};
