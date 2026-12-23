// All lettering in the city is painted onto one shared canvas texture.
import * as THREE from 'three';
import { bend } from './bend.js';
import { PATYA, ZONES } from './config.js';

const SHOPS = [
  ['अमृततुल्य चहा', '#b3261e', '#fff'], ['पुणेरी मिसळ', '#ffb400', '#7a1500'], ['Vada Pav Point', '#1d7d45', '#fff'],
  ['श्री मेडिकल', '#fff', '#c4161c'], ['Xerox & Typing', '#12509e', '#ffe14d'], ['Mobile Repair', '#0c0c0c', '#5cf0ff'],
  ['MPSC Classes', '#f5e9c8', '#8a1212'], ['Sai Bakery', '#7a3d14', '#ffe5b0'], ['साडी सेंटर', '#9c1256', '#ffd9ec'],
  ['Cycle Mart', '#e4e4e4', '#1a4fa0'], ['Juice Center', '#f26a1b', '#fff'], ['किराणा भांडार', '#0f6b52', '#ffeaa0'],
];
const CAFES = [['Cafe Two Tables', '#20443a', '#f7e4bc'], ['Bun Maska & Co', '#f7e4bc', '#7b2d12'], ['Filter Kaapi', '#4a2412', '#ffd48a'], ['Momo Junction', '#d9331f', '#fff'], ['Book Corner', '#223a6b', '#ffe9b8']];
const OFFICES = ['Udya Karu Technologies', 'BugFix Infotech', 'Standup Systems', 'Jugaad Labs', 'Ping Me Softwares'];

export const rects = {};
export let signMat;

export async function paintSigns() {
  try { await Promise.all(['800 40px "Baloo 2"'].flatMap((f) => [document.fonts.load(f, 'Pune'), document.fonts.load(f, 'पुणे'), document.fonts.load(f, '₹')])); } catch { /* fall back to system fonts */ }
  const W = 2048, H = 3072, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'); x.fillStyle = '#888'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle';
  let cx = 0, cy = 0, rowH = 0;
  const cell = (key, w, h, paint) => {
    if (cx + w > W) { cx = 0; cy += rowH + 4; rowH = 0; }
    x.save(); x.translate(cx, cy); x.beginPath(); x.rect(0, 0, w, h); x.clip(); paint(w, h); x.restore();
    rects[key] = [(cx + 1) / W, 1 - (cy + h - 1) / H, (cx + w - 1) / W, 1 - (cy + 1) / H];
    cx += w + 4; rowH = Math.max(rowH, h);
  };
  const text = (t, px, X, Y, max, color) => {
    let f = px; do { x.font = `800 ${f}px "Baloo 2","Noto Sans Devanagari",sans-serif`; f -= 2; } while (x.measureText(t).width > max && f > 8);
    x.fillStyle = color; x.fillText(t, X, Y + px * .06);
  };
  const board = (key, t, bg, fg, w = 500, h = 110) => cell(key, w, h, () => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 5; x.strokeRect(7, 7, w - 14, h - 14); text(t, h * .62, w / 2, h / 2, w - 44, fg);
  });
  PATYA.forEach((p, i) => cell('patya' + i, 672, 300, (w, h) => {
    x.fillStyle = '#ffd23f'; x.fillRect(0, 0, w, h); x.strokeStyle = '#17120d'; x.lineWidth = 12; x.strokeRect(10, 10, w - 20, h - 20);
    text(p.mr[0], 84, w / 2, 106, w - 70, '#17120d'); text(p.mr[1], 84, w / 2, 204, w - 70, '#b3180c');
  }));
  SHOPS.forEach((s, i) => board('shop' + i, ...s)); CAFES.forEach((s, i) => board('cafe' + i, ...s));
  OFFICES.forEach((t, i) => board('office' + i, t, '#0e2a3c', '#e9fbff', 660, 110));
  ZONES.forEach((z, i) => cell('zone' + i, 660, 200, (w, h) => {
    x.fillStyle = '#0f6b3c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 7; x.strokeRect(9, 9, w - 18, h - 18);
    text(z.mr, 78, w / 2, 70, w - 60, '#fff'); text(z.name, 60, w / 2, 145, w - 60, '#fff');
  }));
  cell('rick', 560, 120, (w, h) => { x.fillStyle = '#17120d'; x.fillRect(0, 0, w, h); text('आई-बाबांचा आशीर्वाद', 74, w / 2, h / 2, w - 30, '#ffc21a'); });
  cell('horn', 560, 120, (w, h) => { x.fillStyle = '#d9331f'; x.fillRect(0, 0, w, h); text('HORN OK PLEASE', 74, w / 2, h / 2, w - 30, '#ffe14d'); });
  cell('plate', 260, 80, (w, h) => { x.fillStyle = '#ffd23f'; x.fillRect(0, 0, w, h); text('MH 12 PUNE', 50, w / 2, h / 2, w - 20, '#111'); });
  cell('bus', 560, 120, (w, h) => { x.fillStyle = '#17120d'; x.fillRect(0, 0, w, h); text('स्वारगेट - हिंजवडी', 74, w / 2, h / 2, w - 30, '#ffa51f'); });
  cell('water', 560, 120, (w, h) => { x.fillStyle = '#eef6ff'; x.fillRect(0, 0, w, h); text('पिण्याचे पाणी', 78, w / 2, h / 2, w - 30, '#12509e'); });
  cell('itpark', 900, 150, (w, h) => { x.fillStyle = '#0e2a3c'; x.fillRect(0, 0, w, h); text('HINJEWADI IT PARK', 104, w / 2, h / 2, w - 40, '#ffffff'); });
  cell('stand', 660, 120, (w, h) => { x.fillStyle = '#b3180c'; x.fillRect(0, 0, w, h); text('स्वारगेट बस स्थानक', 80, w / 2, h / 2, w - 40, '#fff'); });
  cell('slow', 400, 150, (w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d9331f'; x.lineWidth = 14; x.strokeRect(8, 8, w - 16, h - 16); text('गतिरोधक', 84, w / 2, h / 2, w - 50, '#17120d'); });
  if (cy + rowH > H) console.warn('sign sheet is full');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  signMat = bend(new THREE.MeshLambertMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .28, side: THREE.DoubleSide }));
}
export const COUNTS = { shop: SHOPS.length, cafe: CAFES.length, office: OFFICES.length };
