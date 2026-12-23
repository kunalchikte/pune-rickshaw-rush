// Draws the fare receipt people can screenshot and share.
const row = { win: ['MEETING JOINED', '#1f8a4c'], late: ['MEETING MISSED', '#c4281a'], quit: ['PASSENGER LEFT', '#c4281a'] };
export function verdict(g) {
  if (g.result === 'quit') return 'Passenger booked a cab. From inside your rickshaw.';
  if (g.result === 'late') return g.p.s > 1500 ? 'So close. Please say "sorry, traffic" on the call.' : 'This could have been an email.';
  if (g.crashes === 0 && g.potholesHit === 0) return 'Not one scratch. Are you sure this was Pune?';
  if (g.time > 25) return 'Faster than the metro. Slower than office gossip.';
  if (g.crashes > 6) return 'On time. In several pieces.';
  if (g.chais >= 6) return 'Powered entirely by cutting chai.';
  return 'Reached. The meeting was cancelled.';
}
export function drawReceipt(g, best) {
  const W = 900, H = 1200, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  const F = (px) => { x.font = `800 ${px}px "Baloo 2","Noto Sans Devanagari",sans-serif`; };
  x.fillStyle = '#fff6df'; x.beginPath(); x.moveTo(30, 20); x.lineTo(870, 20); x.lineTo(870, 1160); for (let i = 0; i < 28; i++) x.lineTo(870 - (i + .5) * 30, i % 2 ? 1160 : 1184), x.lineTo(870 - (i + 1) * 30, i % 2 ? 1160 : 1184); x.lineTo(30, 1160); x.closePath(); x.fill();
  x.save(); x.clip(); x.fillStyle = '#ffc21a'; x.fillRect(0, 0, W, 214); x.fillStyle = '#17120d'; x.fillRect(0, 196, W, 18); for (let i = 0; i < 32; i++) { x.fillStyle = i % 2 ? '#fff6df' : '#17120d'; x.fillRect(i * 30, 196, 30, 18); } x.restore();
  x.textAlign = 'center'; x.fillStyle = '#17120d'; F(72); x.fillText('Pune Rickshaw Rush', W / 2, 108, 780); F(36); x.fillText('स्वारगेट ते हिंजवडी', W / 2, 165);
  x.fillStyle = '#17120d'; F(34); x.fillText('Total fare', W / 2, 276); F(176); x.fillText('₹' + g.endFare, W / 2, 428);
  const L = [['Time left', g.result === 'win' ? Math.round(g.time) + ' s' : '0 s'], ['Close cuts', String(g.near)], ['Cutting chai', String(g.chais)], ['Crashes', String(g.crashes)], ['Potholes met', String(g.potholesHit)], ['Passenger mood', Math.round(g.mood) + '%']];
  L.forEach(([a, b], i) => { const y = 512 + i * 62; F(38); x.textAlign = 'left'; x.fillStyle = '#6a5a45'; x.fillText(a, 100, y); x.textAlign = 'right'; x.fillStyle = '#17120d'; F(44); x.fillText(b, 800, y); x.fillStyle = '#dccfae'; x.fillRect(100, y + 16, 700, 3); });
  const [s, c] = row[g.result]; x.save(); x.translate(W / 2, 936); x.rotate(-.045); F(64); x.textAlign = 'center'; x.fillStyle = c; x.strokeStyle = c; x.lineWidth = 9; const w = x.measureText(s).width + 64; x.strokeRect(-w / 2, -56, w, 88); x.fillText(s, 0, 11); x.restore();
  x.textAlign = 'center'; x.fillStyle = '#17120d'; F(35); wrap(x, verdict(g), W / 2, 1042, 720, 44); x.fillStyle = '#6a5a45'; F(28); x.fillText(`@kunal.decodes   Best ₹${best}`, W / 2, 1138);
  return cv;
}
function wrap(x, t, cx, y, max, lh) { let line = ''; const out = []; for (const w of t.split(' ')) { if (x.measureText(line + w).width > max) { out.push(line); line = ''; } line += w + ' '; } out.push(line); out.forEach((l, i) => x.fillText(l.trim(), cx, y + i * lh)); }
