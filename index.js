'use strict';

/* =========================================================================
 * Shelf Tip Simulator
 * -------------------------------------------------------------------------
 * A single shelf rests on two vertical rails (back rail fixed near the wall,
 * front rail adjustable). Each rail carries 2 pegs (left/right) = 4 pegs
 * total; this 2D side view shows the front/back cross-section, so we see one
 * peg per rail.
 *
 * Physics: the shelf + placed weight has a combined center of mass (CM).
 * With two upward supports the shelf can only stay level while the CM sits
 * BETWEEN the back and front pegs. Once the CM passes a peg, that peg would
 * have to pull downward, so the shelf tips about the other peg.
 *
 * All lengths are stored internally in inches; the units picker only affects
 * how lengths are displayed (inches or centimetres).
 * ========================================================================= */

const IN_PER_FT = 12;
const CM_PER_IN = 2.54;
const KG_PER_LB = 0.45359237;
const KGPM3_PER_LBFT3 = 16.01846; // lb/ft^3 -> kg/m^3
const BACK_RAIL_OFFSET_IN = 1.5; // back rail fixed distance from the wall
const MAX_TIP_ANGLE = 1.32;      // radians (~75 deg) at which we consider it "fallen"
const RAIL_THICKNESS_IN = 0.5;   // rail width (front-back) in the side view

// ---- State -------------------------------------------------------------
const state = {
  widthIn: 36,        // left-right (affects weight only)
  depthIn: 20,        // front-back (the axis we draw)
  thicknessIn: 0.75,  // vertical
  density: 20,        // lb/ft^3
  frontRailFrac: 0.6, // front rail position as a fraction of depth (12 in)
  weightLb: 8,        // mass of the test weight
  weightXIn: 10,      // inches from the back edge
  units: 'in',        // display unit: 'in' | 'cm'
  weightUnits: 'lb',  // display unit for mass/force: 'lb' | 'kg'
  lang: 'en',         // UI language: 'en' | 'zh'
  theta: 0,           // current tip angle (radians)
};

const DEFAULTS = {
  widthIn: 36,
  depthIn: 20,
  thicknessIn: 0.75,
  density: 20,
  frontRailFrac: 0.6,
  weightLb: 8,
  weightXIn: 10,
  theta: 0,
};

// ---- Internationalization ----------------------------------------------
const STRINGS = {
  en: {
    'app.title': 'Shelf Tip Simulator',
    'app.subtitle': 'A shelf resting on two vertical rails (each with 2 pegs = 4 pegs total) — side view. The front rail position decides how easily the shelf tips when you load it.',
    'lang.title': 'Language',
    'units.title': 'Units',
    'units.length': 'Length',
    'units.weight': 'Weight',
    'units.inches': 'inches',
    'units.centimeters': 'centimeters',
    'units.pounds': 'pounds (lb)',
    'units.kilograms': 'kilograms (kg)',
    'dims.title': 'Dimensions',
    'dims.width': 'Width',
    'dims.widthHint': '(left–right)',
    'dims.depth': 'Depth',
    'dims.depthHint': '(front–back)',
    'dims.thickness': 'Thickness',
    'material.title': 'Material',
    'material.density': 'Density',
    'material.densityHint': '(wood ≈ 40 lb/ft³)',
    'material.note': 'Shelf weight = density × width × depth × thickness.',
    'supports.title': 'Supports',
    'supports.frontRail': 'Front rail position',
    'supports.note': 'Back rail is fixed 1.5 in from the wall. Slide the front rail toward the middle and the shelf gets tippy; push it toward the front and it stabilizes.',
    'weight.title': 'Weight',
    'weight.mass': 'Weight mass',
    'weight.position': 'Weight position',
    'weight.positionHint': '(from back)',
    'weight.note': 'Tip: you can also drag the weight (and the front rail) directly on the canvas.',
    'physics.title': 'Physics',
    'physics.shelfWeight': 'Shelf weight',
    'physics.volume': 'Shelf volume',
    'physics.totalWeight': 'Total weight',
    'physics.cm': 'Center of mass',
    'physics.backRail': 'Back rail',
    'physics.frontRail': 'Front rail',
    'physics.forceBack': 'Force on back peg',
    'physics.forceFront': 'Force on front peg',
    'physics.maxWeightPos': 'Max weight position (forward tip)',
    'physics.minWeightPos': 'Min weight position (backward tip)',
    'actions.copy': 'Copy link',
    'actions.copied': 'Copied!',
    'actions.reset': 'Reset',
    'legend.title': 'Legend',
    'legend.shelf': 'Shelf',
    'legend.overhang': 'Unsupported overhang',
    'legend.weight': 'Weight',
    'legend.cm': 'Center of mass',
    'legend.rail': 'Rail / peg',
    'canvas.wall': 'WALL',
    'canvas.backRail': 'Back rail (fixed)',
    'canvas.frontRail': 'Front rail',
    'canvas.cm': 'CM',
    'formula.title': 'Forward tipping point',
    'formula.hint': 'Add a weight to compute the tipping point',
    'formula.safeAnywhere': 'safe anywhere',
    'formula.alreadyTips': 'already tips',
    'status.stable': 'STABLE',
    'status.tippingForward': 'TIPPING FORWARD',
    'status.tippingBackward': 'TIPPING BACKWARD',
    'status.fallen': 'FALLEN',
  },
  zh: {
    'app.title': '搁板倾翻模拟器',
    'app.subtitle': '搁板架在两条竖直导轨上（每条导轨 2 个销，共 4 个销）——侧视图。前轨的位置决定了放置重物时搁板倾翻的难易程度。',
    'lang.title': '语言',
    'units.title': '单位',
    'units.length': '长度',
    'units.weight': '重量',
    'units.inches': '英寸',
    'units.centimeters': '厘米',
    'units.pounds': '磅 (lb)',
    'units.kilograms': '千克 (kg)',
    'dims.title': '尺寸',
    'dims.width': '宽度',
    'dims.widthHint': '（左右）',
    'dims.depth': '深度',
    'dims.depthHint': '（前后）',
    'dims.thickness': '厚度',
    'material.title': '材料',
    'material.density': '密度',
    'material.densityHint': '（木材约 40 lb/ft³）',
    'material.note': '搁板重量 = 密度 × 宽度 × 深度 × 厚度。',
    'supports.title': '支撑',
    'supports.frontRail': '前轨位置',
    'supports.note': '后轨固定在距墙 1.5 英寸处。将前轨向中间移动，搁板会更容易倾翻；向前移动则会更稳定。',
    'weight.title': '配重',
    'weight.mass': '配重质量',
    'weight.position': '配重位置',
    'weight.positionHint': '（距后沿）',
    'weight.note': '提示：您也可以直接在画布上拖动配重（以及前轨）。',
    'physics.title': '物理',
    'physics.shelfWeight': '搁板重量',
    'physics.volume': '搁板体积',
    'physics.totalWeight': '总重量',
    'physics.cm': '质心',
    'physics.backRail': '后轨',
    'physics.frontRail': '前轨',
    'physics.forceBack': '后销受力',
    'physics.forceFront': '前销受力',
    'physics.maxWeightPos': '最大配重位置（前倾）',
    'physics.minWeightPos': '最小配重位置（后倾）',
    'actions.copy': '复制链接',
    'actions.copied': '已复制！',
    'actions.reset': '重置',
    'legend.title': '图例',
    'legend.shelf': '搁板',
    'legend.overhang': '无支撑悬伸',
    'legend.weight': '配重',
    'legend.cm': '质心',
    'legend.rail': '导轨 / 销',
    'canvas.wall': '墙',
    'canvas.backRail': '后轨（固定）',
    'canvas.frontRail': '前轨',
    'canvas.cm': '质心',
    'formula.title': '前倾临界点',
    'formula.hint': '添加配重以计算临界点',
    'formula.safeAnywhere': '任意位置都安全',
    'formula.alreadyTips': '已倾翻',
    'status.stable': '稳定',
    'status.tippingForward': '向前倾翻',
    'status.tippingBackward': '向后倾翻',
    'status.fallen': '已倾倒',
  },
};

function t(key) {
  return (STRINGS[state.lang] && STRINGS[state.lang][key]) ?? STRINGS.en[key] ?? key;
}

function applyLanguage() {
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.getAttribute('data-i18n'));
  });
}

// ---- Unit helpers -------------------------------------------------------
function toDisplay(inches) { return state.units === 'cm' ? inches * CM_PER_IN : inches; }
function fromDisplay(v) { return state.units === 'cm' ? v / CM_PER_IN : v; }
function unitSuffix() { return state.units === 'cm' ? 'cm' : 'in'; }
function fmtLen(inches, d = 1) { return toDisplay(inches).toFixed(d) + ' ' + unitSuffix(); }

function toDisplayW(lb) { return state.weightUnits === 'kg' ? lb * KG_PER_LB : lb; }
function fromDisplayW(v) { return state.weightUnits === 'kg' ? v / KG_PER_LB : v; }
function weightSuffix() { return state.weightUnits === 'kg' ? 'kg' : 'lb'; }
function fmtW(lb, d = 1) { return toDisplayW(lb).toFixed(d) + ' ' + weightSuffix(); }

function toDisplayD(lbft3) { return state.weightUnits === 'kg' ? lbft3 * KGPM3_PER_LBFT3 : lbft3; }
function fromDisplayD(v) { return state.weightUnits === 'kg' ? v / KGPM3_PER_LBFT3 : v; }
function densitySuffix() { return state.weightUnits === 'kg' ? 'kg/m\u00B3' : 'lb/ft\u00B3'; }
function fmtD(lbft3, d = 0) { return toDisplayD(lbft3).toFixed(d) + ' ' + densitySuffix(); }

// ---- Derived physics (recomputed each frame) ----------------------------
const phys = {};

function computePhysics() {
  const widthIn = state.widthIn;
  const depthIn = state.depthIn;
  const thickFt = state.thicknessIn / IN_PER_FT;
  const volumeFt3 = (widthIn / IN_PER_FT) * (depthIn / IN_PER_FT) * thickFt;
  const shelfW = state.density * volumeFt3;

  const backX = BACK_RAIL_OFFSET_IN;
  // Front rail can't pass the back rail; keep a tiny gap.
  const frontX = Math.min(depthIn, Math.max(backX + 0.3, state.frontRailFrac * depthIn));

  const weightX = Math.min(depthIn, Math.max(0, state.weightXIn));

  const totalW = shelfW + state.weightLb;
  const xCm = totalW > 0 ? (shelfW * (depthIn / 2) + state.weightLb * weightX) / totalW : depthIn / 2;

  // Normal (support) forces when stable — negative values mean "would tip".
  const span = frontX - backX;
  let nBack = 0;
  let nFront = 0;
  if (span > 0) {
    nBack = totalW * (frontX - xCm) / span;
    nFront = totalW * (xCm - backX) / span;
  }

  // Weight position (in) at which the CM lands exactly on the front/back peg.
  const tipFwdRaw = state.weightLb > 0
    ? (frontX * totalW - shelfW * (depthIn / 2)) / state.weightLb
    : null;
  const tipFwd = tipFwdRaw == null ? null : clamp(tipFwdRaw, 0, depthIn);
  const tipBwd = state.weightLb > 0
    ? clamp((backX * totalW - shelfW * (depthIn / 2)) / state.weightLb, 0, depthIn)
    : null;

  Object.assign(phys, {
    widthIn, depthIn, thickFt, volumeFt3, shelfW, backX, frontX,
    weightX, totalW, xCm, nBack, nFront, tipFwdRaw, tipFwd, tipBwd,
  });
}

function stability() {
  const eps = 0.002;
  if (phys.xCm > phys.frontX + eps) return 'forward';
  if (phys.xCm < phys.backX - eps) return 'backward';
  return 'stable';
}

// ---- Tip dynamics -------------------------------------------------------
function update(dt) {
  computePhysics();
  const st = stability();
  let target = 0;
  let strength = 0;
  if (st === 'forward') {
    target = MAX_TIP_ANGLE;
    strength = clamp((phys.xCm - phys.frontX) / Math.max(phys.depthIn * 0.4, 1), 0, 1);
  } else if (st === 'backward') {
    target = -MAX_TIP_ANGLE;
    strength = clamp((phys.backX - phys.xCm) / Math.max(phys.depthIn * 0.4, 1), 0, 1);
  }
  const rate = st === 'stable' ? 3.0 : 1.8 + strength * 7;
  state.theta += (target - state.theta) * (1 - Math.exp(-rate * dt));
}

// ---- Canvas setup -------------------------------------------------------
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const stage = document.getElementById('stage');

let dpr = 1;
let lastW = 0;
let lastH = 0;
let lastDpr = 0;
const layout = { pxPerInch: 1, originX: 0, shelfTopYpx: 0, shelfBottomYpx: 0, floorY: 0, weightHpx: 0, weightHalfPx: 0 };

function resize() {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  const d = Math.max(1, window.devicePixelRatio || 1);
  if (w === lastW && h === lastH && d === lastDpr) return;
  lastW = w;
  lastH = h;
  lastDpr = d;
  dpr = d;
  canvas.width = Math.round(w * d);
  canvas.height = Math.round(h * d);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);

// ---- Drawing ------------------------------------------------------------
function sx(xIn) { return layout.originX + xIn * layout.pxPerInch; }

function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function draw() {
  const cw = stage.clientWidth;
  const ch = stage.clientHeight;
  ctx.clearRect(0, 0, cw, ch);

  const depthIn = phys.depthIn;
  const L = 110; const R = 130; const T = 30;
  const availW = cw - L - R;
  let ppi = Math.min(availW / depthIn, 44);
  ppi = Math.max(ppi, 5);
  const originX = L + (availW - depthIn * ppi) / 2;

  const shelfTopYpx = T + 96;
  const thickPx = Math.max(state.thicknessIn * ppi, 4);
  const shelfBottomYpx = shelfTopYpx + thickPx;
  const railH = clamp(9 * ppi, 84, 210);
  const floorY = shelfBottomYpx + railH;

  const weightHpx = 20 + Math.min(state.weightLb, 100) * 0.5;
  const weightFootIn = clamp(1.4 + state.weightLb / 60, 1.5, 4.4) / 2;
  const weightHalfPx = (weightFootIn / 2) * ppi;

  Object.assign(layout, { pxPerInch: ppi, originX, shelfTopYpx, shelfBottomYpx, floorY, weightHpx, weightHalfPx });

  // Floor + wall
  ctx.strokeStyle = '#3a4757';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(24, floorY + 4);
  ctx.lineTo(cw - 24, floorY + 4);
  ctx.stroke();

  const wallX = originX - 26;
  ctx.fillStyle = '#1a212b';
  ctx.fillRect(wallX, T - 6, 26, floorY - T + 10);
  ctx.strokeStyle = '#2a3442';
  ctx.strokeRect(wallX, T - 6, 26, floorY - T + 10);
  // hatch
  ctx.strokeStyle = '#242e3a';
  ctx.lineWidth = 1;
  for (let y = T; y < floorY; y += 10) {
    ctx.beginPath(); ctx.moveTo(wallX + 2, y); ctx.lineTo(wallX + 24, y - 10); ctx.stroke();
  }
  ctx.fillStyle = '#8b98a9';
  ctx.font = '12px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(t('canvas.wall'), wallX + 13, floorY + 24);

  const st = stability();
  const pivot = st === 'backward'
    ? { x: sx(phys.backX), y: shelfBottomYpx }
    : { x: sx(phys.frontX), y: shelfBottomYpx };

  // ---- Rails & pegs (fixed to the wall — they don't rotate) ----
  drawRail(phys.backX, '#6b7c93', t('canvas.backRail'));
  drawRail(phys.frontX, '#7d8fa6', t('canvas.frontRail'));

  // ---- Shelf + weight (rotating about the active pivot) ----
  ctx.save();
  ctx.translate(pivot.x, pivot.y);
  ctx.rotate(state.theta);
  ctx.translate(-pivot.x, -pivot.y);

  drawShelf(originX, depthIn, shelfTopYpx, shelfBottomYpx, thickPx);
  if (state.weightLb > 0.01) drawWeight(shelfTopYpx, weightHpx, weightHalfPx);
  drawCM(shelfTopYpx, shelfBottomYpx);

  ctx.restore();

  // ---- Support force arrows (only meaningful when stable) ----
  if (st === 'stable') {
    drawForceArrow(phys.backX, phys.nBack, phys.totalW, shelfBottomYpx);
    drawForceArrow(phys.frontX, phys.nFront, phys.totalW, shelfBottomYpx);
  }

  // ---- Dimension annotation (fixed frame) ----
  const dimY = shelfBottomYpx + 40;
  ctx.strokeStyle = '#5a6b80';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx(0), dimY);
  ctx.lineTo(sx(depthIn), dimY);
  ctx.moveTo(sx(0), dimY - 5); ctx.lineTo(sx(0), dimY + 5);
  ctx.moveTo(sx(depthIn), dimY - 5); ctx.lineTo(sx(depthIn), dimY + 5);
  ctx.stroke();
  ctx.fillStyle = '#8b98a9';
  ctx.font = '12px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(fmtLen(depthIn, 1), (sx(0) + sx(depthIn)) / 2, dimY - 7);

  drawRuler(depthIn);
}

function drawRail(xWorld, color, label) {
  const x = sx(xWorld);
  const railTopY = 0;                 // rails run the full height of the layout
  const supportY = layout.shelfBottomYpx; // peg height (shelf rests here)
  const botY = layout.floorY;

  // rail body (full height)
  const halfW = Math.max(RAIL_THICKNESS_IN / 2 * layout.pxPerInch, 3);
  ctx.fillStyle = color;
  rr(x - halfW, railTopY, halfW * 2, botY - railTopY, 3);
  ctx.fill();

  // support dot (pivot point)
  ctx.fillStyle = '#e6edf3';
  ctx.beginPath();
  ctx.arc(x, supportY, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#8b98a9';
  ctx.font = '11px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, botY + 18);
}

function drawShelf(originX, depthIn, topY, botY, thickPx) {
  const x0 = sx(0);
  const x1 = sx(depthIn);
  const over = sx(phys.frontX);
  const under = sx(phys.backX);

  // supported region (subtle green)
  ctx.fillStyle = 'rgba(55, 214, 122, 0.10)';
  ctx.fillRect(under, topY, over - under, thickPx);
  // unsupported overhangs (red tint)
  ctx.fillStyle = 'rgba(255, 92, 92, 0.22)';
  ctx.fillRect(over, topY, x1 - over, thickPx);
  ctx.fillRect(x0, topY, under - x0, thickPx);

  // shelf body
  ctx.fillStyle = '#c8874a';
  rr(x0, topY, x1 - x0, thickPx, Math.min(3, thickPx / 2));
  ctx.fill();
  ctx.strokeStyle = '#8a5c31';
  ctx.lineWidth = 1;
  ctx.stroke();
  // top highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(x0 + 2, topY + 1);
  ctx.lineTo(x1 - 2, topY + 1);
  ctx.stroke();
}

function drawWeight(topY, h, halfPx) {
  const cx = sx(phys.weightX);
  ctx.fillStyle = '#4ea1ff';
  rr(cx - halfPx, topY - h, halfPx * 2, h, 3);
  ctx.fill();
  ctx.strokeStyle = '#2f74c4';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#0b0d10';
  ctx.font = 'bold 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  const wLabel = toDisplayW(state.weightLb).toFixed(1).replace(/\.0$/, '') + ' ' + weightSuffix();
  ctx.fillText(wLabel, cx, topY - h / 2 + 4);
}

function drawCM(topY, botY) {
  const cx = sx(phys.xCm);
  ctx.strokeStyle = 'rgba(255, 176, 32, 0.5)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(cx, topY - layout.weightHpx - 8);
  ctx.lineTo(cx, botY);
  ctx.stroke();
  ctx.setLineDash([]);
  // triangle marker below the shelf
  ctx.fillStyle = '#ffb020';
  ctx.beginPath();
  ctx.moveTo(cx - 7, botY + 4);
  ctx.lineTo(cx + 7, botY + 4);
  ctx.lineTo(cx, botY + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb020';
  ctx.font = '11px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(t('canvas.cm'), cx, botY + 26);
}

function drawForceArrow(xWorld, force, totalW, bottomY) {
  if (totalW <= 0) return;
  const x = sx(xWorld);
  const frac = clamp(force / totalW, 0, 1);
  const len = 8 + frac * 34;
  ctx.strokeStyle = '#37d67a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, bottomY - 4);
  ctx.lineTo(x, bottomY - 4 - len);
  ctx.stroke();
  ctx.fillStyle = '#37d67a';
  ctx.beginPath();
  ctx.moveTo(x - 5, bottomY - 4 - len + 6);
  ctx.lineTo(x + 5, bottomY - 4 - len + 6);
  ctx.lineTo(x, bottomY - 4 - len);
  ctx.closePath();
  ctx.fill();
}

function drawRuler(depthIn) {
  const baseY = layout.floorY + 4;   // floor line
  const depthDisplay = toDisplay(depthIn);
  const majorStep = 5;
  const labelStep = state.units === 'cm' ? 10 : 5;

  ctx.lineWidth = 1;
  ctx.fillStyle = '#7b8a9c';
  ctx.font = '10px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';

  const total = Math.floor(depthDisplay);
  for (let d = 0; d <= total; d++) {
    if (d > depthDisplay + 1e-6) break;
    const x = sx(fromDisplay(d));
    const major = d % majorStep === 0;
    const len = major ? 11 : 6;
    ctx.strokeStyle = major ? '#5a6b80' : '#3d4a5a';
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x, baseY - len);
    ctx.stroke();
    if (major && d % labelStep === 0) {
      ctx.fillText(String(d), x, baseY - len - 4);
    }
  }
}

// ---- Interaction (drag weight & front rail on the canvas) ---------------
let dragMode = null; // 'weight' | 'frontRail'

function hitTest(px, py) {
  const near = (a, b, d) => Math.abs(a - b) <= d;

  // Weight block (highest priority — drawn on top)
  if (state.weightLb > 0.01) {
    const wcx = sx(phys.weightX);
    const wcy = layout.shelfTopYpx - layout.weightHpx / 2;
    if (near(px, wcx, layout.weightHalfPx + 8) && near(py, wcy, layout.weightHpx / 2 + 8)) return 'weight';
  }

  // Front rail — grabbable along its visible length (above and below the shelf)
  const fx = sx(phys.frontX);
  if (near(px, fx, 16)) {
    const above = py >= 0 && py <= layout.shelfTopYpx + 6;
    const below = py >= layout.shelfBottomYpx - 6 && py <= layout.floorY + 24;
    if (above || below) return 'frontRail';
  }

  // Shelf top band (click anywhere on the shelf to place the weight)
  const bandTop = layout.shelfTopYpx - layout.weightHpx - 14;
  const bandBot = layout.shelfBottomYpx + 14;
  const inX = px >= layout.originX - 10 && px <= layout.originX + phys.depthIn * layout.pxPerInch + 10;
  if (inX && py >= bandTop && py <= bandBot) return 'weight';

  return null;
}

function worldXFromPointer(px) {
  return clamp((px - layout.originX) / layout.pxPerInch, 0, phys.depthIn);
}

function updateHoverCursor(px, py) {
  const grabbable = Math.abs(state.theta) <= 0.05 && hitTest(px, py);
  canvas.style.cursor = grabbable ? 'grab' : 'default';
}

canvas.addEventListener('pointerdown', (e) => {
  if (Math.abs(state.theta) > 0.05) return; // don't grab while tipping
  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left;
  const py = e.clientY - rect.top;
  const mode = hitTest(px, py);
  if (!mode) return;
  dragMode = mode;
  canvas.setPointerCapture(e.pointerId);
  canvas.style.cursor = 'grabbing';
  if (mode === 'weight') setWeightX(worldXFromPointer(px));
  else setFrontRail(px);
});

canvas.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left;
  const py = e.clientY - rect.top;
  if (dragMode) {
    if (dragMode === 'weight') setWeightX(worldXFromPointer(px));
    else setFrontRail(px);
    return;
  }
  updateHoverCursor(px, py);
});

canvas.addEventListener('pointerup', (e) => {
  dragMode = null;
  try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
  const rect = canvas.getBoundingClientRect();
  updateHoverCursor(e.clientX - rect.left, e.clientY - rect.top);
});

canvas.addEventListener('pointerleave', () => {
  if (!dragMode) canvas.style.cursor = 'default';
});

function setWeightX(xIn) {
  state.weightXIn = clamp(xIn, 0, phys.depthIn);
  els.weightx.value = toDisplay(state.weightXIn).toFixed(1);
}

function setFrontRail(px) {
  const frac = (px - layout.originX) / (phys.depthIn * layout.pxPerInch);
  const minFrac = (phys.backX + 0.3) / phys.depthIn;
  state.frontRailFrac = clamp(frac, minFrac, 1);
  els.front.value = (state.frontRailFrac * 100).toFixed(1);
}

// ---- Controls -----------------------------------------------------------
const els = {
  width: document.getElementById('s-width'),
  depth: document.getElementById('s-depth'),
  thick: document.getElementById('s-thick'),
  density: document.getElementById('s-density'),
  front: document.getElementById('s-front'),
  weight: document.getElementById('s-weight'),
  weightx: document.getElementById('s-weightx'),
  units: document.getElementById('s-units'),
  wunits: document.getElementById('s-wunits'),
  lang: document.getElementById('s-lang'),
};

const lengthSliders = [
  { el: els.width,   key: 'widthIn',     minIn: 6,    maxIn: 96,   stepIn: 0.5 },
  { el: els.depth,   key: 'depthIn',     minIn: 6,    maxIn: 48,   stepIn: 0.5 },
  { el: els.thick,   key: 'thicknessIn', minIn: 0.25, maxIn: 3,    stepIn: 0.05 },
  { el: els.weightx, key: 'weightXIn',   minIn: 0,    maxIn: null, stepIn: 0.1 },
];

function syncLengthSlider(s) {
  const maxIn = s.maxIn == null ? state.depthIn : s.maxIn;
  s.el.min = toDisplay(s.minIn);
  s.el.max = toDisplay(maxIn);
  s.el.step = toDisplay(s.stepIn);
  s.el.value = toDisplay(state[s.key]);
}
function syncLengthSliders() { lengthSliders.forEach(syncLengthSlider); }

els.width.addEventListener('input', () => { state.widthIn = fromDisplay(parseFloat(els.width.value)); });
els.depth.addEventListener('input', () => {
  state.depthIn = fromDisplay(parseFloat(els.depth.value));
  state.weightXIn = clamp(state.weightXIn, 0, state.depthIn);
  syncLengthSlider(lengthSliders[3]); // weight-position range tracks depth
});
els.thick.addEventListener('input', () => { state.thicknessIn = fromDisplay(parseFloat(els.thick.value)); });
els.weightx.addEventListener('input', () => { state.weightXIn = fromDisplay(parseFloat(els.weightx.value)); });
els.density.addEventListener('input', () => { state.density = fromDisplayD(parseFloat(els.density.value)); });
els.front.addEventListener('input', () => { state.frontRailFrac = parseFloat(els.front.value) / 100; });
els.weight.addEventListener('input', () => { state.weightLb = fromDisplayW(parseFloat(els.weight.value)); });
els.units.addEventListener('change', () => {
  state.units = els.units.value;
  syncLengthSliders();
});

const weightSliders = [
  { el: els.weight,  key: 'weightLb', minV: 0, maxV: 100, stepV: 0.5, toDisp: toDisplayW },
  { el: els.density, key: 'density',  minV: 5, maxV: 120, stepV: 1,   toDisp: toDisplayD },
];

function syncWeightSlider(s) {
  s.el.min = s.toDisp(s.minV);
  s.el.max = s.toDisp(s.maxV);
  s.el.step = s.toDisp(s.stepV);
  s.el.value = s.toDisp(state[s.key]);
}
function syncWeightSliders() { weightSliders.forEach(syncWeightSlider); }

els.wunits.addEventListener('change', () => {
  state.weightUnits = els.wunits.value;
  syncWeightSliders();
});

els.lang.addEventListener('change', () => {
  state.lang = els.lang.value;
  applyLanguage();
});

document.getElementById('reset').addEventListener('click', () => {
  Object.assign(state, DEFAULTS);
  els.front.value = (state.frontRailFrac * 100).toFixed(1);
  syncLengthSliders();
  syncWeightSliders();
});

const copyBtn = document.getElementById('copy-link');
copyBtn.addEventListener('click', () => {
  copyText(shareURL()).then(() => {
    copyBtn.textContent = t('actions.copied');
    setTimeout(() => { copyBtn.textContent = t('actions.copy'); }, 1500);
  });
});

// ---- Readouts -----------------------------------------------------------
const fmt1 = (n) => n.toFixed(1);
const fmt2 = (n) => n.toFixed(2);

function updateReadouts() {
  document.getElementById('v-width').textContent = fmtLen(state.widthIn);
  document.getElementById('v-depth').textContent = fmtLen(state.depthIn);
  document.getElementById('v-thick').textContent = fmtLen(state.thicknessIn, 2);
  document.getElementById('v-density').textContent = fmtD(state.density);
  document.getElementById('v-front').textContent = (state.frontRailFrac * 100).toFixed(0) + '% \u00B7 ' + fmtLen(phys.frontX);
  document.getElementById('v-weight').textContent = fmtW(state.weightLb, 1);
  document.getElementById('v-weightx').textContent = fmtLen(phys.weightX);

  document.getElementById('out-shelf-w').textContent = fmtW(phys.shelfW);
  document.getElementById('out-volume').textContent = fmt2(phys.volumeFt3) + ' ft\u00B3';
  document.getElementById('out-total-w').textContent = fmtW(phys.totalW);
  document.getElementById('out-cm').textContent = fmtLen(phys.xCm);
  document.getElementById('out-back').textContent = fmtLen(phys.backX);
  document.getElementById('out-front').textContent = fmtLen(phys.frontX);

  const nBackEl = document.getElementById('out-n-back');
  const nFrontEl = document.getElementById('out-n-front');
  nBackEl.textContent = fmtW(phys.nBack);
  nFrontEl.textContent = fmtW(phys.nFront);
  nBackEl.style.color = phys.nBack < -0.01 ? 'var(--red)' : '';
  nFrontEl.style.color = phys.nFront < -0.01 ? 'var(--red)' : '';

  document.getElementById('out-tip-fwd').textContent = phys.tipFwd == null ? '\u2014' : fmtLen(phys.tipFwd);
  document.getElementById('out-tip-bwd').textContent = phys.tipBwd == null ? '\u2014' : fmtLen(phys.tipBwd);

  const badge = document.getElementById('status');
  const st = stability();
  if (st === 'stable') {
    badge.textContent = t('status.stable');
    badge.className = 'badge stable';
  } else if (st === 'forward') {
    badge.textContent = Math.abs(state.theta) > MAX_TIP_ANGLE * 0.9 ? t('status.fallen') : t('status.tippingForward');
    badge.className = 'badge forward';
  } else {
    badge.textContent = Math.abs(state.theta) > MAX_TIP_ANGLE * 0.9 ? t('status.fallen') : t('status.tippingBackward');
    badge.className = 'badge backward';
  }

  updateFormula();
}

function updateFormula() {
  const live = document.getElementById('eq-live');
  const nul = document.getElementById('eq-null');
  if (phys.tipFwdRaw == null) {
    live.style.display = 'none';
    nul.style.display = '';
    return;
  }
  live.style.display = '';
  nul.style.display = 'none';

  const fmtNum = (inches) => toDisplay(inches).toFixed(1);
  document.getElementById('eqn-xf').textContent = fmtNum(phys.frontX);
  document.getElementById('eqn-ws').textContent = toDisplayW(phys.shelfW).toFixed(1);
  document.getElementById('eqn-ww').textContent = toDisplayW(state.weightLb).toFixed(1);
  document.getElementById('eqn-xf2').textContent = fmtNum(phys.frontX);
  document.getElementById('eqn-halfd').textContent = fmtNum(phys.depthIn / 2);

  const res = document.getElementById('eqn-result');
  const raw = phys.tipFwdRaw;
  const suff = ' ' + unitSuffix();
  if (raw > phys.depthIn + 1e-3) {
    res.textContent = fmtNum(raw) + suff + ' \u2192 ' + t('formula.safeAnywhere');
    res.className = 'result ok';
  } else if (raw < -1e-3) {
    res.textContent = fmtNum(raw) + suff + ' \u2192 ' + t('formula.alreadyTips');
    res.className = 'result warn';
  } else {
    res.textContent = fmtNum(raw) + suff;
    res.className = 'result ok';
  }
}

// ---- Main loop ----------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  update(dt);
  resize();
  draw();
  updateReadouts();
  syncURL();
  requestAnimationFrame(frame);
}

// ---- Helpers ------------------------------------------------------------
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// ---- URL persistence ----------------------------------------------------
// State is stored in canonical units (inches, lb, lb/ft^3) so shared links
// are independent of whatever display units the sharer happened to use.
function serializeState() {
  const p = new URLSearchParams();
  const r = (n) => Math.round(n * 1000) / 1000;
  p.set('width', r(state.widthIn));
  p.set('depth', r(state.depthIn));
  p.set('thick', r(state.thicknessIn));
  p.set('density', r(state.density));
  p.set('front', r(state.frontRailFrac));
  p.set('weight', r(state.weightLb));
  p.set('weightx', r(state.weightXIn));
  p.set('units', state.units);
  p.set('wunits', state.weightUnits);
  p.set('lang', state.lang);
  return p.toString();
}

function loadStateFromURL() {
  const p = new URLSearchParams(location.search);
  const get = (k, lo, hi) => {
    const v = parseFloat(p.get(k));
    return isFinite(v) ? clamp(v, lo, hi) : null;
  };
  state.widthIn = get('width', 6, 96) ?? state.widthIn;
  state.depthIn = get('depth', 6, 48) ?? state.depthIn;
  state.thicknessIn = get('thick', 0.25, 3) ?? state.thicknessIn;
  state.density = get('density', 5, 120) ?? state.density;
  state.frontRailFrac = get('front', 0, 1) ?? state.frontRailFrac;
  state.weightLb = get('weight', 0, 100) ?? state.weightLb;
  state.weightXIn = get('weightx', 0, state.depthIn) ?? state.weightXIn;
  if (p.get('units') === 'cm') state.units = 'cm';
  if (p.get('wunits') === 'kg') state.weightUnits = 'kg';
  if (p.get('lang') === 'zh') state.lang = 'zh';
}

let lastQuery = null;
function syncURL() {
  const qs = serializeState();
  if (qs === lastQuery) return;
  lastQuery = qs;
  try {
    const url = new URL(location.href);
    url.search = qs ? '?' + qs : '';
    history.replaceState(null, '', url.href);
  } catch (_) {}
}

function shareURL() {
  const qs = serializeState();
  const url = new URL(location.href);
  url.search = qs ? '?' + qs : '';
  return url.href;
}

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).catch(() => legacyCopy(text));
  }
  return Promise.resolve(legacyCopy(text));
}

function legacyCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try { document.execCommand('copy'); } catch (_) {}
  document.body.removeChild(ta);
}

// ---- Boot ---------------------------------------------------------------
loadStateFromURL();
els.lang.value = state.lang;
els.units.value = state.units;
els.wunits.value = state.weightUnits;
els.front.value = (state.frontRailFrac * 100).toFixed(1);
syncLengthSliders();
syncWeightSliders();
applyLanguage();
computePhysics();
updateFormula();
resize();
requestAnimationFrame(frame);
