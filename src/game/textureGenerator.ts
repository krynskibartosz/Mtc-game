import Phaser from 'phaser';

/**
 * Generates crisp 2x high-craft illustrated sprites into Phaser's texture cache.
 * Zero emojis — every piece, bonus, obstacle, garden slot state/variant, character,
 * and wildlife token is painted with warm outlines, gradients, highlights, and shadows.
 */
export function ensureGameTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('piece_leaf')) return;

  const make = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) => {
    if (scene.textures.exists(key)) return;
    const tex = scene.textures.createCanvas(key, w, h);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    draw(ctx, w, h);
    tex.refresh();
  };

  // === 1. FIVE NORMAL MATCH-3 PIECES (128x128) ===

  // Green Leaf
  make('piece_leaf', 128, 128, (ctx) => {
    ctx.save();
    // Contact shadow
    ctx.fillStyle = 'rgba(30, 50, 20, 0.22)';
    ctx.beginPath();
    ctx.ellipse(66, 108, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stem
    ctx.strokeStyle = '#1D5432';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(30, 98);
    ctx.quadraticCurveTo(46, 86, 54, 78);
    ctx.stroke();

    // Leaf body
    const grad = ctx.createLinearGradient(28, 22, 100, 100);
    grad.addColorStop(0, '#A7DC5A');
    grad.addColorStop(0.55, '#64AE3B');
    grad.addColorStop(1, '#246A43');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#19492C';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(34, 92);
    ctx.bezierCurveTo(22, 46, 62, 14, 102, 22);
    ctx.bezierCurveTo(106, 66, 78, 106, 34, 92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central vein & side veins
    ctx.strokeStyle = 'rgba(235, 255, 205, 0.75)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(39, 87);
    ctx.quadraticCurveTo(64, 60, 92, 31);
    ctx.moveTo(56, 71);
    ctx.lineTo(52, 48);
    ctx.moveTo(70, 56);
    ctx.lineTo(68, 36);
    ctx.moveTo(64, 65);
    ctx.lineTo(84, 66);
    ctx.stroke();

    // Glossy specular dot
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(54, 42, 12, 5, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Red Berry (raspberry cluster silhouette)
  make('piece_berry', 128, 128, (ctx) => {
    ctx.save();
    ctx.fillStyle = 'rgba(60, 16, 16, 0.22)';
    ctx.beginPath();
    ctx.ellipse(64, 110, 32, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Drupelets
    const drupes: Array<[number, number, number]> = [
      [48, 52, 17], [80, 52, 17], [64, 46, 17],
      [40, 70, 16], [88, 70, 16], [56, 68, 17], [72, 68, 17],
      [48, 86, 15], [80, 86, 15], [64, 92, 16],
    ];
    for (const [x, y, r] of drupes) {
      const g = ctx.createRadialGradient(x - 5, y - 5, 2, x, y, r);
      g.addColorStop(0, '#FF8C7A');
      g.addColorStop(0.45, '#E43D3D');
      g.addColorStop(1, '#961923');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#681018';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 235, 230, 0.65)';
      ctx.beginPath();
      ctx.arc(x - 4, y - 5, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
    }

    // Green crown leaves on top
    ctx.fillStyle = '#5CA83A';
    ctx.strokeStyle = '#1D522D';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(64, 38);
    ctx.quadraticCurveTo(42, 20, 34, 36);
    ctx.quadraticCurveTo(50, 40, 64, 42);
    ctx.quadraticCurveTo(78, 40, 94, 36);
    ctx.quadraticCurveTo(86, 20, 64, 38);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // Blue Water Drop
  make('piece_drop', 128, 128, (ctx) => {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 56, 72, 0.22)';
    ctx.beginPath();
    ctx.ellipse(64, 110, 30, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createRadialGradient(50, 54, 8, 64, 72, 48);
    grad.addColorStop(0, '#B5F3FF');
    grad.addColorStop(0.4, '#4AB6D6');
    grad.addColorStop(1, '#1E6E96');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#124663';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, 18);
    ctx.bezierCurveTo(96, 56, 102, 82, 92, 98);
    ctx.bezierCurveTo(80, 112, 48, 112, 36, 98);
    ctx.bezierCurveTo(26, 82, 32, 56, 64, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner bright reflection arc
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(49, 64, 7, 15, 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(54, 44, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Purple 5-Petal Flower
  make('piece_flower', 128, 128, (ctx) => {
    ctx.save();
    ctx.fillStyle = 'rgba(55, 22, 70, 0.22)';
    ctx.beginPath();
    ctx.ellipse(64, 110, 32, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const cx = 64;
    const cy = 64;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * 26;
      const py = cy + Math.sin(a) * 26;
      const g = ctx.createRadialGradient(px - 4, py - 4, 3, px, py, 24);
      g.addColorStop(0, '#E3A8FF');
      g.addColorStop(0.55, '#9F53DB');
      g.addColorStop(1, '#632896');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#43176B';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(px, py, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Golden center
    const cg = ctx.createRadialGradient(60, 60, 2, 64, 64, 17);
    cg.addColorStop(0, '#FFF5A8');
    cg.addColorStop(0.6, '#F4BB42');
    cg.addColorStop(1, '#C57B14');
    ctx.fillStyle = cg;
    ctx.strokeStyle = '#6E4108';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // Golden Seed / Hazelnut-Acorn Twin
  make('piece_seed', 128, 128, (ctx) => {
    ctx.save();
    ctx.fillStyle = 'rgba(65, 42, 10, 0.22)';
    ctx.beginPath();
    ctx.ellipse(64, 110, 32, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawGrain = (x: number, y: number, rot: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      const g = ctx.createLinearGradient(-16, -28, 18, 28);
      g.addColorStop(0, '#FFF09E');
      g.addColorStop(0.45, '#F4BB42');
      g.addColorStop(1, '#BD7A18');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#6C420B';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 19, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(120, 72, 12, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.quadraticCurveTo(5, 0, 0, 24);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 235, 0.65)';
      ctx.beginPath();
      ctx.ellipse(-6, -12, 4, 9, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    drawGrain(50, 68, -0.35);
    drawGrain(78, 60, 0.35);
    ctx.restore();
  });

  // === 2. FOUR AREA BONUSES + MULTICOLOR SPHERE (128x128) ===

  // Éclat (r=1, golden sunlit starburst)
  make('bonus_eclat', 128, 128, (ctx) => {
    ctx.save();
    const glow = ctx.createRadialGradient(64, 64, 12, 64, 64, 58);
    glow.addColorStop(0, '#FFF8C4');
    glow.addColorStop(0.6, '#F4BB42');
    glow.addColorStop(1, 'rgba(237, 118, 92, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFE478';
    ctx.strokeStyle = '#8F4D0E';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 === 0 ? 46 : 26;
      const a = (i * Math.PI) / 8;
      const x = 64 + Math.cos(a) * r;
      const y = 64 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(64, 64, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Bourrasque (r=2, cyan-turquoise glowing breeze swirl matching reference triptych!)
  make('bonus_bourrasque', 128, 128, (ctx) => {
    ctx.save();
    const glow = ctx.createRadialGradient(64, 64, 10, 64, 64, 58);
    glow.addColorStop(0, '#E6FFFF');
    glow.addColorStop(0.55, '#5CAEB4');
    glow.addColorStop(1, 'rgba(92, 174, 180, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();

    const orb = ctx.createRadialGradient(54, 50, 6, 64, 64, 42);
    orb.addColorStop(0, '#C7F9FF');
    orb.addColorStop(0.6, '#48A9B5');
    orb.addColorStop(1, '#1E6673');
    ctx.fillStyle = orb;
    ctx.strokeStyle = '#F4BB42';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(64, 64, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp wind ribbons
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(38, 54);
    ctx.bezierCurveTo(56, 44, 72, 44, 84, 52);
    ctx.arc(82, 46, 6, Math.PI * 0.4, -Math.PI * 0.9, true);
    ctx.moveTo(34, 68);
    ctx.bezierCurveTo(58, 62, 78, 64, 92, 68);
    ctx.moveTo(44, 80);
    ctx.bezierCurveTo(60, 76, 74, 78, 82, 84);
    ctx.stroke();
    ctx.restore();
  });

  // Tourbillon (r=3, coral-gold spiral blossom)
  make('bonus_tourbillon', 128, 128, (ctx) => {
    ctx.save();
    const orb = ctx.createRadialGradient(56, 52, 8, 64, 64, 46);
    orb.addColorStop(0, '#FFF1C2');
    orb.addColorStop(0.55, '#ED765C');
    orb.addColorStop(1, '#9E2B1E');
    ctx.fillStyle = orb;
    ctx.strokeStyle = '#FFF1D0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(64, 64, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FFE37D';
    ctx.lineWidth = 6;
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(64, 64);
      ctx.rotate((i * Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.arc(14, 0, 18, 0, Math.PI * 1.25);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(64, 64, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Tempête (r=4, grand emerald & gold nature storm emblem)
  make('bonus_tempete', 128, 128, (ctx) => {
    ctx.save();
    const g = ctx.createRadialGradient(64, 64, 12, 64, 64, 54);
    g.addColorStop(0, '#FFF9D6');
    g.addColorStop(0.5, '#87BA48');
    g.addColorStop(1, '#1E5B3A');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#F4BB42';
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const r = i % 2 === 0 ? 52 : 38;
      const a = (i * Math.PI) / 6;
      const x = 64 + Math.cos(a) * r;
      const y = 64 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner lightning-leaf crest
    ctx.fillStyle = '#FFF6C8';
    ctx.strokeStyle = '#73440A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(72, 28);
    ctx.lineTo(44, 68);
    ctx.lineTo(64, 68);
    ctx.lineTo(54, 100);
    ctx.lineTo(86, 58);
    ctx.lineTo(66, 58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // Floraison multicolore (Rainbow Sphere)
  make('bonus_sphere', 128, 128, (ctx) => {
    ctx.save();
    const aura = ctx.createRadialGradient(64, 64, 14, 64, 64, 58);
    aura.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    aura.addColorStop(0.65, 'rgba(244, 187, 66, 0.45)');
    aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();

    const petalColors = ['#87BA48', '#ED765C', '#5CAEB4', '#A85CE0', '#F4BB42'];
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.fillStyle = petalColors[i];
      ctx.strokeStyle = '#4B3018';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(64 + Math.cos(a) * 23, 64 + Math.sin(a) * 23, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const core = ctx.createRadialGradient(58, 56, 3, 64, 64, 22);
    core.addColorStop(0, '#FFFFFF');
    core.addColorStop(0.6, '#FFF1B8');
    core.addColorStop(1, '#F4BB42');
    ctx.fillStyle = core;
    ctx.strokeStyle = '#73440A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(64, 64, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // === 3. OBSTACLES & MISSION CAPSULE (128x128) ===

  // 1-Layer Crate
  make('crate_1', 128, 128, (ctx) => {
    ctx.save();
    ctx.fillStyle = '#C68846';
    ctx.strokeStyle = '#6B421F';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(12, 12, 104, 104, 14);
    ctx.fill();
    ctx.stroke();

    // Inner recessed planks
    ctx.fillStyle = '#A86B32';
    ctx.fillRect(24, 24, 80, 80);
    ctx.strokeStyle = '#6B421F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(24, 50);
    ctx.lineTo(104, 50);
    ctx.moveTo(24, 78);
    ctx.lineTo(104, 78);
    ctx.stroke();

    // Diagonal brace
    ctx.fillStyle = '#D79B58';
    ctx.strokeStyle = '#6B421F';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(24, 92);
    ctx.lineTo(92, 24);
    ctx.lineTo(104, 36);
    ctx.lineTo(36, 104);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Corner nails
    ctx.fillStyle = '#4B311A';
    for (const [nx, ny] of [[20, 20], [108, 20], [20, 108], [108, 108]]) {
      ctx.beginPath();
      ctx.arc(nx, ny, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // 2-Layer Reinforced Crate (iron bands + darker hardwood)
  make('crate_2', 128, 128, (ctx) => {
    ctx.save();
    ctx.fillStyle = '#9E622C';
    ctx.strokeStyle = '#4C2A10';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(10, 10, 108, 108, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#7E4B20';
    ctx.fillRect(24, 24, 80, 80);

    // Cross X planks
    ctx.fillStyle = '#BA7C3E';
    ctx.strokeStyle = '#4C2A10';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(24, 92);
    ctx.lineTo(92, 24);
    ctx.lineTo(104, 36);
    ctx.lineTo(36, 104);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(36, 24);
    ctx.lineTo(104, 92);
    ctx.lineTo(92, 104);
    ctx.lineTo(24, 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Metal corner brackets & central rivet plate
    ctx.fillStyle = '#6C7A82';
    ctx.strokeStyle = '#2F3A40';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(48, 48, 32, 32, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F4BB42';
    ctx.beginPath();
    ctx.arc(64, 64, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Rope Overlay
  make('rope_overlay', 128, 128, (ctx) => {
    ctx.save();
    const drawCord = (x1: number, y1: number, x2: number, y2: number) => {
      ctx.strokeStyle = '#5B3A18';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = '#E1BA7A';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = '#9C6D32';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    drawCord(18, 22, 110, 106);
    drawCord(110, 22, 18, 106);
    // Center knot
    ctx.fillStyle = '#D9AF6B';
    ctx.strokeStyle = '#5B3A18';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(64, 64, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // Seed Capsule (Mission Item to drop to bottom exits)
  make('piece_capsule', 128, 128, (ctx) => {
    ctx.save();
    const aura = ctx.createRadialGradient(64, 64, 8, 64, 64, 52);
    aura.addColorStop(0, 'rgba(244, 187, 66, 0.55)');
    aura.addColorStop(1, 'rgba(244, 187, 66, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(64, 64, 52, 0, Math.PI * 2);
    ctx.fill();

    // Little leaf wings
    ctx.fillStyle = '#87BA48';
    ctx.strokeStyle = '#245836';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(36, 44, 20, 10, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(92, 44, 20, 10, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Golden pod
    const g = ctx.createLinearGradient(42, 34, 86, 104);
    g.addColorStop(0, '#FFF4B8');
    g.addColorStop(0.5, '#F4BB42');
    g.addColorStop(1, '#A56B35');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#5B3510';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(64, 72, 26, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cap band
    ctx.fillStyle = '#7D4E22';
    ctx.beginPath();
    ctx.ellipse(64, 46, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Small sprout heart mark
    ctx.fillStyle = '#FFFCE8';
    ctx.beginPath();
    ctx.arc(58, 68, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // === 4. GARDEN PINS, CHARACTERS & INTERACTIVE SLOTS ===

  // Golden Star Task Pin
  make('pin_task', 84, 96, (ctx) => {
    ctx.save();
    ctx.fillStyle = 'rgba(30, 20, 5, 0.28)';
    ctx.beginPath();
    ctx.ellipse(42, 88, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createLinearGradient(42, 6, 42, 82);
    g.addColorStop(0, '#FFF4B2');
    g.addColorStop(0.55, '#F4BB42');
    g.addColorStop(1, '#C98218');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#6B421F';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(42, 84);
    ctx.bezierCurveTo(18, 60, 12, 46, 12, 34);
    ctx.arc(42, 34, 30, Math.PI, 0, false);
    ctx.bezierCurveTo(72, 46, 66, 60, 42, 84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Star inside
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#8F5612';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 17 : 8;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const x = 42 + Math.cos(a) * r;
      const y = 34 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // Species Observation Pin (turquoise binocular badge)
  make('pin_species', 76, 86, (ctx) => {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 45, 50, 0.28)';
    ctx.beginPath();
    ctx.ellipse(38, 79, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createLinearGradient(38, 6, 38, 74);
    g.addColorStop(0, '#A8ECEF');
    g.addColorStop(0.55, '#5CAEB4');
    g.addColorStop(1, '#2B6E75');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#19454A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(38, 76);
    ctx.bezierCurveTo(18, 56, 12, 44, 12, 32);
    ctx.arc(38, 32, 26, Math.PI, 0, false);
    ctx.bezierCurveTo(64, 44, 58, 56, 38, 76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Stylized binoculars icon
    ctx.fillStyle = '#FFF7E4';
    ctx.strokeStyle = '#19454A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(29, 34, 8, 0, Math.PI * 2);
    ctx.arc(47, 34, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2B6E75';
    ctx.beginPath();
    ctx.arc(29, 34, 3.5, 0, Math.PI * 2);
    ctx.arc(47, 34, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Lina Garden Sprite (compact full-body overhead casual character)
  make('char_lina', 96, 128, (ctx) => {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 35, 15, 0.3)';
    ctx.beginPath();
    ctx.ellipse(48, 118, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots
    ctx.fillStyle = '#6B421F';
    ctx.strokeStyle = '#3A2210';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(33, 102, 13, 16, 5);
    ctx.roundRect(50, 102, 13, 16, 5);
    ctx.fill();
    ctx.stroke();

    // Teal overalls
    ctx.fillStyle = '#3A8076';
    ctx.strokeStyle = '#1F4B45';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(30, 62, 36, 44, 10);
    ctx.fill();
    ctx.stroke();

    // Cream sleeves
    ctx.fillStyle = '#FFF1D0';
    ctx.beginPath();
    ctx.ellipse(27, 70, 8, 13, 0.3, 0, Math.PI * 2);
    ctx.ellipse(69, 70, 8, 13, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Notebook in hand
    ctx.fillStyle = '#C99658';
    ctx.strokeStyle = '#5A3818';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(54, 70, 16, 20, 3);
    ctx.fill();
    ctx.stroke();

    // Curly hair back
    ctx.fillStyle = '#6E3B20';
    ctx.strokeStyle = '#3B1E0E';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(48, 36, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Face
    ctx.fillStyle = '#F7CAA8';
    ctx.beginPath();
    ctx.arc(48, 41, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Headband
    ctx.strokeStyle = '#4B8E9B';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(48, 37, 16, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Eyes & smile
    ctx.fillStyle = '#3B2416';
    ctx.beginPath();
    ctx.arc(42, 40, 2.3, 0, Math.PI * 2);
    ctx.arc(54, 40, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8F4635';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(48, 44, 5, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.restore();
  });

  // Noé Garden Sprite (beekeeper)
  make('char_noe', 96, 128, (ctx) => {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 35, 15, 0.3)';
    ctx.beginPath();
    ctx.ellipse(48, 118, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots & pants
    ctx.fillStyle = '#5E4B32';
    ctx.strokeStyle = '#302415';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(33, 94, 13, 24, 5);
    ctx.roundRect(50, 94, 13, 24, 5);
    ctx.fill();
    ctx.stroke();

    // Cream linen beekeeping smock
    ctx.fillStyle = '#F9F0D6';
    ctx.strokeStyle = '#6B5233';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(28, 58, 40, 42, 11);
    ctx.fill();
    ctx.stroke();

    // Straw hat behind neck
    ctx.fillStyle = '#E5BE67';
    ctx.strokeStyle = '#8A6320';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(48, 50, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair & face
    ctx.fillStyle = '#8C4E27';
    ctx.strokeStyle = '#4A2610';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(48, 34, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F2C19E';
    ctx.beginPath();
    ctx.arc(48, 40, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Beard
    ctx.fillStyle = '#8C4E27';
    ctx.beginPath();
    ctx.arc(48, 44, 13, 0.15, Math.PI - 0.15);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#3B2416';
    ctx.beginPath();
    ctx.arc(42, 38, 2.2, 0, Math.PI * 2);
    ctx.arc(54, 38, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // === 5. GARDEN SLOTS: BEFORE / AFTER & 3 VARIANTS FOR CUSTOMIZABLE SLOTS ===

  // J01: Passage before (overgrown brambles & broken fence posts) / after (inviting gate & daisy border)
  make('slot_passage_before', 160, 130, (ctx) => {
    ctx.fillStyle = 'rgba(25, 35, 15, 0.25)';
    ctx.beginPath();
    ctx.ellipse(80, 102, 58, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Broken crooked wooden rails
    ctx.fillStyle = '#8A6542';
    ctx.strokeStyle = '#4B321A';
    ctx.lineWidth = 3.5;
    ctx.save();
    ctx.translate(45, 76);
    ctx.rotate(-0.18);
    ctx.fillRect(-10, -28, 16, 48);
    ctx.strokeRect(-10, -28, 16, 48);
    ctx.restore();
    ctx.save();
    ctx.translate(110, 82);
    ctx.rotate(0.24);
    ctx.fillRect(-8, -26, 16, 44);
    ctx.strokeRect(-8, -26, 16, 44);
    ctx.restore();
    // Fallen plank
    ctx.save();
    ctx.translate(80, 88);
    ctx.rotate(-0.08);
    ctx.fillRect(-44, -8, 88, 14);
    ctx.strokeRect(-44, -8, 88, 14);
    ctx.restore();
    // Tangled dry twigs
    ctx.strokeStyle = '#6B5438';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(44, 92);
    ctx.quadraticCurveTo(78, 66, 118, 94);
    ctx.stroke();
  });

  make('slot_passage_after', 160, 130, (ctx) => {
    ctx.fillStyle = 'rgba(25, 45, 18, 0.22)';
    ctx.beginPath();
    ctx.ellipse(80, 104, 60, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Neat stone stepping stones
    ctx.fillStyle = '#E6D6B4';
    ctx.strokeStyle = '#7D6848';
    ctx.lineWidth = 3;
    for (const [sx, sy, rx, ry] of [[56, 94, 18, 10], [88, 84, 20, 11], [108, 70, 16, 9]]) {
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Restored wooden entrance posts
    ctx.fillStyle = '#B87A3E';
    ctx.strokeStyle = '#5A3716';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(26, 48, 16, 52, 4);
    ctx.roundRect(118, 48, 16, 52, 4);
    ctx.fill();
    ctx.stroke();
    // Spontaneous daisies along border
    for (const [dx, dy] of [[42, 104], [116, 102], [128, 94], [32, 98]]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(dx, dy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F4BB42';
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // J02: Central Alley before + 3 variants
  make('slot_allee_before', 220, 120, (ctx) => {
    // Soft feathered earthen track with grass tufts and weathered half-buried stones
    const dirt = ctx.createRadialGradient(110, 62, 16, 110, 62, 98);
    dirt.addColorStop(0, 'rgba(138, 108, 68, 0.56)');
    dirt.addColorStop(0.7, 'rgba(122, 96, 58, 0.32)');
    dirt.addColorStop(1, 'rgba(122, 96, 58, 0)');
    ctx.fillStyle = dirt;
    ctx.beginPath();
    ctx.ellipse(110, 62, 98, 40, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Mossy cracked cobblestones peeking through weeds
    const stones: Array<[number, number, number, number, number]> = [
      [56, 66, 16, 9, -0.15],
      [94, 58, 19, 10, 0.12],
      [130, 66, 17, 9, -0.08],
      [164, 54, 15, 8, 0.18],
      [78, 74, 12, 7, 0.05],
    ];
    for (const [x, y, rx, ry, rot] of stones) {
      ctx.fillStyle = '#C3B294';
      ctx.strokeStyle = '#736148';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Crack line
      ctx.strokeStyle = 'rgba(85, 65, 40, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - rx * 0.4, y - 2);
      ctx.lineTo(x + rx * 0.2, y + 3);
      ctx.stroke();
    }

    // Little wild grass tufts growing between stones
    ctx.strokeStyle = '#4B8237';
    ctx.lineWidth = 2.5;
    for (const [gx, gy] of [[72, 62], [114, 68], [148, 60], [44, 72], [176, 58]]) {
      ctx.beginPath();
      ctx.moveTo(gx, gy + 4);
      ctx.quadraticCurveTo(gx - 5, gy - 6, gx - 8, gy - 9);
      ctx.moveTo(gx, gy + 4);
      ctx.quadraticCurveTo(gx + 1, gy - 8, gx + 2, gy - 11);
      ctx.moveTo(gx, gy + 4);
      ctx.quadraticCurveTo(gx + 6, gy - 5, gx + 9, gy - 7);
      ctx.stroke();
    }
  });

  const drawAlleyVariant = (key: string, fill: string, stroke: string, style: 'stone' | 'wood' | 'gravel') => {
    make(key, 220, 120, (ctx) => {
      if (style === 'gravel') {
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(110, 62, 96, 34, -0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#D1B378';
        for (let i = 0; i < 26; i++) {
          ctx.beginPath();
          ctx.arc(36 + ((i * 29) % 148), 44 + ((i * 19) % 36), 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const stones = [
          [42, 72, 22, 13], [78, 66, 24, 14], [116, 60, 24, 14],
          [154, 56, 22, 13], [184, 50, 18, 11], [62, 82, 16, 10], [134, 74, 18, 10],
        ];
        for (const [x, y, rx, ry] of stones) {
          ctx.fillStyle = fill;
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(x, y, rx, ry, -0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          if (style === 'wood') {
            ctx.strokeStyle = 'rgba(90, 50, 18, 0.35)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(x, y, rx * 0.55, ry * 0.55, -0.1, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
    });
  };
  drawAlleyVariant('slot_allee_allee_pierre', '#EAD9B7', '#8A7656', 'stone');
  drawAlleyVariant('slot_allee_allee_bois', '#B87A40', '#5E3818', 'wood');
  drawAlleyVariant('slot_allee_allee_gravier', '#F5E6C2', '#A88C57', 'gravel');

  // J03: Meadow before + 3 variants
  make('slot_prairie_before', 220, 140, (ctx) => {
    // Soft sun-baked meadow patch ready for sowing (painterly feathered edge, dry tall grass & pebbles)
    const soil = ctx.createRadialGradient(110, 76, 18, 110, 76, 92);
    soil.addColorStop(0, 'rgba(156, 132, 78, 0.56)');
    soil.addColorStop(0.68, 'rgba(132, 124, 68, 0.34)');
    soil.addColorStop(1, 'rgba(132, 124, 68, 0)');
    ctx.fillStyle = soil;
    ctx.beginPath();
    ctx.ellipse(110, 76, 92, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Small weathered border pebbles
    ctx.fillStyle = '#C7B89A';
    ctx.strokeStyle = '#75664C';
    ctx.lineWidth = 2;
    for (const [px, py] of [[50, 72], [72, 98], [152, 94], [168, 68], [112, 46]]) {
      ctx.beginPath();
      ctx.ellipse(px, py, 8, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Dry golden-green grass tufts & tiny early clovers
    for (const [gx, gy, col] of [
      [74, 72, '#8A9B4C'],
      [108, 76, '#A39952'],
      [138, 70, '#7B9446'],
      [94, 92, '#9C8E4A'],
      [126, 86, '#7E9648'],
      [66, 84, '#A89B54'],
    ] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(gx, gy + 5);
      ctx.quadraticCurveTo(gx - 6, gy - 6, gx - 9, gy - 11);
      ctx.moveTo(gx, gy + 5);
      ctx.quadraticCurveTo(gx, gy - 8, gx + 1, gy - 14);
      ctx.moveTo(gx, gy + 5);
      ctx.quadraticCurveTo(gx + 6, gy - 5, gx + 10, gy - 9);
      ctx.stroke();
    }
  });

  const drawPrairieVariant = (key: string, borderColor: string, borderStyle: 'stone' | 'wattle' | 'soft') => {
    make(key, 220, 140, (ctx) => {
      // Lush meadow base
      const g = ctx.createRadialGradient(110, 74, 10, 110, 74, 92);
      g.addColorStop(0, '#9AD052');
      g.addColorStop(1, '#4C9238');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(110, 76, 88, 44, 0, 0, Math.PI * 2);
      ctx.fill();

      // Border styling
      if (borderStyle === 'stone') {
        for (let i = 0; i < 16; i++) {
          const a = (i * Math.PI * 2) / 16;
          ctx.fillStyle = borderColor;
          ctx.strokeStyle = '#6B6050';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(110 + Math.cos(a) * 86, 76 + Math.sin(a) * 43, 12, 8, a, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (borderStyle === 'wattle') {
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.ellipse(110, 76, 87, 43, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#6B421F';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([10, 8]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = 'rgba(255, 241, 208, 0.5)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(110, 76, 86, 42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Same rich meadow wildflowers & red clover across all 3 variants!
      const flowers: Array<[number, number, string]> = [
        [68, 66, '#D66CA8'], [88, 54, '#FFFFFF'], [120, 62, '#F4BB42'],
        [146, 72, '#D66CA8'], [96, 86, '#ED765C'], [130, 90, '#FFFFFF'],
        [62, 84, '#F4BB42'], [156, 58, '#A96CE0'], [110, 74, '#D66CA8'],
        [80, 72, '#ED765C'], [140, 82, '#F4BB42'],
      ];
      for (const [fx, fy, fc] of flowers) {
        ctx.fillStyle = fc;
        ctx.strokeStyle = 'rgba(40, 28, 16, 0.45)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(fx, fy, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFF4A3';
        ctx.beginPath();
        ctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  };
  drawPrairieVariant('slot_prairie_prairie_pierre', '#CFC4AE', 'stone');
  drawPrairieVariant('slot_prairie_prairie_plessis', '#A56B35', 'wattle');
  drawPrairieVariant('slot_prairie_prairie_douce', '#87BA48', 'soft');

  // J04: Hedgerow before / after
  make('slot_haie_before', 180, 120, (ctx) => {
    // Sparse weathered thicket along a low wooden stake line — clearly natural & ready to replant
    const shadow = ctx.createRadialGradient(90, 92, 10, 90, 92, 74);
    shadow.addColorStop(0, 'rgba(30, 48, 20, 0.34)');
    shadow.addColorStop(1, 'rgba(30, 48, 20, 0)');
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.ellipse(90, 92, 74, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Small rustic wooden stakes marking the hedge border
    ctx.fillStyle = '#9C7044';
    ctx.strokeStyle = '#4E341A';
    ctx.lineWidth = 2.5;
    for (const [sx, sy] of [[42, 66], [88, 68], [134, 66]]) {
      ctx.beginPath();
      ctx.roundRect(sx, sy, 8, 26, 2);
      ctx.fill();
      ctx.stroke();
    }

    // Layered sparse shrub foliage clusters (painterly puffs with sunlit highlights)
    const tufts: Array<[number, number, number, string]> = [
      [50, 78, 17, '#4F7739'],
      [66, 82, 14, '#6A9144'],
      [112, 82, 15, '#557E3B'],
      [128, 76, 18, '#6B9444'],
      [90, 84, 13, '#7C9E4C'],
    ];
    for (const [x, y, r, col] of tufts) {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#2B4A22';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(218, 238, 146, 0.35)';
      ctx.beginPath();
      ctx.arc(x - r * 0.28, y - r * 0.28, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  make('slot_haie_after', 180, 120, (ctx) => {
    ctx.fillStyle = 'rgba(20, 42, 18, 0.28)';
    ctx.beginPath();
    ctx.ellipse(90, 95, 76, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    const puffs = [
      [44, 72, 26, '#2E7D4A'], [74, 62, 30, '#4E9C46'], [108, 64, 30, '#3D8C46'],
      [138, 74, 24, '#2E7D4A'], [90, 74, 26, '#87BA48'],
    ] as const;
    for (const [x, y, r, col] of puffs) {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#1C4B2D';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // White hawthorn blossoms & red berries
    for (const [bx, by, c] of [[52, 66, '#FFF7E4'], [82, 54, '#ED765C'], [114, 58, '#FFF7E4'], [130, 72, '#ED765C']]) {
      ctx.fillStyle = c as string;
      ctx.beginPath();
      ctx.arc(bx as number, by as number, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // J05: Observation Bench before + 3 variants
  make('slot_banc_before', 150, 110, (ctx) => {
    ctx.fillStyle = 'rgba(30, 35, 18, 0.25)';
    ctx.beginPath();
    ctx.ellipse(75, 86, 48, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8C6E4F';
    ctx.strokeStyle = '#4B3723';
    ctx.lineWidth = 3;
    ctx.save();
    ctx.translate(75, 72);
    ctx.rotate(-0.14);
    ctx.fillRect(-38, -8, 76, 14);
    ctx.strokeRect(-38, -8, 76, 14);
    ctx.restore();
  });

  const drawBenchVariant = (key: string, mainCol: string, darkCol: string, cushionCol?: string) => {
    make(key, 150, 110, (ctx) => {
      ctx.fillStyle = 'rgba(20, 35, 16, 0.28)';
      ctx.beginPath();
      ctx.ellipse(75, 92, 54, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      // Legs
      ctx.fillStyle = darkCol;
      ctx.strokeStyle = '#3A2310';
      ctx.lineWidth = 3.5;
      ctx.fillRect(34, 66, 10, 26);
      ctx.strokeRect(34, 66, 10, 26);
      ctx.fillRect(106, 66, 10, 26);
      ctx.strokeRect(106, 66, 10, 26);
      // Backrest
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.roundRect(28, 36, 94, 24, 6);
      ctx.fill();
      ctx.stroke();
      // Seat
      ctx.beginPath();
      ctx.roundRect(24, 62, 102, 16, 6);
      ctx.fill();
      ctx.stroke();
      if (cushionCol) {
        ctx.fillStyle = cushionCol;
        ctx.beginPath();
        ctx.roundRect(42, 56, 66, 12, 5);
        ctx.fill();
        ctx.stroke();
      }
    });
  };
  drawBenchVariant('slot_banc_banc_chene', '#C68B4B', '#7C4D22');
  drawBenchVariant('slot_banc_banc_vert', '#4E946E', '#24583B');
  drawBenchVariant('slot_banc_banc_pierre', '#DDD2BE', '#928571', '#ED765C');

  // S01: Nettle patch before / after (never shown as trash — valued spontaneous nature!)
  make('slot_orties_before', 160, 120, (ctx) => {
    const base = ctx.createRadialGradient(80, 90, 8, 80, 90, 56);
    base.addColorStop(0, 'rgba(35, 62, 24, 0.34)');
    base.addColorStop(1, 'rgba(35, 62, 24, 0)');
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.ellipse(80, 90, 56, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wild serrated green shoots (organic leafy cluster)
    const shoots: Array<[number, number, number]> = [
      [56, 78, -0.22],
      [74, 70, -0.06],
      [90, 74, 0.1],
      [106, 80, 0.24],
    ];
    for (const [x, y, rot] of shoots) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = '#4B853B';
      ctx.strokeStyle = '#224921';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(12, -4);
      ctx.lineTo(9, 13);
      ctx.lineTo(0, 17);
      ctx.lineTo(-9, 13);
      ctx.lineTo(-12, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  });

  make('slot_orties_after', 160, 120, (ctx) => {
    ctx.fillStyle = 'rgba(20, 48, 18, 0.25)';
    ctx.beginPath();
    ctx.ellipse(80, 94, 62, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    // Little protective wooden sign stake + lush nettles
    ctx.fillStyle = '#B87C3F';
    ctx.strokeStyle = '#543314';
    ctx.lineWidth = 3;
    ctx.fillRect(28, 62, 8, 34);
    ctx.strokeRect(28, 62, 8, 34);
    ctx.fillStyle = '#FFF1D0';
    ctx.beginPath();
    ctx.roundRect(18, 52, 28, 18, 4);
    ctx.fill();
    ctx.stroke();

    const stems = [[60, 72, -0.15], [80, 58, 0], [102, 66, 0.14], [120, 76, 0.22], [72, 80, -0.05]];
    for (const [x, y, rot] of stems) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = '#3E8A42';
      ctx.strokeStyle = '#1D4D26';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(16, -6);
      ctx.lineTo(12, 16);
      ctx.lineTo(0, 22);
      ctx.lineTo(-12, 16);
      ctx.lineTo(-16, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  });

  // S02: Leaf & Wood Hedgehog Refuge before / after
  make('slot_refuge_feuilles_before', 160, 115, (ctx) => {
    const soil = ctx.createRadialGradient(80, 82, 8, 80, 82, 56);
    soil.addColorStop(0, 'rgba(98, 72, 38, 0.48)');
    soil.addColorStop(1, 'rgba(98, 72, 38, 0)');
    ctx.fillStyle = soil;
    ctx.beginPath();
    ctx.ellipse(80, 82, 56, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    // Scattered twigs & fallen leaves
    ctx.strokeStyle = '#6B421F';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(52, 86);
    ctx.lineTo(94, 74);
    ctx.moveTo(68, 72);
    ctx.lineTo(110, 88);
    ctx.stroke();
    for (const [lx, ly, col] of [[64, 84, '#C9863C'], [86, 80, '#B86A32'], [100, 86, '#D9A246']] as const) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 8, 4.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  make('slot_refuge_feuilles_after', 160, 115, (ctx) => {
    ctx.fillStyle = 'rgba(30, 22, 10, 0.28)';
    ctx.beginPath();
    ctx.ellipse(80, 92, 62, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Stacked logs & autumn oak leaves
    for (const [lx, ly, w] of [[44, 72, 72], [52, 60, 62], [60, 50, 48]]) {
      ctx.fillStyle = '#9E6230';
      ctx.strokeStyle = '#4E2C12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(lx, ly, w, 14, 7);
      ctx.fill();
      ctx.stroke();
    }
    // Cozy leaf mound
    const leafCols = ['#D98836', '#C86434', '#E5B043', '#A65B28'];
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = leafCols[i % leafCols.length];
      ctx.strokeStyle = '#5A3214';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(42 + ((i * 19) % 82), 70 + ((i * 11) % 24), 10, 6, i * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });

  // S03: Hollow Stems Refuge before / after
  make('slot_tiges_before', 130, 120, (ctx) => {
    ctx.fillStyle = 'rgba(30, 42, 18, 0.22)';
    ctx.beginPath();
    ctx.ellipse(65, 96, 36, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9C784E';
    ctx.strokeStyle = '#4E371E';
    ctx.lineWidth = 3;
    ctx.fillRect(60, 56, 10, 40);
    ctx.strokeRect(60, 56, 10, 40);
  });

  make('slot_tiges_after', 130, 120, (ctx) => {
    ctx.fillStyle = 'rgba(25, 38, 16, 0.28)';
    ctx.beginPath();
    ctx.ellipse(65, 102, 40, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wooden stand
    ctx.fillStyle = '#8F5B2B';
    ctx.strokeStyle = '#4C2E12';
    ctx.lineWidth = 3;
    ctx.fillRect(60, 68, 10, 34);
    ctx.strokeRect(60, 68, 10, 34);
    // Roofed frame with bundled hollow reeds
    ctx.fillStyle = '#D9A762';
    ctx.beginPath();
    ctx.roundRect(38, 38, 54, 34, 6);
    ctx.fill();
    ctx.stroke();
    // Hollow stems circles
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 4; col++) {
        ctx.fillStyle = '#F2DC9F';
        ctx.beginPath();
        ctx.arc(48 + col * 11, 49 + row * 12, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4E3114';
        ctx.beginPath();
        ctx.arc(48 + col * 11, 49 + row * 12, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Pitched roof
    ctx.fillStyle = '#A56B35';
    ctx.beginPath();
    ctx.moveTo(30, 42);
    ctx.lineTo(65, 18);
    ctx.lineTo(100, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // S04: Birdhouse (Nichoir) before + 3 variants
  make('slot_nichoir_before', 120, 130, (ctx) => {
    ctx.fillStyle = 'rgba(20, 38, 16, 0.25)';
    ctx.beginPath();
    ctx.ellipse(60, 114, 28, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7E542E';
    ctx.strokeStyle = '#402711';
    ctx.lineWidth = 3;
    ctx.fillRect(54, 48, 12, 66);
    ctx.strokeRect(54, 48, 12, 66);
  });

  const drawNichoirVariant = (key: string, bodyCol: string, roofCol: string) => {
    make(key, 120, 130, (ctx) => {
      ctx.fillStyle = 'rgba(20, 38, 16, 0.28)';
      ctx.beginPath();
      ctx.ellipse(60, 116, 30, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Pole
      ctx.fillStyle = '#7E542E';
      ctx.strokeStyle = '#3F2610';
      ctx.lineWidth = 3.5;
      ctx.fillRect(54, 68, 12, 48);
      ctx.strokeRect(54, 68, 12, 48);
      // House body
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.roundRect(36, 38, 48, 42, 6);
      ctx.fill();
      ctx.stroke();
      // Entrance hole
      ctx.fillStyle = '#2A1A0E';
      ctx.beginPath();
      ctx.arc(60, 56, 8, 0, Math.PI * 2);
      ctx.fill();
      // Roof
      ctx.fillStyle = roofCol;
      ctx.beginPath();
      ctx.moveTo(26, 42);
      ctx.lineTo(60, 16);
      ctx.lineTo(94, 42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  };
  drawNichoirVariant('slot_nichoir_nichoir_brut', '#D49E62', '#8F5928');
  drawNichoirVariant('slot_nichoir_nichoir_bleu', '#EAD6B3', '#5CAEB4');
  drawNichoirVariant('slot_nichoir_nichoir_ardoise', '#C98E52', '#52626E');

  // S05: Common Hazel (Noisetier) before / after
  make('slot_noisetier_before', 170, 170, (ctx) => {
    ctx.fillStyle = 'rgba(90, 68, 38, 0.45)';
    ctx.beginPath();
    ctx.ellipse(85, 132, 42, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6B421F';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(85, 130);
    ctx.lineTo(85, 104);
    ctx.stroke();
  });

  make('slot_noisetier_after', 170, 170, (ctx) => {
    ctx.fillStyle = 'rgba(20, 42, 18, 0.3)';
    ctx.beginPath();
    ctx.ellipse(85, 144, 58, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Multi-stemmed hazel trunks
    ctx.strokeStyle = '#6B421F';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(85, 140);
    ctx.quadraticCurveTo(72, 108, 62, 86);
    ctx.moveTo(85, 140);
    ctx.quadraticCurveTo(96, 110, 108, 86);
    ctx.moveTo(85, 140);
    ctx.lineTo(85, 76);
    ctx.stroke();
    // Lush canopy
    const puffs = [
      [56, 76, 30, '#3C8744'], [114, 76, 30, '#2F7540'], [85, 56, 34, '#6DB046'],
      [70, 82, 26, '#87BA48'], [100, 82, 24, '#569E42'],
    ] as const;
    for (const [x, y, r, col] of puffs) {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#1E4C2B';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Hazelnuts
    for (const [nx, ny] of [[68, 72], [96, 62], [108, 84]]) {
      ctx.fillStyle = '#D99B44';
      ctx.strokeStyle = '#6B421F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(nx, ny, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });

  // A01: Apiary Shelter before + 3 variants
  make('slot_abri_apicole_before', 210, 150, (ctx) => {
    ctx.fillStyle = 'rgba(25, 35, 16, 0.26)';
    ctx.beginPath();
    ctx.ellipse(105, 126, 76, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8C6B4B';
    ctx.strokeStyle = '#4B341E';
    ctx.lineWidth = 3.5;
    ctx.fillRect(46, 68, 12, 56);
    ctx.strokeRect(46, 68, 12, 56);
    ctx.fillRect(150, 74, 12, 50);
    ctx.strokeRect(150, 74, 12, 50);
    ctx.save();
    ctx.translate(104, 68);
    ctx.rotate(0.08);
    ctx.fillRect(-64, -8, 128, 14);
    ctx.strokeRect(-64, -8, 128, 14);
    ctx.restore();
  });

  const drawShelterVariant = (key: string, roofCol: string, trimCol: string, greenRoof = false) => {
    make(key, 210, 150, (ctx) => {
      ctx.fillStyle = 'rgba(20, 35, 15, 0.28)';
      ctx.beginPath();
      ctx.ellipse(105, 130, 82, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      // Back wooden fence & posts
      ctx.fillStyle = '#B87C40';
      ctx.strokeStyle = '#5A3615';
      ctx.lineWidth = 3.5;
      ctx.fillRect(42, 62, 14, 66);
      ctx.strokeRect(42, 62, 14, 66);
      ctx.fillRect(154, 62, 14, 66);
      ctx.strokeRect(154, 62, 14, 66);
      // Warm back wall slats
      ctx.fillStyle = '#E6C28A';
      ctx.fillRect(56, 72, 98, 48);
      ctx.strokeRect(56, 72, 98, 48);
      // Roof
      ctx.fillStyle = roofCol;
      ctx.beginPath();
      ctx.moveTo(24, 68);
      ctx.lineTo(105, 22);
      ctx.lineTo(186, 68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Ridge trim
      ctx.strokeStyle = trimCol;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(32, 64);
      ctx.lineTo(105, 25);
      ctx.lineTo(178, 64);
      ctx.stroke();
      if (greenRoof) {
        for (const [fx, fy] of [[78, 44], [105, 36], [132, 46], [92, 54], [120, 54]]) {
          ctx.fillStyle = '#F4BB42';
          ctx.beginPath();
          ctx.arc(fx, fy, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
  };
  drawShelterVariant('slot_abri_apicole_abri_pin', '#C88A46', '#FFF1D0');
  drawShelterVariant('slot_abri_apicole_abri_tuile', '#ED765C', '#F4BB42');
  drawShelterVariant('slot_abri_apicole_abri_vegetal', '#6DA845', '#87BA48', true);

  // A02: Melliferous Flowers before / after
  make('slot_floraisons_before', 190, 120, (ctx) => {
    const soil = ctx.createRadialGradient(95, 70, 10, 95, 70, 76);
    soil.addColorStop(0, 'rgba(132, 102, 58, 0.48)');
    soil.addColorStop(1, 'rgba(132, 102, 58, 0)');
    ctx.fillStyle = soil;
    ctx.beginPath();
    ctx.ellipse(95, 70, 76, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6C8B3E';
    ctx.lineWidth = 2.5;
    for (const [gx, gy] of [[64, 72], [94, 64], [126, 74]]) {
      ctx.beginPath();
      ctx.moveTo(gx, gy + 4);
      ctx.lineTo(gx - 5, gy - 7);
      ctx.moveTo(gx, gy + 4);
      ctx.lineTo(gx + 5, gy - 8);
      ctx.stroke();
    }
  });

  make('slot_floraisons_after', 190, 120, (ctx) => {
    ctx.fillStyle = '#4E9440';
    ctx.beginPath();
    ctx.ellipse(95, 72, 78, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lavender spikes & golden wildflowers
    const spikes = [[46, 66], [64, 58], [84, 54], [106, 56], [128, 62], [144, 70], [72, 82], [116, 84]];
    for (const [x, y] of spikes) {
      ctx.fillStyle = '#9D6CE0';
      ctx.strokeStyle = '#4B2A7A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(x, y - 8, 7, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    for (const [x, y] of [[56, 78], [94, 72], [136, 80]]) {
      ctx.fillStyle = '#F4BB42';
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // A03: First Beehive before + 3 variants (matching reference triptych!)
  make('slot_ruche_1_before', 140, 140, (ctx) => {
    ctx.fillStyle = 'rgba(25, 38, 16, 0.25)';
    ctx.beginPath();
    ctx.ellipse(70, 112, 42, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#A67C4E';
    ctx.strokeStyle = '#52381C';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(38, 92, 64, 16, 4);
    ctx.fill();
    ctx.stroke();
  });

  const drawHiveVariant = (key: string, bodyCol: string, roofCol: string, emblem: 'bee' | 'flower' | 'comb') => {
    make(key, 140, 140, (ctx) => {
      ctx.fillStyle = 'rgba(20, 35, 14, 0.3)';
      ctx.beginPath();
      ctx.ellipse(70, 120, 48, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      // Stand legs
      ctx.fillStyle = '#7E5124';
      ctx.strokeStyle = '#42260D';
      ctx.lineWidth = 3.5;
      ctx.fillRect(40, 96, 10, 22);
      ctx.strokeRect(40, 96, 10, 22);
      ctx.fillRect(90, 96, 10, 22);
      ctx.strokeRect(90, 96, 10, 22);
      // Hive boxes
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.roundRect(34, 46, 72, 54, 6);
      ctx.fill();
      ctx.stroke();
      // Box separation seam & landing board
      ctx.beginPath();
      ctx.moveTo(34, 72);
      ctx.lineTo(106, 72);
      ctx.stroke();
      ctx.fillStyle = '#5A3818';
      ctx.fillRect(46, 94, 48, 6);
      // Emblem
      if (emblem === 'bee') {
        ctx.fillStyle = '#42260D';
        ctx.beginPath();
        ctx.ellipse(70, 82, 9, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF5CC';
        ctx.beginPath();
        ctx.ellipse(67, 76, 5, 3, -0.4, 0, Math.PI * 2);
        ctx.ellipse(73, 76, 5, 3, 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (emblem === 'flower') {
        ctx.fillStyle = '#FFF7E4';
        ctx.beginPath();
        ctx.arc(70, 82, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F4BB42';
        ctx.beginPath();
        ctx.arc(70, 82, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#F4BB42';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(70, 82, 7, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Roof
      ctx.fillStyle = roofCol;
      ctx.beginPath();
      ctx.moveTo(24, 50);
      ctx.lineTo(70, 22);
      ctx.lineTo(116, 50);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  };
  drawHiveVariant('slot_ruche_1_ruche_miel', '#F0B642', '#9C6226', 'bee');
  drawHiveVariant('slot_ruche_1_ruche_lagon', '#5CAEB4', '#366E75', 'flower');
  drawHiveVariant('slot_ruche_1_ruche_ocre', '#ED765C', '#A63A24', 'comb');

  // A04: Apiary Observation Post
  make('slot_observation_ruche_before', 100, 100, (ctx) => {
    ctx.fillStyle = 'rgba(40, 50, 25, 0.2)';
    ctx.beginPath();
    ctx.ellipse(50, 74, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  make('slot_observation_ruche_after', 100, 100, (ctx) => {
    ctx.fillStyle = 'rgba(20, 35, 16, 0.28)';
    ctx.beginPath();
    ctx.ellipse(50, 82, 28, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#B87C40';
    ctx.strokeStyle = '#4C2E12';
    ctx.lineWidth = 3;
    ctx.fillRect(46, 48, 8, 34);
    ctx.strokeRect(46, 48, 8, 34);
    ctx.fillStyle = '#FFF7E4';
    ctx.beginPath();
    ctx.roundRect(24, 24, 52, 30, 6);
    ctx.fill();
    ctx.stroke();
    // Little bee sketch on observation panel
    ctx.fillStyle = '#F4BB42';
    ctx.beginPath();
    ctx.ellipse(50, 39, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // A05: Harvest Table
  make('slot_recolte_before', 140, 110, (ctx) => {
    ctx.fillStyle = 'rgba(30, 40, 18, 0.22)';
    ctx.beginPath();
    ctx.ellipse(70, 84, 40, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  make('slot_recolte_after', 140, 110, (ctx) => {
    ctx.fillStyle = 'rgba(20, 35, 14, 0.28)';
    ctx.beginPath();
    ctx.ellipse(70, 92, 48, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wooden table
    ctx.fillStyle = '#B87A3E';
    ctx.strokeStyle = '#543314';
    ctx.lineWidth = 3.5;
    ctx.fillRect(36, 62, 10, 28);
    ctx.strokeRect(36, 62, 10, 28);
    ctx.fillRect(94, 62, 10, 28);
    ctx.strokeRect(94, 62, 10, 28);
    ctx.beginPath();
    ctx.roundRect(26, 48, 88, 18, 5);
    ctx.fill();
    ctx.stroke();
    // Golden honey jar on table!
    ctx.fillStyle = '#F4BB42';
    ctx.strokeStyle = '#6B421F';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(58, 28, 24, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF1D0';
    ctx.fillRect(56, 24, 28, 7);
    ctx.strokeRect(56, 24, 28, 7);
  });

  // Future 2nd Hive Pad (clearly empty & future)
  make('slot_ruche_future', 110, 90, (ctx) => {
    ctx.fillStyle = 'rgba(90, 74, 48, 0.28)';
    ctx.strokeStyle = 'rgba(255, 241, 208, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.roundRect(22, 26, 66, 42, 10);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
  });

  // === 6. WORLD WILDLIFE TOKENS (64x64) ===
  const drawWorldToken = (id: string, bg: string, drawMark: (ctx: CanvasRenderingContext2D) => void) => {
    make(`world_${id}`, 64, 64, (ctx) => {
      ctx.fillStyle = 'rgba(20, 32, 15, 0.26)';
      ctx.beginPath();
      ctx.ellipse(32, 54, 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#FFF7E4';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(32, 30, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawMark(ctx);
    });
  };

  drawWorldToken('paquerette', '#529A42', (ctx) => {
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.ellipse(32 + Math.cos(a) * 9, 30 + Math.sin(a) * 9, 5, 3, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#F4BB42';
    ctx.beginPath();
    ctx.arc(32, 30, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });

  drawWorldToken('trefle_pres', '#4C9344', (ctx) => {
    ctx.fillStyle = '#D85F9E';
    ctx.beginPath();
    ctx.arc(32, 28, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F29CC8';
    ctx.beginPath();
    ctx.arc(30, 25, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  drawWorldToken('coccinelle', '#74B044', (ctx) => {
    ctx.fillStyle = '#E03C31';
    ctx.strokeStyle = '#2B1610';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(32, 32, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#241814';
    ctx.beginPath();
    ctx.arc(32, 20, 5.5, 0, Math.PI * 2);
    ctx.fill();
    for (const [dx, dy] of [[28, 30], [36, 30], [32, 36]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  drawWorldToken('rougegorge', '#4C8C68', (ctx) => {
    ctx.fillStyle = '#8F6A48';
    ctx.beginPath();
    ctx.ellipse(32, 33, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ED6A3C';
    ctx.beginPath();
    ctx.arc(35, 31, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#231812';
    ctx.beginPath();
    ctx.arc(37, 26, 2, 0, Math.PI * 2);
    ctx.fill();
  });

  drawWorldToken('ortie', '#2F7540', (ctx) => {
    ctx.fillStyle = '#87BA48';
    ctx.strokeStyle = '#194524';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, 14);
    ctx.lineTo(44, 28);
    ctx.lineTo(38, 44);
    ctx.lineTo(26, 44);
    ctx.lineTo(20, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  drawWorldToken('paon_du_jour', '#5CAEB4', (ctx) => {
    ctx.fillStyle = '#C9382B';
    ctx.strokeStyle = '#2E1610';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(23, 28, 11, 9, -0.3, 0, Math.PI * 2);
    ctx.ellipse(41, 28, 11, 9, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F4BB42';
    ctx.beginPath();
    ctx.arc(22, 26, 4, 0, Math.PI * 2);
    ctx.arc(42, 26, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3B66B8';
    ctx.beginPath();
    ctx.arc(22, 26, 2, 0, Math.PI * 2);
    ctx.arc(42, 26, 2, 0, Math.PI * 2);
    ctx.fill();
  });

  drawWorldToken('herisson', '#7C5D3B', (ctx) => {
    ctx.fillStyle = '#5E4228';
    ctx.beginPath();
    ctx.ellipse(30, 32, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D9B894';
    ctx.beginPath();
    ctx.arc(41, 33, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241812';
    ctx.beginPath();
    ctx.arc(46, 33, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });

  drawWorldToken('osmie', '#A56B35', (ctx) => {
    ctx.fillStyle = '#C97834';
    ctx.beginPath();
    ctx.ellipse(32, 32, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.ellipse(28, 24, 6, 3.5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(36, 24, 6, 3.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
  });

  drawWorldToken('mesange', '#5CAEB4', (ctx) => {
    ctx.fillStyle = '#F4D142';
    ctx.beginPath();
    ctx.ellipse(32, 34, 11, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#23272B';
    ctx.beginPath();
    ctx.arc(34, 24, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(36, 26, 4, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  drawWorldToken('noisetier', '#246A43', (ctx) => {
    ctx.fillStyle = '#C98A3E';
    ctx.strokeStyle = '#5A3614';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(28, 34, 8, 0, Math.PI * 2);
    ctx.arc(38, 30, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  drawWorldToken('bourdon', '#8A63C9', (ctx) => {
    ctx.fillStyle = '#262018';
    ctx.beginPath();
    ctx.ellipse(32, 32, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F4BB42';
    ctx.fillRect(26, 25, 6, 14);
    ctx.fillStyle = '#FFF7E4';
    ctx.beginPath();
    ctx.arc(41, 32, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  drawWorldToken('abeille_mellifere', '#E5A229', (ctx) => {
    ctx.fillStyle = '#F4BB42';
    ctx.strokeStyle = '#3B230A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(32, 32, 11, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3B230A';
    ctx.fillRect(28, 25, 3, 14);
    ctx.fillRect(34, 25, 3, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(29, 23, 6, 3.5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(35, 23, 6, 3.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
  });

  // === 7. ATMOSPHERIC ZONE MIST & WOODEN SIGNPOST PLAQUE ===
  make('zone_mist', 256, 160, (ctx) => {
    const g = ctx.createRadialGradient(128, 80, 12, 128, 80, 120);
    g.addColorStop(0, 'rgba(246, 249, 232, 0.78)');
    g.addColorStop(0.55, 'rgba(232, 242, 214, 0.42)');
    g.addColorStop(1, 'rgba(232, 242, 214, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 160);
  });

  make('zone_plaque', 276, 74, (ctx) => {
    // Drop shadow
    ctx.fillStyle = 'rgba(40, 24, 10, 0.25)';
    ctx.beginPath();
    ctx.roundRect(6, 10, 264, 58, 16);
    ctx.fill();

    // Warm cream parchment board framed in carved wood
    const bg = ctx.createLinearGradient(0, 4, 0, 64);
    bg.addColorStop(0, '#FFFDF5');
    bg.addColorStop(1, '#F5E4BE');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#8F5A28';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(6, 4, 264, 58, 16);
    ctx.fill();
    ctx.stroke();

    // Subtle inner golden trim
    ctx.strokeStyle = 'rgba(244, 187, 66, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(12, 10, 252, 46, 11);
    ctx.stroke();
  });
}
