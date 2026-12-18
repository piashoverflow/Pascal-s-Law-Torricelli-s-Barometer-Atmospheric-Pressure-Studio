import React, { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, Scale, CheckCircle2, Gauge } from 'lucide-react';
import { EmeraldSlider } from '../EmeraldSlider';
import {
  computeHydrostaticTargetL1Cm,
  computePascalPress,
  GRAVITY,
} from '../../physics/fluidMath';
import { TranslationDict } from '../../i18n/translations';

interface Module1PascalProps {
  t: TranslationDict['module1'];
  resetSignal: number;
}

interface FlowParticle {
  t: number; // 0..1 along U-tube centerline
  offset: number; // -0.7..0.7 lateral offset
  radius: number;
}

export const Module1Pascal: React.FC<Module1PascalProps> = ({ t, resetSignal }) => {
  // Default starts right at level equilibrium: m=800kg -> W=7845N, d1=4, d2=24 (36x) -> F1_eq = 218 N
  const [f1, setF1] = useState(218); // 10 - 500 N (independent left force)
  const [loadMassKg, setLoadMassKg] = useState(800); // 50 - 3000 kg (independent right weight)
  const [maxStrokeL1, setMaxStrokeL1] = useState(36); // 5 - 40 cm (stroke range from equilibrium)
  const [liveL1Cm, setLiveL1Cm] = useState(0); // Signed live displacement from shared level (0 at equilibrium)
  const [d1, setD1] = useState(4); // 2 - 10 cm
  const [d2, setD2] = useState(24); // 10 - 60 cm
  const [isDragging, setIsDragging] = useState(false);
  const [isHoveringPiston, setIsHoveringPiston] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const stateRef = useRef({ f1, loadMassKg, maxStrokeL1, d1, d2, isDragging, isHoveringPiston });
  stateRef.current = { f1, loadMassKg, maxStrokeL1, d1, d2, isDragging, isHoveringPiston };

  const tRef = useRef(t);
  tRef.current = t;

  const hitBoxRef = useRef({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    eqY: 0,
    maxDownPx: 0,
    maxUpPx: 0,
  });

  // Critically-damped smooth displacement state around shared equilibrium level (0 cm)
  const posL1Ref = useRef(0);
  const velL1Ref = useRef(0);
  const lastUiSyncRef = useRef(0);
  const lastUiTimeRef = useRef(0);

  // Smooth visual right shift pixels (0 at shared eqFluidY)
  const smoothRightShiftPxRef = useRef(0);

  const particlesRef = useRef<FlowParticle[]>(
    Array.from({ length: 34 }, (_, i) => ({
      t: (i / 34 + Math.random() * 0.02) % 1,
      offset: (Math.random() - 0.5) * 1.15,
      radius: 2 + Math.random() * 2.2,
    }))
  );

  useEffect(() => {
    if (resetSignal > 0) {
      setF1(218);
      setLoadMassKg(800);
      setMaxStrokeL1(36);
      setD1(4);
      setD2(24);
      posL1Ref.current = 0;
      velL1Ref.current = 0;
      smoothRightShiftPxRef.current = 0;
      setLiveL1Cm(0);
    }
  }, [resetSignal]);

  const metrics = computePascalPress(f1, d1, d2, loadMassKg, liveL1Cm);

  const handleAutoBalance = () => {
    const needed = Math.max(10, Math.min(500, Math.round(metrics.minRequiredF1N * 2) / 2));
    setF1(needed);
  };

  const formatL2 = (val: number) => {
    const abs = Math.abs(val);
    if (abs > 0.0005 && abs < 0.1) return val.toFixed(3);
    return val.toFixed(2);
  };

  // Main 60 FPS Canvas Rendering Loop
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
      height = Math.max(420, container.clientHeight);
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
      lineWidth = 2.5,
      headLen = 8
    ) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const angle = Math.atan2(dy, dx);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawLoadObject = (
      cx: number,
      platformTopY: number,
      platformW: number,
      massKg: number,
      weightN: number
    ) => {
      ctx.save();
      // Shadow on platform
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.beginPath();
      ctx.ellipse(cx, platformTopY - 2, Math.min(90, platformW * 0.42), 5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (massKg <= 350) {
        // Precision Lab Steel Weight Crate (50 - 350 kg)
        const boxW = Math.min(130, Math.max(88, platformW * 0.56));
        const boxH = 44 + ((massKg - 50) / 300) * 18;
        const bx = cx - boxW / 2;
        const by = platformTopY - boxH;

        const crateGrad = ctx.createLinearGradient(bx, by, bx, platformTopY);
        crateGrad.addColorStop(0, '#475569');
        crateGrad.addColorStop(0.5, '#334155');
        crateGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = crateGrad;
        ctx.beginPath();
        ctx.roundRect(bx, by, boxW, boxH, 6);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Top lifting ring handle
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(cx, by, 10, Math.PI, 0);
        ctx.stroke();

        // Crisp fixed mass label on weight block
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${massKg} kg`, cx, by + boxH * 0.48);
        ctx.fillStyle = '#bae6fd';
        ctx.font = '600 9.5px "IBM Plex Mono", monospace';
        ctx.fillText(`W = ${(weightN / 1000).toFixed(2)} kN`, cx, by + boxH * 0.78);
      } else if (massKg <= 1650) {
        // Sedan Car (360 - 1650 kg)
        const carW = Math.min(200, Math.max(132, platformW * 0.9));
        const carH = carW * 0.36;
        const wheelR = carH * 0.25;
        const bodyBottom = platformTopY - wheelR * 0.85;

        const bodyGrad = ctx.createLinearGradient(cx, bodyBottom - carH, cx, bodyBottom);
        bodyGrad.addColorStop(0, '#0284c7');
        bodyGrad.addColorStop(0.55, '#0369a1');
        bodyGrad.addColorStop(1, '#0c4a6e');

        ctx.fillStyle = bodyGrad;
        ctx.strokeStyle = '#082f49';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - carW * 0.48, bodyBottom);
        ctx.lineTo(cx - carW * 0.48, bodyBottom - carH * 0.36);
        ctx.quadraticCurveTo(cx - carW * 0.46, bodyBottom - carH * 0.56, cx - carW * 0.26, bodyBottom - carH * 0.6);
        ctx.lineTo(cx - carW * 0.14, bodyBottom - carH * 0.95);
        ctx.quadraticCurveTo(cx, bodyBottom - carH * 1.02, cx + carW * 0.18, bodyBottom - carH * 0.95);
        ctx.lineTo(cx + carW * 0.32, bodyBottom - carH * 0.58);
        ctx.quadraticCurveTo(cx + carW * 0.49, bodyBottom - carH * 0.52, cx + carW * 0.49, bodyBottom - carH * 0.22);
        ctx.lineTo(cx + carW * 0.49, bodyBottom);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Windows
        const winGrad = ctx.createLinearGradient(cx, bodyBottom - carH * 0.92, cx, bodyBottom - carH * 0.58);
        winGrad.addColorStop(0, '#e0f2fe');
        winGrad.addColorStop(1, '#7dd3fc');
        ctx.fillStyle = winGrad;
        ctx.beginPath();
        ctx.moveTo(cx - carW * 0.21, bodyBottom - carH * 0.58);
        ctx.lineTo(cx - carW * 0.11, bodyBottom - carH * 0.88);
        ctx.lineTo(cx + carW * 0.15, bodyBottom - carH * 0.88);
        ctx.lineTo(cx + carW * 0.26, bodyBottom - carH * 0.58);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#0c4a6e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + carW * 0.01, bodyBottom - carH * 0.88);
        ctx.lineTo(cx + carW * 0.01, bodyBottom - carH * 0.58);
        ctx.stroke();

        // Lights
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(cx + carW * 0.43, bodyBottom - carH * 0.38, carW * 0.055, carH * 0.13);
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(cx - carW * 0.48, bodyBottom - carH * 0.38, carW * 0.045, carH * 0.13);

        // Wheels
        [-carW * 0.29, carW * 0.29].forEach((wx) => {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(cx + wx, platformTopY - wheelR, wheelR, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.arc(cx + wx, platformTopY - wheelR, wheelR * 0.55, 0, Math.PI * 2);
          ctx.fill();
        });

        // Fixed chosen mass readout on car body
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${massKg.toLocaleString()} kg`, cx, bodyBottom - carH * 0.31);
      } else {
        // Heavy Cargo Truck (1660 - 3000 kg)
        const truckW = Math.min(215, Math.max(145, platformW * 0.94));
        const truckH = truckW * 0.42;
        const wheelR = truckH * 0.22;
        const bodyBottom = platformTopY - wheelR * 0.85;

        // Cargo container box (left 66%)
        const cargoW = truckW * 0.64;
        const cargoH = truckH * 0.82;
        const cargoX = cx - truckW * 0.48;
        const cargoY = bodyBottom - cargoH;

        const cargoGrad = ctx.createLinearGradient(cargoX, cargoY, cargoX, bodyBottom);
        cargoGrad.addColorStop(0, '#0f766e');
        cargoGrad.addColorStop(1, '#115e59');
        ctx.fillStyle = cargoGrad;
        ctx.beginPath();
        ctx.roundRect(cargoX, cargoY, cargoW, cargoH, [6, 4, 0, 0]);
        ctx.fill();
        ctx.strokeStyle = '#042f2e';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Truck Cab (right 32%)
        const cabX = cargoX + cargoW + 3;
        const cabW = truckW * 0.31;
        const cabH = truckH * 0.66;
        ctx.fillStyle = '#0369a1';
        ctx.beginPath();
        ctx.roundRect(cabX, bodyBottom - cabH, cabW, cabH, [4, 12, 2, 0]);
        ctx.fill();
        ctx.strokeStyle = '#082f49';
        ctx.stroke();

        // Cab window
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath();
        ctx.roundRect(cabX + cabW * 0.25, bodyBottom - cabH + 6, cabW * 0.64, cabH * 0.42, [2, 8, 2, 2]);
        ctx.fill();

        // Chassis bar
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(cargoX, bodyBottom - 5, truckW * 0.96, 6);

        // 3 Heavy Wheels
        [-truckW * 0.34, -truckW * 0.12, truckW * 0.31].forEach((wx) => {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(cx + wx, platformTopY - wheelR, wheelR, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.arc(cx + wx, platformTopY - wheelR, wheelR * 0.5, 0, Math.PI * 2);
          ctx.fill();
        });

        // Fixed chosen mass label on cargo trailer
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${massKg.toLocaleString()} kg`, cargoX + cargoW / 2, cargoY + cargoH * 0.46);
        ctx.fillStyle = '#ccfbf1';
        ctx.font = '600 9.5px "IBM Plex Mono", monospace';
        ctx.fillText(`W = ${(weightN / 1000).toFixed(1)} kN`, cargoX + cargoW / 2, cargoY + cargoH * 0.72);
      }

      // Downward Gravity Weight Arrow W above load
      const topObjY = massKg > 1650 ? platformTopY - 88 : platformTopY - 76;
      const wArrowLen = Math.min(44, 18 + (massKg / 3000) * 26);
      drawArrow(cx, Math.max(18, topObjY - wArrowLen - 6), cx, Math.max(36, topObjY - 6), '#d97706', 3.2, 9);

      ctx.fillStyle = '#b45309';
      ctx.font = '700 11.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `W = ${(weightN / 1000).toFixed(2)} kN (${massKg} kg)`,
        cx,
        Math.max(13, topObjY - wArrowLen - 12)
      );

      ctx.restore();
    };

    const drawPressureGauge = (gx: number, gy: number, radius: number, pressureKPa: number) => {
      ctx.save();
      ctx.fillStyle = '#64748b';
      ctx.fillRect(gx - 5, gy - radius - 14, 10, 16);

      ctx.beginPath();
      ctx.arc(gx, gy, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#334155';
      ctx.stroke();

      const startAng = Math.PI * 0.75;
      const endAng = Math.PI * 2.25;
      ctx.beginPath();
      ctx.arc(gx, gy, radius - 6, startAng, endAng);
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 5;
      ctx.stroke();

      const norm = Math.min(1, Math.max(0, pressureKPa / 1200));
      const needleAng = startAng + norm * (endAng - startAng);

      ctx.beginPath();
      ctx.arc(gx, gy, radius - 6, startAng, needleAng);
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 5;
      ctx.stroke();

      for (let i = 0; i <= 8; i++) {
        const a = startAng + (i / 8) * (endAng - startAng);
        ctx.beginPath();
        ctx.moveTo(gx + Math.cos(a) * (radius - 11), gy + Math.sin(a) * (radius - 11));
        ctx.lineTo(gx + Math.cos(a) * (radius - 4), gy + Math.sin(a) * (radius - 4));
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + Math.cos(needleAng) * (radius - 9), gy + Math.sin(needleAng) * (radius - 9));
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(gx, gy, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();

      ctx.fillStyle = '#020617';
      ctx.font = '700 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${pressureKPa.toFixed(0)}`, gx, gy + radius * 0.56);
      ctx.font = '600 8px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#475569';
      ctx.fillText('kPa', gx, gy + radius * 0.82);
      ctx.restore();
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      const labels = tRef.current.canvasLabels;

      // Compute exact continuous hydrostatic equilibrium target around shared level (0 cm)
      const areaRatio = (s.d2 / s.d1) * (s.d2 / s.d1);
      const f2N = s.f1 * areaRatio;
      const loadWeightN = s.loadMassKg * GRAVITY;
      const targetL1Cm = computeHydrostaticTargetL1Cm(f2N, loadWeightN, s.maxStrokeL1, 28);

      // Critically damped (ζ = 1.0) smooth hydraulic settling — zero sudden jumps, zero bounce!
      const omega = 6.5;
      const accel = omega * omega * (targetL1Cm - posL1Ref.current) - 2 * omega * velL1Ref.current;
      velL1Ref.current += accel * dt;
      posL1Ref.current += velL1Ref.current * dt;

      if (Math.abs(targetL1Cm - posL1Ref.current) < 0.01 && Math.abs(velL1Ref.current) < 0.02) {
        posL1Ref.current = targetL1Cm;
        velL1Ref.current = 0;
      }

      // Sync smooth live displacement to React telemetry
      if (
        (Math.abs(posL1Ref.current - lastUiSyncRef.current) > 0.04 &&
          now - lastUiTimeRef.current > 40) ||
        (Math.abs(velL1Ref.current) < 0.02 && Math.abs(posL1Ref.current - lastUiSyncRef.current) > 0.005)
      ) {
        lastUiSyncRef.current = posL1Ref.current;
        lastUiTimeRef.current = now;
        setLiveL1Cm(posL1Ref.current);
      }

      const res = computePascalPress(s.f1, s.d1, s.d2, s.loadMassKg, posL1Ref.current);
      const currentL1 = res.l1Cm;
      const currentL2 = res.l2Cm;

      // Clear & background grid
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#f8fcff';
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = 'rgba(14, 165, 233, 0.09)';
      ctx.lineWidth = 1;
      const gridSize = 28;
      for (let gx = 0; gx < width; gx += gridSize) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = 0; gy < height; gy += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // U-tube geometry: leave comfortable margins on BOTH outer left (for l1) & outer right (for l2)
      const leftCylW = 44 + ((s.d1 - 2) / 8) * 50;
      const rightCylW = Math.min(width * 0.36, 110 + ((s.d2 - 10) / 50) * 124);
      const bridgeGap = Math.max(66, Math.min(144, width - leftCylW - rightCylW - 230));
      const totalStructW = leftCylW + bridgeGap + rightCylW;

      const startX = (width - totalStructW) / 2;
      const leftX = startX;
      const rightX = startX + leftCylW + bridgeGap;

      const baseBottomY = height - 66;
      const bridgeH = 50;
      const bridgeTopY = baseBottomY - bridgeH;

      const cylTopY = Math.max(140, height * 0.31);
      // SHARED HORIZONTAL EQUILIBRIUM LEVEL FOR BOTH PISTONS (l1 = 0, l2 = 0)
      const eqFluidY = cylTopY + (bridgeTopY - cylTopY) * 0.48;
      const leftRefFluidY = eqFluidY;
      const rightRefFluidY = eqFluidY;

      const maxDownPx = Math.max(44, bridgeTopY - eqFluidY - 18);
      const maxUpPx = Math.max(36, eqFluidY - cylTopY - 12);

      // Left piston displacement from shared eqFluidY (+ pushes DOWN, - rises UP)
      const leftShiftPx =
        currentL1 >= 0 ? (currentL1 / 40) * maxDownPx : (currentL1 / 28) * maxUpPx;
      const leftFluidY = eqFluidY + leftShiftPx;

      // Right piston displacement from the EXACT SAME shared eqFluidY (+ lifts UP, - sinks DOWN)
      // Direction is strictly opposite left piston; visual travel scales smoothly with areaRatio so it's legible
      const ratioVisualScale = Math.max(0.28, Math.min(0.95, 10 / res.areaRatio));
      const targetRightShiftPx =
        currentL1 >= 0
          ? (currentL1 / 40) * maxUpPx * (0.42 + 0.58 * ratioVisualScale)
          : (currentL1 / 28) * maxDownPx * (0.42 + 0.58 * ratioVisualScale);

      smoothRightShiftPxRef.current +=
        (targetRightShiftPx - smoothRightShiftPxRef.current) * Math.min(1, dt * 14);
      const rightFluidY = eqFluidY - smoothRightShiftPxRef.current;

      // --- 1. HYDRAULIC FLUID FILL ---
      ctx.save();
      const fluidGrad = ctx.createLinearGradient(0, cylTopY, 0, baseBottomY);
      fluidGrad.addColorStop(0, '#38bdf8');
      fluidGrad.addColorStop(0.5, '#0ea5e9');
      fluidGrad.addColorStop(1, '#0284c7');

      ctx.fillStyle = fluidGrad;
      ctx.beginPath();
      ctx.moveTo(leftX, leftFluidY);
      ctx.lineTo(leftX, baseBottomY);
      ctx.lineTo(rightX + rightCylW, baseBottomY);
      ctx.lineTo(rightX + rightCylW, rightFluidY);
      ctx.lineTo(rightX, rightFluidY);
      ctx.lineTo(rightX, bridgeTopY);
      ctx.lineTo(leftX + leftCylW, bridgeTopY);
      ctx.lineTo(leftX + leftCylW, leftFluidY);
      ctx.closePath();
      ctx.fill();

      const shimmerGrad = ctx.createLinearGradient(leftX, 0, rightX + rightCylW, 0);
      shimmerGrad.addColorStop(0, 'rgba(255,255,255,0.28)');
      shimmerGrad.addColorStop(0.25, 'rgba(255,255,255,0.06)');
      shimmerGrad.addColorStop(0.7, 'rgba(255,255,255,0.18)');
      shimmerGrad.addColorStop(1, 'rgba(255,255,255,0.04)');
      ctx.fillStyle = shimmerGrad;
      ctx.fill();
      ctx.restore();

      // --- 2. FLOWING FLUID PARTICLES (flow left->right when lifting, right->left when sinking!) ---
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(leftX + 3, leftFluidY + 2);
      ctx.lineTo(leftX + 3, baseBottomY - 3);
      ctx.lineTo(rightX + rightCylW - 3, baseBottomY - 3);
      ctx.lineTo(rightX + rightCylW - 3, rightFluidY + 2);
      ctx.lineTo(rightX + 3, rightFluidY + 2);
      ctx.lineTo(rightX + 3, bridgeTopY + 3);
      ctx.lineTo(leftX + leftCylW - 3, bridgeTopY + 3);
      ctx.lineTo(leftX + leftCylW - 3, leftFluidY + 2);
      ctx.closePath();
      ctx.clip();

      // Particles flow strictly proportional to actual fluid velocity velL1Ref!
      const driftSpeed = velL1Ref.current * 0.022;
      const leftCenterX = leftX + leftCylW / 2;
      const rightCenterX = rightX + rightCylW / 2;
      const bottomCenterY = baseBottomY - bridgeH / 2;

      particlesRef.current.forEach((p) => {
        p.t = (p.t + driftSpeed * dt + 10) % 1;
        let px = 0;
        let py = 0;
        if (p.t < 0.3) {
          const u = p.t / 0.3;
          px = leftCenterX + p.offset * (leftCylW * 0.36);
          py = leftFluidY + 8 + u * (bottomCenterY - leftFluidY - 8);
        } else if (p.t < 0.7) {
          const u = (p.t - 0.3) / 0.4;
          px = leftCenterX + u * (rightCenterX - leftCenterX);
          py = bottomCenterY + p.offset * (bridgeH * 0.34);
        } else {
          const u = (p.t - 0.7) / 0.3;
          px = rightCenterX + p.offset * (rightCylW * 0.38);
          py = bottomCenterY - u * (bottomCenterY - rightFluidY - 8);
        }

        ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
        ctx.beginPath();
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // --- 3. EQUAL-SIZED PULSING NORMAL PRESSURE ARROWS ---
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.0055);
      const arrowLen = 14 + pulse * 6;
      const pColor = `rgba(255, 255, 255, ${0.78 + pulse * 0.22})`;

      const leftMidY = (leftFluidY + bridgeTopY) / 2;
      if (bridgeTopY - leftFluidY > 34) {
        drawArrow(leftX + arrowLen + 6, leftMidY, leftX + 4, leftMidY, pColor, 2, 6);
        drawArrow(leftX + leftCylW - arrowLen - 6, leftMidY, leftX + leftCylW - 4, leftMidY, pColor, 2, 6);
      }

      const floorCount = 5;
      for (let i = 0; i < floorCount; i++) {
        const fx = leftX + 22 + (i / (floorCount - 1)) * (totalStructW - 44);
        drawArrow(fx, baseBottomY - arrowLen - 6, fx, baseBottomY - 4, pColor, 2, 6);
      }

      const bridgeMidX = leftX + leftCylW + bridgeGap / 2;
      drawArrow(bridgeMidX - 18, bridgeTopY + arrowLen + 6, bridgeMidX - 18, bridgeTopY + 4, pColor, 2, 6);
      drawArrow(bridgeMidX + 18, bridgeTopY + arrowLen + 6, bridgeMidX + 18, bridgeTopY + 4, pColor, 2, 6);

      const rightMidY = (rightFluidY + baseBottomY - 12) / 2;
      drawArrow(rightX + rightCylW - arrowLen - 6, rightMidY, rightX + rightCylW - 4, rightMidY, pColor, 2, 6);

      const underRightCount = Math.max(3, Math.min(6, Math.floor(rightCylW / 40)));
      for (let i = 0; i < underRightCount; i++) {
        const ux = rightX + 18 + (i / (underRightCount - 1)) * (rightCylW - 36);
        drawArrow(ux, rightFluidY + arrowLen + 7, ux, rightFluidY + 4, '#fef08a', 2.2, 6.5);
      }
      drawArrow(leftCenterX, leftFluidY + arrowLen + 7, leftCenterX, leftFluidY + 4, '#fef08a', 2.2, 6.5);

      // --- 4. METALLIC CHAMBER WALLS ---
      const wallT = 9;
      ctx.save();
      ctx.strokeStyle = '#334155';
      ctx.fillStyle = '#cbd5e1';
      ctx.lineWidth = 2;

      ctx.fillRect(leftX - wallT, cylTopY, wallT, baseBottomY - cylTopY + wallT);
      ctx.strokeRect(leftX - wallT, cylTopY, wallT, baseBottomY - cylTopY + wallT);

      ctx.fillRect(leftX - wallT, baseBottomY, totalStructW + wallT * 2, wallT);
      ctx.strokeRect(leftX - wallT, baseBottomY, totalStructW + wallT * 2, wallT);

      // Right outer wall (aligned to same cylTopY as left cylinder!)
      ctx.fillRect(rightX + rightCylW, cylTopY, wallT, baseBottomY - cylTopY + wallT);
      ctx.strokeRect(rightX + rightCylW, cylTopY, wallT, baseBottomY - cylTopY + wallT);

      ctx.fillRect(leftX + leftCylW, cylTopY, wallT, bridgeTopY - cylTopY);
      ctx.strokeRect(leftX + leftCylW, cylTopY, wallT, bridgeTopY - cylTopY);

      ctx.fillRect(leftX + leftCylW, bridgeTopY - wallT, bridgeGap, wallT);
      ctx.strokeRect(leftX + leftCylW, bridgeTopY - wallT, bridgeGap, wallT);

      ctx.fillRect(rightX - wallT, cylTopY, wallT, bridgeTopY - cylTopY);
      ctx.strokeRect(rightX - wallT, cylTopY, wallT, bridgeTopY - cylTopY);

      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(leftX - wallT - 5, cylTopY - 4, wallT + 5, 6);
      ctx.fillRect(leftX + leftCylW, cylTopY - 4, wallT + 5, 6);
      ctx.fillRect(rightX - wallT - 5, cylTopY - 4, wallT + 5, 6);
      ctx.fillRect(rightX + rightCylW, cylTopY - 4, wallT + 5, 6);
      ctx.restore();

      // --- 5. LEFT INPUT PISTON (SAME HEIGHT AS RIGHT PISTON AT EQUILIBRIUM) ---
      const pistonH = 20;
      const leftPistonTopY = leftFluidY - pistonH;
      const rodH = 38;
      const handleY = leftPistonTopY - rodH;

      hitBoxRef.current = {
        x: leftX - 20,
        y: handleY - 26,
        w: leftCylW + 40,
        h: rodH + pistonH + 40,
        eqY: eqFluidY,
        maxDownPx,
        maxUpPx,
      };

      const pGrad = ctx.createLinearGradient(leftX, leftPistonTopY, leftX + leftCylW, leftPistonTopY);
      pGrad.addColorStop(0, '#475569');
      pGrad.addColorStop(0.5, '#94a3b8');
      pGrad.addColorStop(1, '#334155');
      ctx.fillStyle = pGrad;
      ctx.fillRect(leftX + 1, leftPistonTopY, leftCylW - 2, pistonH);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(leftX + 1, leftPistonTopY, leftCylW - 2, pistonH);

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(leftX + 1, leftPistonTopY + 4, 4, 10);
      ctx.fillRect(leftX + leftCylW - 5, leftPistonTopY + 4, 4, 10);

      ctx.fillStyle = '#64748b';
      ctx.fillRect(leftCenterX - 5, handleY, 10, rodH);
      ctx.strokeRect(leftCenterX - 5, handleY, 10, rodH);

      const handleW = Math.max(54, leftCylW + 10);
      ctx.save();
      if (s.isHoveringPiston || s.isDragging) {
        ctx.shadowColor = 'rgba(5, 150, 105, 0.45)';
        ctx.shadowBlur = 14;
      }
      ctx.fillStyle = s.isDragging ? '#047857' : s.isHoveringPiston ? '#059669' : '#10b981';
      ctx.beginPath();
      ctx.roundRect(leftCenterX - handleW / 2, handleY - 14, handleW, 18, 8);
      ctx.fill();
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.5;
      for (let g = -10; g <= 10; g += 5) {
        ctx.beginPath();
        ctx.moveTo(leftCenterX + g, handleY - 9);
        ctx.lineTo(leftCenterX + g, handleY - 1);
        ctx.stroke();
      }
      ctx.restore();

      // Downward Input Force Vector Arrow F1
      const f1ArrowLen = 24 + (s.f1 / 500) * 32;
      const f1StartY = Math.max(16, handleY - 20 - f1ArrowLen);
      drawArrow(leftCenterX, f1StartY, leftCenterX, handleY - 18, '#e11d48', 3.5, 10);

      ctx.fillStyle = '#be123c';
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`F₁ = ${s.f1} N`, leftCenterX, Math.max(13, f1StartY - 8));

      // --- 6. RIGHT OUTPUT PISTON, LIFT PLATFORM & CHOSEN INDEPENDENT LOAD ---
      const rightPistonH = 20;
      const rightPistonTopY = rightFluidY - rightPistonH;
      const ramW = Math.max(22, rightCylW * 0.22);
      const platformY = rightPistonTopY - 34;

      const rpGrad = ctx.createLinearGradient(rightX, rightPistonTopY, rightX + rightCylW, rightPistonTopY);
      rpGrad.addColorStop(0, '#475569');
      rpGrad.addColorStop(0.5, '#cbd5e1');
      rpGrad.addColorStop(1, '#334155');
      ctx.fillStyle = rpGrad;
      ctx.fillRect(rightX + 1, rightPistonTopY, rightCylW - 2, rightPistonH);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(rightX + 1, rightPistonTopY, rightCylW - 2, rightPistonH);

      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(rightCenterX - ramW / 2, platformY + 12, ramW, rightPistonTopY - (platformY + 12));
      ctx.strokeRect(rightCenterX - ramW / 2, platformY + 12, ramW, rightPistonTopY - (platformY + 12));

      const platW = Math.max(rightCylW + 18, 152);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(rightCenterX - platW / 2, platformY, platW, 13, 4);
      ctx.fill();

      // Draw independent chosen weight object (Crate / Car / Heavy Truck)
      drawLoadObject(rightCenterX, platformY, platW, s.loadMassKg, res.loadWeightN);

      // Upward Hydraulic Force Vector Arrow F2 centered directly beneath the large piston
      const f2ArrowLen = Math.min(48, 22 + (res.f2N / Math.max(5000, res.loadWeightN * 1.5)) * 24);
      const f2BotY = Math.min(baseBottomY - 12, rightFluidY + 12 + f2ArrowLen);
      drawArrow(rightCenterX, f2BotY, rightCenterX, rightFluidY + 5, '#fef08a', 3.5, 9.5);

      const f2Label = res.f2N >= 1000 ? `${(res.f2N / 1000).toFixed(2)} kN` : `${res.f2N.toFixed(0)} N`;
      ctx.save();
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      const f2Txt = `F₂ = ${f2Label}`;
      const f2PillW = ctx.measureText(f2Txt).width + 14;
      const f2PillY = Math.min(baseBottomY - 24, f2BotY + 4);
      ctx.fillStyle = 'rgba(6, 78, 59, 0.88)';
      ctx.beginPath();
      ctx.roundRect(rightCenterX - f2PillW / 2, f2PillY - 10, f2PillW, 18, 6);
      ctx.fill();
      ctx.fillStyle = '#ecfdf5';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f2Txt, rightCenterX, f2PillY - 1);
      ctx.restore();

      // --- 7. SHARED HORIZONTAL EQUILIBRIUM LINE & OUTER DISPLACEMENT BRACKETS (l1 LEFT, l2 RIGHT) ---
      ctx.save();
      const bracketLeftX = leftX - 22;
      const bracketRightX = rightX + rightCylW + 22;

      // Single continuous horizontal equilibrium dashed line spanning BOTH cylinders!
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bracketLeftX - 8, eqFluidY);
      ctx.lineTo(bracketRightX + 8, eqFluidY);
      ctx.stroke();

      // Clean label on the shared horizontal equilibrium line cleanly centered in the bridge gap
      ctx.setLineDash([]);
      ctx.fillStyle = '#334155';
      ctx.font = '600 10px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels.inEquilibrium, leftX + leftCylW + bridgeGap / 2, eqFluidY - 8);

      // Active displacement color: emerald when lifting, rose when sinking
      const dispColor = res.state === 'sinking' ? '#e11d48' : '#059669';
      const rightDispColor = res.state === 'sinking' ? '#e11d48' : '#0284c7';

      const cleanL1 = Math.abs(currentL1) < 0.02 ? 0 : currentL1;
      const cleanL2 = Math.abs(currentL2) < 0.0005 ? 0 : currentL2;

      // Left displacement bracket (l1) on OUTER LEFT of left cylinder
      if (Math.abs(leftFluidY - leftRefFluidY) > 1.5) {
        ctx.strokeStyle = dispColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(bracketLeftX, leftRefFluidY);
        ctx.lineTo(bracketLeftX, leftFluidY);
        ctx.moveTo(bracketLeftX - 5, leftRefFluidY);
        ctx.lineTo(bracketLeftX + 5, leftRefFluidY);
        ctx.moveTo(bracketLeftX - 5, leftFluidY);
        ctx.lineTo(bracketLeftX + 5, leftFluidY);
        ctx.stroke();
      }

      ctx.fillStyle = dispColor;
      ctx.font = '700 11.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      const l1Sign = cleanL1 > 0 ? '+' : '';
      ctx.fillText(
        `l₁ = ${l1Sign}${cleanL1.toFixed(1)} cm`,
        bracketLeftX - 8,
        (leftRefFluidY + leftFluidY) / 2 + 4
      );

      // Right displacement bracket (l2) on OUTER RIGHT of right cylinder
      if (Math.abs(rightFluidY - rightRefFluidY) > 1.5) {
        ctx.strokeStyle = rightDispColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(bracketRightX, rightRefFluidY);
        ctx.lineTo(bracketRightX, rightFluidY);
        ctx.moveTo(bracketRightX - 5, rightRefFluidY);
        ctx.lineTo(bracketRightX + 5, rightRefFluidY);
        ctx.moveTo(bracketRightX - 5, rightFluidY);
        ctx.lineTo(bracketRightX + 5, rightFluidY);
        ctx.stroke();

        // Subtle horizontal guide from right piston surface to outer right bracket
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(rightX + rightCylW, rightFluidY);
        ctx.lineTo(bracketRightX, rightFluidY);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.fillStyle = rightDispColor;
      ctx.font = '700 11.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      const l2Sign = cleanL2 > 0 ? '+' : '';
      const l2Txt =
        cleanL2 === 0
          ? '0.00'
          : Math.abs(cleanL2) < 0.1
            ? cleanL2.toFixed(3)
            : cleanL2.toFixed(2);
      ctx.fillText(
        `l₂ = ${l2Sign}${l2Txt} cm`,
        bracketRightX + 8,
        (rightRefFluidY + rightFluidY) / 2 + 4
      );
      ctx.restore();

      // --- 8. ANALOG MANIFOLD PRESSURE GAUGE ---
      const gaugeX = leftX + leftCylW + bridgeGap / 2;
      const gaugeY = baseBottomY + 34;
      if (gaugeY + 26 < height) {
        drawPressureGauge(gaugeX, gaugeY, 27, res.pressureKPa);
      }

      // --- 9. CLEAN SCIENTIFIC ANNOTATIONS ---
      ctx.save();
      ctx.fillStyle = '#0f172a';
      ctx.font = '600 12px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${labels.smallPiston} · d₁=${s.d1}cm`, leftCenterX, baseBottomY + 26);
      ctx.fillText(`${labels.largePiston} · d₂=${s.d2}cm`, rightCenterX, baseBottomY + 26);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.fillText(`P₁ = ${res.pressureKPa.toFixed(1)} kPa`, gaugeX, bridgeTopY + bridgeH / 2 + 4);

      ctx.fillStyle = '#475569';
      ctx.font = '500 11.5px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels.equalPressureNote, width / 2, height - 12);
      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, []);

  // Dragging the left piston handle computes the exact F1 required to hold that displacement from eqFluidY
  const updatePistonFromPointer = (clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const py = clientY - rect.top;
    const { eqY, maxDownPx, maxUpPx } = hitBoxRef.current;
    if (maxDownPx <= 0 || maxUpPx <= 0) return;

    const targetFluidY = py + 52;
    const deltaPx = targetFluidY - eqY;
    const s = stateRef.current;
    const desiredL1 =
      deltaPx >= 0
        ? Math.min(s.maxStrokeL1 * 0.92, (deltaPx / maxDownPx) * 40)
        : Math.max(-28 * 0.92, (deltaPx / maxUpPx) * 28);

    const maxBound = desiredL1 >= 0 ? s.maxStrokeL1 : 28;
    const clampedNorm = Math.max(-0.96, Math.min(0.96, desiredL1 / maxBound));
    const loadWeightN = s.loadMassKg * GRAVITY;
    const hydroScaleN = Math.max(2500, loadWeightN * 0.55);
    const neededDeltaF = hydroScaleN * Math.atanh(clampedNorm);
    const areaRatio = (s.d2 / s.d1) * (s.d2 / s.d1);
    const neededF1 = (loadWeightN + neededDeltaF) / areaRatio;
    const roundedF1 = Math.max(10, Math.min(500, Math.round(neededF1 * 2) / 2));
    setF1(roundedF1);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const hb = hitBoxRef.current;
    if (px >= hb.x && px <= hb.x + hb.w && py >= hb.y && py <= hb.y + hb.h) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsDragging(true);
      updatePistonFromPointer(e.clientY);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const hb = hitBoxRef.current;

    if (isDragging) {
      updatePistonFromPointer(e.clientY);
    } else {
      const over = px >= hb.x && px <= hb.x + hb.w && py >= hb.y && py <= hb.y + hb.h;
      setIsHoveringPiston(over);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDragging) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setIsDragging(false);
    }
  };

  const statusTone =
    metrics.state === 'lifting'
      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
      : metrics.state === 'sinking'
        ? 'bg-rose-50 border-rose-300 text-rose-800'
        : 'bg-sky-50 border-sky-300 text-sky-900';

  const statusLabel =
    metrics.state === 'lifting'
      ? t.statusLifting
      : metrics.state === 'sinking'
        ? t.statusSinking
        : t.statusBalanced;

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full min-h-0">
      {/* LEFT CONTROL DOCK (340px fixed on desktop) */}
      <aside className="w-full lg:w-[340px] shrink-0 bg-white/95 backdrop-blur-sm border border-sky-200 rounded-2xl shadow-sm p-5 flex flex-col gap-5 overflow-y-auto studio-scroll">
        <div>
          <h2 className="text-base font-bold text-slate-950 font-display">{t.controlsTitle}</h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{t.subheading}</p>
        </div>

        <div className="space-y-4 pt-1 border-t border-sky-100">
          <EmeraldSlider
            id="f1-slider"
            label={t.inputForce}
            value={f1}
            min={10}
            max={500}
            step={0.5}
            unit="N"
            displayValue={Number.isInteger(f1) ? f1.toString() : f1.toFixed(1)}
            minLabel="10 N"
            maxLabel="500 N"
            onChange={setF1}
          />

          <EmeraldSlider
            id="load-mass-slider"
            label={t.rightLoadMass}
            value={loadMassKg}
            min={50}
            max={3000}
            step={10}
            unit="kg"
            displayValue={loadMassKg.toLocaleString()}
            minLabel="50 kg"
            maxLabel="3,000 kg"
            onChange={setLoadMassKg}
          />

          <EmeraldSlider
            id="l1-slider"
            label={t.inputStroke}
            value={maxStrokeL1}
            min={5}
            max={40}
            step={0.5}
            unit="cm"
            displayValue={maxStrokeL1.toFixed(1)}
            minLabel="5 cm"
            maxLabel="40 cm"
            onChange={setMaxStrokeL1}
          />

          <EmeraldSlider
            id="d1-slider"
            label={t.smallDiam}
            value={d1}
            min={2}
            max={10}
            step={0.5}
            unit="cm"
            displayValue={d1.toFixed(1)}
            minLabel="2 cm"
            maxLabel="10 cm"
            onChange={(val) => {
              setD1(val);
              if (val >= d2) setD2(Math.min(60, val + 6));
            }}
          />

          <EmeraldSlider
            id="d2-slider"
            label={t.largeDiam}
            value={d2}
            min={10}
            max={60}
            step={1}
            unit="cm"
            minLabel="10 cm"
            maxLabel="60 cm"
            onChange={(val) => {
              setD2(val);
              if (val <= d1) setD1(Math.max(2, val - 2));
            }}
          />
        </div>

        <div className="pt-2 border-t border-sky-100 space-y-3">
          <button
            type="button"
            onClick={handleAutoBalance}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            <Scale className="w-4 h-4" />
            <span>{t.balanceAction}</span>
          </button>

          <div>
            <div className="text-xs font-semibold text-slate-500 mb-2">{t.presetsTitle}</div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setLoadMassKg(250)}
                className={`px-2 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer truncate ${
                  loadMassKg === 250
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                    : 'bg-sky-50 text-slate-800 border-sky-200 hover:bg-sky-100'
                }`}
              >
                {t.presetBike}
              </button>
              <button
                type="button"
                onClick={() => setLoadMassKg(1000)}
                className={`px-2 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer truncate ${
                  loadMassKg === 1000
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                    : 'bg-sky-50 text-slate-800 border-sky-200 hover:bg-sky-100'
                }`}
              >
                {t.presetCar}
              </button>
              <button
                type="button"
                onClick={() => setLoadMassKg(2200)}
                className={`px-2 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer truncate ${
                  loadMassKg === 2200
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                    : 'bg-sky-50 text-slate-800 border-sky-200 hover:bg-sky-100'
                }`}
              >
                {t.presetTruck}
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* CENTER CANVAS STAGE (Flexible) */}
      <section className="flex-1 min-w-0 bg-white/95 backdrop-blur-sm border border-sky-200 rounded-2xl shadow-sm flex flex-col overflow-hidden min-h-[480px]">
        <div className="px-5 py-3 border-b border-sky-100 flex flex-wrap items-center justify-between gap-2 bg-white">
          <div className="flex items-center gap-2 min-w-0">
            <Gauge className="w-4 h-4 text-sky-600 shrink-0" />
            <h1 className="text-sm sm:text-base font-bold text-slate-950 truncate font-display">
              {t.heading}
            </h1>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <ArrowDownToLine className="w-3.5 h-3.5 shrink-0" />
            <span>{t.dragHint}</span>
          </div>
        </div>

        <div ref={containerRef} className="relative flex-1 w-full min-h-[430px] select-none touch-none">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`block w-full h-full ${
              isDragging ? 'cursor-grabbing' : isHoveringPiston ? 'cursor-grab' : 'cursor-default'
            }`}
          />
        </div>
      </section>

      {/* RIGHT TELEMETRY PANEL (330px on xl) */}
      <aside className="w-full xl:w-[330px] shrink-0 bg-white/95 backdrop-blur-sm border border-sky-200 rounded-2xl shadow-sm p-5 flex flex-col gap-4 overflow-y-auto studio-scroll">
        <h2 className="text-base font-bold text-slate-950 font-display">{t.telemetryTitle}</h2>

        {/* Dynamic Force Balance Status */}
        <div className={`p-3 rounded-xl border text-xs font-bold ${statusTone}`}>
          <div>{statusLabel}</div>
          <div className="font-mono-num text-[11px] font-semibold mt-1 opacity-90">
            {t.minRequiredForce}: {metrics.minRequiredF1N.toFixed(1)} N
          </div>
        </div>

        {/* Primary KPI Metrics */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
            <div className="text-[11px] font-semibold text-slate-600 leading-tight">
              {t.outputForce}
            </div>
            <div className="font-mono-num text-lg font-bold text-emerald-700 mt-1">
              {(metrics.f2N / 1000).toFixed(2)}
              <span className="text-xs font-medium text-emerald-700 ml-1">kN</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80">
            <div className="text-[11px] font-semibold text-slate-600 leading-tight">
              {t.chosenLoadWeight}
            </div>
            <div className="font-mono-num text-lg font-bold text-amber-800 mt-1">
              {(metrics.loadWeightN / 1000).toFixed(2)}
              <span className="text-xs font-medium text-amber-700 ml-1">kN</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200/80">
            <div className="text-[11px] font-semibold text-slate-600 leading-tight">
              {t.transmittedPressure}
            </div>
            <div className="font-mono-num text-base font-bold text-slate-950 mt-1">
              {metrics.pressureKPa.toFixed(1)}
              <span className="text-xs font-medium text-slate-500 ml-1">kPa</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200/80">
            <div className="text-[11px] font-semibold text-slate-600 leading-tight">
              {t.mechanicalAdvantage}
            </div>
            <div className="font-mono-num text-base font-bold text-sky-800 mt-1">
              {metrics.areaRatio.toFixed(1)}×
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90">
            <div className="text-[11px] font-semibold text-slate-600 leading-tight">
              {t.leftDisplacement}
            </div>
            <div
              className={`font-mono-num text-base font-bold mt-1 ${
                metrics.l1Cm < 0 ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              {metrics.l1Cm > 0 ? '+' : ''}
              {metrics.l1Cm.toFixed(1)} cm
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90">
            <div className="text-[11px] font-semibold text-slate-600 leading-tight">
              {t.outputLift}
            </div>
            <div
              className={`font-mono-num text-base font-bold mt-1 ${
                metrics.l2Cm < 0 ? 'text-rose-600' : 'text-sky-700'
              }`}
            >
              {metrics.l2Cm > 0 ? '+' : ''}
              {formatL2(metrics.l2Cm)} cm
            </div>
          </div>
        </div>

        {/* Work Conservation Verifier */}
        <div className="pt-3 border-t border-sky-100 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-slate-900">{t.workConservationTitle}</h3>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t.workConservedBadge}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <div className="text-[10.5px] font-medium text-slate-600">{t.inputWork}</div>
              <div className="font-mono-num text-base font-bold text-slate-950 mt-0.5">
                {metrics.workInputJ.toFixed(2)}{' '}
                <span className="text-xs font-normal text-slate-500">J</span>
              </div>
              <div className="font-mono-num text-[10px] text-emerald-800 mt-0.5">
                {f1}×{(Math.abs(metrics.l1Cm) / 100).toFixed(3)}m
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <div className="text-[10.5px] font-medium text-slate-600">{t.outputWork}</div>
              <div className="font-mono-num text-base font-bold text-slate-950 mt-0.5">
                {metrics.workOutputJ.toFixed(2)}{' '}
                <span className="text-xs font-normal text-slate-500">J</span>
              </div>
              <div className="font-mono-num text-[10px] text-emerald-800 mt-0.5">
                {metrics.f2N.toFixed(0)}×{(Math.abs(metrics.l2Cm) / 100).toFixed(4)}m
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">{t.workNote}</p>
        </div>

        {/* Step-by-Step Equation Substitution */}
        <div className="pt-3 border-t border-sky-100 space-y-2">
          <h3 className="text-xs font-bold text-slate-900">{t.equationTitle}</h3>
          <div className="text-xs font-semibold text-sky-800">{t.pascalsPrinciple}</div>
          <div className="font-mono-num text-[11px] leading-relaxed bg-slate-50 border border-sky-100 rounded-xl p-3 space-y-1.5 text-slate-800">
            <div>
              F₂ = {f1} × ({d2}/{d1})² ={' '}
              <strong className="text-emerald-700">{metrics.f2N.toFixed(1)} N</strong>
            </div>
            <div>
              W = {loadMassKg} × 9.81 ={' '}
              <strong className="text-amber-700">{metrics.loadWeightN.toFixed(1)} N</strong>
            </div>
            <div className="pt-1 border-t border-slate-200">
              l₂ = {metrics.l1Cm > 0 ? '+' : ''}
              {metrics.l1Cm.toFixed(1)} × ({d1}/{d2})² ={' '}
              <strong className="text-sky-700">
                {metrics.l2Cm > 0 ? '+' : ''}
                {formatL2(metrics.l2Cm)} cm
              </strong>
            </div>
            <div className="pt-1 border-t border-slate-200 text-emerald-800">
              W₁ = {f1} × {(Math.abs(metrics.l1Cm) / 100).toFixed(3)} m ={' '}
              <strong>{metrics.workInputJ.toFixed(2)} J</strong>
            </div>
            <div className="text-emerald-800">
              W₂ = {metrics.f2N.toFixed(1)} × {(Math.abs(metrics.l2Cm) / 100).toFixed(4)} m ={' '}
              <strong>{metrics.workOutputJ.toFixed(2)} J</strong>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};
