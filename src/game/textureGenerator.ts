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

  // === 1. FIVE SCULPTED VOLUMETRIC MATCH-3 PIECES (128x128, Direction A+B Botanique Tactile) ===

  // Green Leaf — glossy sunlit botanical leaf with morning dewdrop & warm rim light
  make('piece_leaf', 128, 128, (ctx) => {
    ctx.save();
    // Soft feathered drop shadow
    const sh = ctx.createRadialGradient(66, 108, 4, 66, 108, 36);
    sh.addColorStop(0, 'rgba(22, 48, 18, 0.34)');
    sh.addColorStop(0.65, 'rgba(22, 48, 18, 0.14)');
    sh.addColorStop(1, 'rgba(22, 48, 18, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(66, 108, 36, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted woody stem
    ctx.strokeStyle = '#1B4B2A';
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(27, 100);
    ctx.quadraticCurveTo(44, 88, 54, 78);
    ctx.stroke();
    ctx.strokeStyle = '#7DC448';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, 98.5);
    ctx.quadraticCurveTo(44, 86.5, 53, 77);
    ctx.stroke();

    // Volumetric emerald-chartreuse leaf blade
    const grad = ctx.createRadialGradient(50, 42, 6, 66, 62, 58);
    grad.addColorStop(0, '#D4F572');
    grad.addColorStop(0.35, '#89CE45');
    grad.addColorStop(0.75, '#469633');
    grad.addColorStop(1, '#1E5B34');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#174527';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(32, 93);
    ctx.bezierCurveTo(18, 46, 59, 12, 104, 21);
    ctx.bezierCurveTo(108, 68, 79, 108, 32, 93);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle shaded lower-right lobe fold for 3D curvature
    ctx.save();
    ctx.clip();
    const foldGrad = ctx.createLinearGradient(54, 58, 98, 98);
    foldGrad.addColorStop(0, 'rgba(20, 62, 32, 0)');
    foldGrad.addColorStop(1, 'rgba(15, 52, 28, 0.32)');
    ctx.fillStyle = foldGrad;
    ctx.beginPath();
    ctx.moveTo(32, 93);
    ctx.quadraticCurveTo(68, 60, 104, 21);
    ctx.lineTo(118, 118);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Luminous sunlit central & arched lateral veins
    ctx.strokeStyle = 'rgba(244, 255, 214, 0.85)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(37, 88);
    ctx.quadraticCurveTo(64, 59, 95, 29);
    ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = 'rgba(232, 252, 195, 0.68)';
    ctx.beginPath();
    ctx.moveTo(52, 73);
    ctx.quadraticCurveTo(49, 58, 52, 45);
    ctx.moveTo(67, 58);
    ctx.quadraticCurveTo(66, 44, 71, 33);
    ctx.moveTo(61, 66);
    ctx.quadraticCurveTo(75, 67, 86, 63);
    ctx.moveTo(74, 52);
    ctx.quadraticCurveTo(85, 52, 93, 47);
    ctx.stroke();

    // Glossy botanical specular arc + tiny morning dewdrop
    ctx.fillStyle = 'rgba(255, 255, 240, 0.56)';
    ctx.beginPath();
    ctx.ellipse(52, 40, 14, 5.5, -0.58, 0, Math.PI * 2);
    ctx.fill();
    const dewG = ctx.createRadialGradient(78, 45, 1, 80, 47, 6);
    dewG.addColorStop(0, '#FFFFFF');
    dewG.addColorStop(0.5, '#C4F6FF');
    dewG.addColorStop(1, 'rgba(60, 150, 140, 0.6)');
    ctx.fillStyle = dewG;
    ctx.beginPath();
    ctx.ellipse(80, 47, 5.5, 4.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(78.2, 45.4, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Red Berry — plump jewel-like crimson raspberry cluster with sculpted calyx crown
  make('piece_berry', 128, 128, (ctx) => {
    ctx.save();
    const sh = ctx.createRadialGradient(64, 110, 4, 64, 110, 34);
    sh.addColorStop(0, 'rgba(68, 14, 18, 0.34)');
    sh.addColorStop(0.65, 'rgba(68, 14, 18, 0.14)');
    sh.addColorStop(1, 'rgba(68, 14, 18, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(64, 110, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft dark crimson core behind drupelets for unified silhouette cohesion
    ctx.fillStyle = '#6D101B';
    ctx.beginPath();
    ctx.arc(64, 68, 34, 0, Math.PI * 2);
    ctx.fill();

    // Layered volumetric ruby drupelets (back to front)
    const drupes: Array<[number, number, number]> = [
      [47, 52, 16.5], [81, 52, 16.5], [64, 46, 17],
      [39, 71, 16], [89, 71, 16],
      [49, 89, 15.5], [79, 89, 15.5], [64, 95, 16.5],
      [55, 70, 17], [73, 70, 17], [64, 65, 17.5],
    ];
    for (const [x, y, r] of drupes) {
      const g = ctx.createRadialGradient(x - r * 0.34, y - r * 0.34, 1.5, x, y, r);
      g.addColorStop(0, '#FFB0A0');
      g.addColorStop(0.32, '#F04A4A');
      g.addColorStop(0.75, '#C41D2E');
      g.addColorStop(1, '#780D1B');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#5D0A14';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Translucent berry gloss glint
      ctx.fillStyle = 'rgba(255, 240, 236, 0.72)';
      ctx.beginPath();
      ctx.ellipse(x - r * 0.32, y - r * 0.34, r * 0.28, r * 0.18, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sculpted sunlit leafy green calyx crown
    const calyxG = ctx.createLinearGradient(36, 20, 92, 46);
    calyxG.addColorStop(0, '#A5DC5A');
    calyxG.addColorStop(0.55, '#59A638');
    calyxG.addColorStop(1, '#246633');
    ctx.fillStyle = calyxG;
    ctx.strokeStyle = '#194624';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(64, 38);
    ctx.quadraticCurveTo(44, 16, 31, 34);
    ctx.quadraticCurveTo(48, 39, 64, 42);
    ctx.quadraticCurveTo(80, 39, 97, 34);
    ctx.quadraticCurveTo(84, 16, 64, 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Little top stem nub
    ctx.strokeStyle = '#23592E';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(64, 35);
    ctx.quadraticCurveTo(66, 24, 70, 19);
    ctx.stroke();
    ctx.restore();
  });

  // Blue Water Drop — crystalline sapphire-turquoise dewdrop with internal caustic glow
  make('piece_drop', 128, 128, (ctx) => {
    ctx.save();
    const sh = ctx.createRadialGradient(64, 110, 4, 64, 110, 32);
    sh.addColorStop(0, 'rgba(18, 56, 78, 0.34)');
    sh.addColorStop(0.65, 'rgba(18, 56, 78, 0.14)');
    sh.addColorStop(1, 'rgba(18, 56, 78, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(64, 110, 32, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rich refractive water body
    const grad = ctx.createRadialGradient(49, 52, 5, 64, 72, 52);
    grad.addColorStop(0, '#E3FCFF');
    grad.addColorStop(0.28, '#7BE0F5');
    grad.addColorStop(0.68, '#2C99C7');
    grad.addColorStop(1, '#145885');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#0E3E5E';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(64, 16);
    ctx.bezierCurveTo(97, 54, 104, 82, 93, 99);
    ctx.bezierCurveTo(80, 114, 48, 114, 35, 99);
    ctx.bezierCurveTo(24, 82, 31, 54, 64, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Luminous bottom internal caustic refraction arc
    ctx.save();
    ctx.clip();
    const caustic = ctx.createRadialGradient(68, 98, 2, 66, 94, 28);
    caustic.addColorStop(0, 'rgba(188, 252, 255, 0.78)');
    caustic.addColorStop(0.6, 'rgba(116, 228, 248, 0.25)');
    caustic.addColorStop(1, 'rgba(116, 228, 248, 0)');
    ctx.fillStyle = caustic;
    ctx.beginPath();
    ctx.ellipse(66, 94, 28, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp specular glass reflection + pinpoint highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.beginPath();
    ctx.ellipse(48, 65, 6.5, 16, 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(54, 43, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(78, 91, 9, 3.6, -0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Purple 5-Petal Flower — sculpted amethyst blossom with velvety golden pollen heart
  make('piece_flower', 128, 128, (ctx) => {
    ctx.save();
    const sh = ctx.createRadialGradient(64, 110, 4, 64, 110, 34);
    sh.addColorStop(0, 'rgba(54, 18, 72, 0.34)');
    sh.addColorStop(0.65, 'rgba(54, 18, 72, 0.14)');
    sh.addColorStop(1, 'rgba(54, 18, 72, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(64, 110, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    const cx = 64;
    const cy = 64;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      const g = ctx.createRadialGradient(22, -5, 3, 27, 0, 26);
      g.addColorStop(0, '#F4CCFF');
      g.addColorStop(0.4, '#BC6CF0');
      g.addColorStop(0.82, '#8638BE');
      g.addColorStop(1, '#541D82');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#3D1361';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(27, 0, 23, 19.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Delicate sunlit petal crease highlight
      ctx.strokeStyle = 'rgba(255, 240, 255, 0.45)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.quadraticCurveTo(27, -2, 39, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Velvety golden pollen center with embossed halo
    const cg = ctx.createRadialGradient(59, 58, 2, 64, 64, 19);
    cg.addColorStop(0, '#FFFAC2');
    cg.addColorStop(0.5, '#F6BE42');
    cg.addColorStop(1, '#B86E0E');
    ctx.fillStyle = cg;
    ctx.strokeStyle = '#6B3E07';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tiny sunlit pollen stamens
    ctx.fillStyle = 'rgba(255, 252, 224, 0.78)';
    for (let i = 0; i < 6; i++) {
      const sa = (i * Math.PI * 2) / 6;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(sa) * 7.5, cy + Math.sin(sa) * 7.5, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // Golden Seed — burnished honey-amber twin botanical seeds (distinct silhouette & luster vs crates)
  make('piece_seed', 128, 128, (ctx) => {
    ctx.save();
    const sh = ctx.createRadialGradient(64, 110, 4, 64, 110, 34);
    sh.addColorStop(0, 'rgba(68, 42, 8, 0.34)');
    sh.addColorStop(0.65, 'rgba(68, 42, 8, 0.14)');
    sh.addColorStop(1, 'rgba(68, 42, 8, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(64, 110, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawGrain = (x: number, y: number, rot: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      const g = ctx.createRadialGradient(-7, -14, 3, 0, 2, 34);
      g.addColorStop(0, '#FFF8C4');
      g.addColorStop(0.35, '#FBD058');
      g.addColorStop(0.75, '#DE9622');
      g.addColorStop(1, '#9E5D0E');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#603608';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(0, -33);
      ctx.bezierCurveTo(22, -22, 23, 20, 0, 33);
      ctx.bezierCurveTo(-23, 20, -22, -22, 0, -33);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Natural seed groove
      ctx.strokeStyle = 'rgba(116, 66, 10, 0.5)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.quadraticCurveTo(4.5, 0, 0, 24);
      ctx.stroke();

      // Glossy specular ridge
      ctx.fillStyle = 'rgba(255, 254, 236, 0.72)';
      ctx.beginPath();
      ctx.ellipse(-7, -10, 4.2, 11, 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    drawGrain(49, 69, -0.34);
    drawGrain(79, 60, 0.34);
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

  // 1-Layer Crate (light warm pine with single diagonal brace)
  make('crate_1', 128, 128, (ctx) => {
    ctx.save();
    ctx.fillStyle = 'rgba(65, 36, 12, 0.22)';
    ctx.beginPath();
    ctx.roundRect(14, 18, 100, 100, 14);
    ctx.fill();

    const frameGrad = ctx.createLinearGradient(12, 12, 116, 116);
    frameGrad.addColorStop(0, '#E3A962');
    frameGrad.addColorStop(1, '#B87837');
    ctx.fillStyle = frameGrad;
    ctx.strokeStyle = '#6A3E1A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(12, 12, 104, 104, 14);
    ctx.fill();
    ctx.stroke();

    // Inner recessed planks
    ctx.fillStyle = '#C98A46';
    ctx.fillRect(24, 24, 80, 80);
    ctx.strokeStyle = '#754620';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(24, 51);
    ctx.lineTo(104, 51);
    ctx.moveTo(24, 77);
    ctx.lineTo(104, 77);
    ctx.stroke();

    // Single diagonal brace
    ctx.fillStyle = '#E6AF6B';
    ctx.strokeStyle = '#6A3E1A';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(24, 92);
    ctx.lineTo(92, 24);
    ctx.lineTo(104, 36);
    ctx.lineTo(36, 104);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top-left warm highlight
    ctx.strokeStyle = 'rgba(255, 244, 214, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(22, 18);
    ctx.lineTo(106, 18);
    ctx.stroke();

    // Corner nails
    ctx.fillStyle = '#5B3618';
    for (const [nx, ny] of [[20, 20], [108, 20], [20, 108], [108, 108]]) {
      ctx.beginPath();
      ctx.arc(nx, ny, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // 2-Layer Reinforced Crate (darker hardwood + double X brace + iron corner brackets & central medallion)
  make('crate_2', 128, 128, (ctx) => {
    ctx.save();
    ctx.fillStyle = 'rgba(42, 22, 8, 0.28)';
    ctx.beginPath();
    ctx.roundRect(12, 16, 104, 104, 14);
    ctx.fill();

    const frameGrad = ctx.createLinearGradient(10, 10, 118, 118);
    frameGrad.addColorStop(0, '#9B5F2B');
    frameGrad.addColorStop(1, '#683A14');
    ctx.fillStyle = frameGrad;
    ctx.strokeStyle = '#3B1F0A';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(10, 10, 108, 108, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#74421B';
    ctx.fillRect(24, 24, 80, 80);

    // Double Cross X planks
    ctx.fillStyle = '#B8773A';
    ctx.strokeStyle = '#3E210B';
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

    // Iron corner brackets (high contrast vs crate_1)
    ctx.fillStyle = '#5F717B';
    ctx.strokeStyle = '#253137';
    ctx.lineWidth = 3;
    const corners = [
      [10, 10],
      [92, 10],
      [10, 92],
      [92, 92],
    ];
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.roundRect(cx, cy, 26, 26, 6);
      ctx.fill();
      ctx.stroke();
    }

    // Central iron plate with gold double-rivet
    ctx.fillStyle = '#5F717B';
    ctx.strokeStyle = '#253137';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(44, 44, 40, 40, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7CA54';
    ctx.beginPath();
    ctx.arc(57, 64, 5, 0, Math.PI * 2);
    ctx.arc(71, 64, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Rope Overlay (clearly wraps over the piece while keeping underlying piece readable!)
  make('rope_overlay', 128, 128, (ctx) => {
    ctx.save();
    const drawCord = (x1: number, y1: number, x2: number, y2: number) => {
      ctx.strokeStyle = '#4E2F10';
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = '#EAC482';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = '#9C6D32';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 7]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    drawCord(14, 18, 114, 110);
    drawCord(114, 18, 14, 110);
    // Corner anchor wraps
    ctx.fillStyle = '#D9AF6B';
    ctx.strokeStyle = '#4E2F10';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(64, 64, 11, 0, Math.PI * 2);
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

  // Lina Garden Sprite (3/4 sunlit painterly miniature matching her portrait & reference art)
  make('char_lina', 104, 140, (ctx) => {
    ctx.save();
    // Soft feathered ground contact shadow
    const sh = ctx.createRadialGradient(52, 126, 4, 52, 126, 28);
    sh.addColorStop(0, 'rgba(22, 42, 18, 0.42)');
    sh.addColorStop(0.65, 'rgba(22, 42, 18, 0.18)');
    sh.addColorStop(1, 'rgba(22, 42, 18, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(52, 126, 28, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Backpack peeking behind shoulders
    const packG = ctx.createLinearGradient(24, 54, 42, 86);
    packG.addColorStop(0, '#A56A39');
    packG.addColorStop(1, '#6E401C');
    ctx.fillStyle = packG;
    ctx.strokeStyle = '#4A2B14';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(24, 58, 18, 28, 7);
    ctx.fill();
    ctx.stroke();

    // Leather hiking boots with sunlit toe highlights
    for (const [bx, bw] of [[36, 13], [53, 13]]) {
      const bootG = ctx.createLinearGradient(bx, 108, bx + bw, 126);
      bootG.addColorStop(0, '#9B5F2E');
      bootG.addColorStop(0.55, '#6E3F1C');
      bootG.addColorStop(1, '#472811');
      ctx.fillStyle = bootG;
      ctx.strokeStyle = '#3B210E';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(bx, 110, bw, 15, [4, 4, 6, 6]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 224, 178, 0.35)';
      ctx.beginPath();
      ctx.ellipse(bx + 5, 115, 3, 2, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Painterly sage-teal overalls with trousers & sunlit folds
    const ovG = ctx.createLinearGradient(32, 62, 72, 114);
    ovG.addColorStop(0, '#5BA696');
    ovG.addColorStop(0.5, '#397B70');
    ovG.addColorStop(1, '#23524A');
    ctx.fillStyle = ovG;
    ctx.strokeStyle = '#1D423C';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(34, 84, 15, 30, 5);
    ctx.roundRect(53, 84, 15, 30, 5);
    ctx.fill();
    ctx.stroke();

    // Cream linen shirt underneath
    const shirtG = ctx.createLinearGradient(28, 56, 74, 82);
    shirtG.addColorStop(0, '#FFF8E4');
    shirtG.addColorStop(1, '#E5D0A8');
    ctx.fillStyle = shirtG;
    ctx.strokeStyle = '#6E5132';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(30, 60, 44, 24, 10);
    ctx.fill();
    ctx.stroke();

    // Overalls bib & straps
    ctx.fillStyle = ovG;
    ctx.strokeStyle = '#1D423C';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(34, 64, 34, 30, 7);
    ctx.fill();
    ctx.stroke();
    // Brass buttons
    ctx.fillStyle = '#F4BB42';
    ctx.beginPath();
    ctx.arc(40, 69, 2.3, 0, Math.PI * 2);
    ctx.arc(62, 69, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Rolled cream sleeves
    ctx.fillStyle = shirtG;
    ctx.strokeStyle = '#6E5132';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(30, 72, 7, 11, 0.25, 0, Math.PI * 2);
    ctx.ellipse(73, 72, 7, 11, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Botanical field notebook held across chest
    const bookG = ctx.createLinearGradient(52, 68, 74, 92);
    bookG.addColorStop(0, '#F5E4BE');
    bookG.addColorStop(1, '#D2A66A');
    ctx.fillStyle = bookG;
    ctx.strokeStyle = '#5A3A1C';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(54, 70, 19, 22, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3C8547';
    ctx.beginPath();
    ctx.ellipse(63.5, 81, 3.5, 5.5, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Binoculars resting at hip
    ctx.fillStyle = '#2B3E3A';
    ctx.strokeStyle = '#172422';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(33, 86, 6, 12, 2);
    ctx.roundRect(40, 86, 6, 12, 2);
    ctx.fill();
    ctx.stroke();

    // Warm layered curly chestnut hair (back volume)
    const hairG = ctx.createRadialGradient(44, 28, 6, 52, 38, 28);
    hairG.addColorStop(0, '#A55B34');
    hairG.addColorStop(0.55, '#73381B');
    hairG.addColorStop(1, '#47210E');
    ctx.fillStyle = hairG;
    ctx.strokeStyle = '#3D1D0D';
    ctx.lineWidth = 2.4;
    for (const [hx, hy, hr] of [[34, 42, 11], [69, 42, 11], [37, 29, 12], [65, 29, 12], [52, 25, 16], [52, 39, 18]]) {
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(52, 36, 22, 0, Math.PI * 2);
    ctx.stroke();

    // Sunlit warm face with soft shading
    const faceG = ctx.createRadialGradient(47, 36, 3, 52, 42, 17);
    faceG.addColorStop(0, '#FFE0C4');
    faceG.addColorStop(0.7, '#F2BE96');
    faceG.addColorStop(1, '#DC9E74');
    ctx.fillStyle = faceG;
    ctx.strokeStyle = '#734428';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(52, 42, 15.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft rosy cheeks
    ctx.fillStyle = 'rgba(235, 115, 92, 0.32)';
    ctx.beginPath();
    ctx.ellipse(42, 45, 3.6, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(62, 45, 3.6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Turquoise scarf headband with highlight
    ctx.strokeStyle = '#4B9AA6';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(52, 38, 16, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 247, 224, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(52, 37.5, 16, Math.PI * 1.22, Math.PI * 1.58);
    ctx.stroke();

    // Soft curls framing forehead
    ctx.fillStyle = '#8C4926';
    ctx.beginPath();
    ctx.arc(41, 31, 6, 0, Math.PI * 2);
    ctx.arc(62, 31, 6, 0, Math.PI * 2);
    ctx.fill();

    // Expressive eyes & warm smile
    ctx.fillStyle = '#3A2315';
    ctx.beginPath();
    ctx.arc(46.5, 42, 2.3, 0, Math.PI * 2);
    ctx.arc(57.5, 42, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(45.8, 41.2, 0.85, 0, Math.PI * 2);
    ctx.arc(56.8, 41.2, 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9C4D3B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(52, 45.5, 4.5, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.restore();
  });

  // Noé Garden Sprite (sunlit painterly beekeeper miniature matching portrait)
  make('char_noe', 104, 140, (ctx) => {
    ctx.save();
    // Soft feathered ground contact shadow
    const sh = ctx.createRadialGradient(52, 126, 4, 52, 126, 28);
    sh.addColorStop(0, 'rgba(22, 42, 18, 0.42)');
    sh.addColorStop(0.65, 'rgba(22, 42, 18, 0.18)');
    sh.addColorStop(1, 'rgba(22, 42, 18, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(52, 126, 28, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Canvas trousers & boots
    const pantG = ctx.createLinearGradient(34, 92, 68, 124);
    pantG.addColorStop(0, '#786244');
    pantG.addColorStop(1, '#4C3C27');
    ctx.fillStyle = pantG;
    ctx.strokeStyle = '#36291A';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.roundRect(35, 92, 15, 31, 5);
    ctx.roundRect(54, 92, 15, 31, 5);
    ctx.fill();
    ctx.stroke();

    // Woven straw hat resting on shoulders
    const hatG = ctx.createRadialGradient(48, 48, 4, 52, 54, 28);
    hatG.addColorStop(0, '#FCE39D');
    hatG.addColorStop(0.6, '#DEB155');
    hatG.addColorStop(1, '#A67828');
    ctx.fillStyle = hatG;
    ctx.strokeStyle = '#734F18';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(52, 54, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cream linen beekeeping smock with sunlit fold highlights
    const smockG = ctx.createLinearGradient(28, 58, 76, 102);
    smockG.addColorStop(0, '#FFFDF4');
    smockG.addColorStop(0.55, '#F2E5C6');
    smockG.addColorStop(1, '#D4BF92');
    ctx.fillStyle = smockG;
    ctx.strokeStyle = '#6B5233';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(29, 60, 46, 40, 12);
    ctx.fill();
    ctx.stroke();
    // Pocket & wooden hive tool
    ctx.strokeStyle = '#A68858';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(52, 74, 15, 13, 3);
    ctx.stroke();
    ctx.fillStyle = '#E5A832';
    ctx.beginPath();
    ctx.arc(41, 74, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Warm tousled auburn-brown hair
    const hairG = ctx.createRadialGradient(46, 26, 4, 52, 34, 22);
    hairG.addColorStop(0, '#B86E3D');
    hairG.addColorStop(0.6, '#844622');
    hairG.addColorStop(1, '#522912');
    ctx.fillStyle = hairG;
    ctx.strokeStyle = '#40200E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(52, 34, 18.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Face
    const faceG = ctx.createRadialGradient(47, 36, 3, 52, 41, 16);
    faceG.addColorStop(0, '#FCD7B6');
    faceG.addColorStop(0.75, '#E9B38A');
    faceG.addColorStop(1, '#CE9064');
    ctx.fillStyle = faceG;
    ctx.strokeStyle = '#6E4125';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(52, 41, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Short trimmed warm beard
    ctx.fillStyle = '#8C4D27';
    ctx.beginPath();
    ctx.arc(52, 44, 13.5, 0.14, Math.PI - 0.14);
    ctx.fill();
    ctx.strokeStyle = '#FFE3CC';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(52, 46, 4, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // Eyes
    ctx.fillStyle = '#382214';
    ctx.beginPath();
    ctx.arc(46.5, 39, 2.2, 0, Math.PI * 2);
    ctx.arc(57.5, 39, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(45.9, 38.3, 0.8, 0, Math.PI * 2);
    ctx.arc(56.9, 38.3, 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // === 5. GARDEN SLOTS: BEFORE / AFTER & 3 VARIANTS FOR CUSTOMIZABLE SLOTS ===

  // J01: Passage before (weathered timber rails & bramble tangle) / after (sunlit oak entrance posts, beveled flagstones & wild daisies)
  make('slot_passage_before', 176, 140, (ctx) => {
    const sh = ctx.createRadialGradient(88, 108, 12, 88, 108, 72);
    sh.addColorStop(0, 'rgba(28, 42, 18, 0.34)');
    sh.addColorStop(0.7, 'rgba(28, 42, 18, 0.12)');
    sh.addColorStop(1, 'rgba(28, 42, 18, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(88, 108, 70, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Weathered crooked wooden fence posts with wood grain
    const drawTimber = (x: number, y: number, w: number, h: number, rot: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      const wg = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      wg.addColorStop(0, '#B08960');
      wg.addColorStop(0.5, '#8A633E');
      wg.addColorStop(1, '#5D4025');
      ctx.fillStyle = wg;
      ctx.strokeStyle = '#4A311A';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 232, 195, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-w * 0.2, -h * 0.36);
      ctx.lineTo(-w * 0.2, h * 0.36);
      ctx.stroke();
      ctx.restore();
    };

    drawTimber(50, 78, 16, 52, -0.16);
    drawTimber(124, 84, 16, 48, 0.22);
    drawTimber(88, 92, 92, 14, -0.07);

    // Tangled bramble stems & wild olive-green leaves
    ctx.strokeStyle = '#5E492F';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(42, 98);
    ctx.bezierCurveTo(68, 66, 106, 72, 134, 96);
    ctx.moveTo(54, 104);
    ctx.quadraticCurveTo(88, 84, 120, 106);
    ctx.stroke();

    for (const [lx, ly, r, col] of [
      [58, 84, 9, '#5E8540'], [84, 78, 10, '#4E7736'], [108, 84, 9, '#6C9446'], [124, 96, 8, '#557E3B'],
    ] as const) {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#2B4720';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(lx, ly, r, r * 0.65, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });

  make('slot_passage_after', 176, 140, (ctx) => {
    // Warm sunlit contact shadow
    const sh = ctx.createRadialGradient(88, 108, 14, 88, 108, 74);
    sh.addColorStop(0, 'rgba(24, 48, 18, 0.32)');
    sh.addColorStop(0.75, 'rgba(24, 48, 18, 0.12)');
    sh.addColorStop(1, 'rgba(24, 48, 18, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(88, 108, 74, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Beveled sunlit limestone stepping stones leading into the garden
    for (const [sx, sy, rx, ry] of [[62, 100, 21, 11], [94, 88, 22, 11.5], [116, 74, 18, 9.5]]) {
      // Stone bevel side
      ctx.fillStyle = '#A89370';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 3.5, rx, ry, -0.18, 0, Math.PI * 2);
      ctx.fill();
      // Top sunlit slab
      const sg = ctx.createLinearGradient(sx - rx, sy - ry, sx + rx, sy + ry);
      sg.addColorStop(0, '#FBF1D8');
      sg.addColorStop(0.55, '#E6D3AF');
      sg.addColorStop(1, '#C5AF89');
      ctx.fillStyle = sg;
      ctx.strokeStyle = '#7C6849';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Restored carved oak entrance posts with chamfered caps & sunlit left face
    for (const px of [30, 128]) {
      const pg = ctx.createLinearGradient(px, 46, px + 18, 104);
      pg.addColorStop(0, '#E0A660');
      pg.addColorStop(0.45, '#B67738');
      pg.addColorStop(1, '#75481E');
      ctx.fillStyle = pg;
      ctx.strokeStyle = '#533214';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(px, 48, 18, 56, 4);
      ctx.fill();
      ctx.stroke();
      // Carved cap
      ctx.fillStyle = '#F2C57C';
      ctx.beginPath();
      ctx.roundRect(px - 3, 43, 24, 9, 3);
      ctx.fill();
      ctx.stroke();
      // Subtle wood grain lines
      ctx.strokeStyle = 'rgba(72, 42, 14, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px + 6, 56);
      ctx.lineTo(px + 6, 98);
      ctx.moveTo(px + 12, 58);
      ctx.lineTo(px + 12, 96);
      ctx.stroke();
    }

    // Lush spontaneous white daisies & mossy tufts framing both posts
    for (const [gx, gy] of [[44, 104], [126, 102], [28, 98], [144, 96]]) {
      ctx.fillStyle = '#5CA03E';
      ctx.beginPath();
      ctx.ellipse(gx, gy + 3, 12, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const [dx, dy] of [[42, 102], [50, 107], [124, 100], [134, 95], [30, 96]]) {
      ctx.fillStyle = '#FFFDF6';
      ctx.strokeStyle = 'rgba(130, 112, 82, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(dx, dy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F4BB42';
      ctx.beginPath();
      ctx.arc(dx, dy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // J02: Central Alley before + 3 painterly variants
  make('slot_allee_before', 228, 126, (ctx) => {
    const dirt = ctx.createRadialGradient(114, 66, 16, 114, 66, 102);
    dirt.addColorStop(0, 'rgba(146, 114, 72, 0.56)');
    dirt.addColorStop(0.68, 'rgba(124, 98, 60, 0.30)');
    dirt.addColorStop(1, 'rgba(124, 98, 60, 0)');
    ctx.fillStyle = dirt;
    ctx.beginPath();
    ctx.ellipse(114, 66, 102, 42, -0.08, 0, Math.PI * 2);
    ctx.fill();

    const stones: Array<[number, number, number, number, number]> = [
      [58, 70, 17, 9.5, -0.15],
      [96, 60, 20, 10.5, 0.12],
      [134, 68, 18, 9.5, -0.08],
      [168, 56, 16, 8.5, 0.18],
      [80, 78, 13, 7.5, 0.05],
    ];
    for (const [x, y, rx, ry, rot] of stones) {
      const sg = ctx.createLinearGradient(x - rx, y - ry, x + rx, y + ry);
      sg.addColorStop(0, '#DAC9AB');
      sg.addColorStop(1, '#A59376');
      ctx.fillStyle = sg;
      ctx.strokeStyle = '#6E5D46';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(80, 62, 38, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x - rx * 0.38, y - 2);
      ctx.lineTo(x + rx * 0.22, y + 3);
      ctx.stroke();
    }

    ctx.strokeStyle = '#4B8237';
    ctx.lineWidth = 2.4;
    for (const [gx, gy] of [[74, 64], [116, 70], [150, 62], [46, 74], [180, 60]]) {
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

  const drawAlleyVariant = (
    key: string,
    lightCol: string,
    midCol: string,
    darkCol: string,
    stroke: string,
    style: 'stone' | 'wood' | 'gravel',
  ) => {
    make(key, 228, 126, (ctx) => {
      // Soft feathered sunlit bed beneath the restored path
      const bed = ctx.createRadialGradient(114, 66, 20, 114, 66, 106);
      bed.addColorStop(0, 'rgba(96, 128, 54, 0.34)');
      bed.addColorStop(0.75, 'rgba(96, 128, 54, 0.14)');
      bed.addColorStop(1, 'rgba(96, 128, 54, 0)');
      ctx.fillStyle = bed;
      ctx.beginPath();
      ctx.ellipse(114, 66, 106, 42, -0.08, 0, Math.PI * 2);
      ctx.fill();

      if (style === 'gravel') {
        const gg = ctx.createLinearGradient(30, 32, 198, 96);
        gg.addColorStop(0, lightCol);
        gg.addColorStop(0.55, midCol);
        gg.addColorStop(1, darkCol);
        ctx.fillStyle = gg;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(114, 64, 96, 33, -0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Warm gravel texture flecks & edging pebbles
        for (let i = 0; i < 36; i++) {
          ctx.fillStyle = i % 3 === 0 ? '#FFF7DE' : i % 2 === 0 ? '#C9A96E' : '#A98A54';
          ctx.beginPath();
          ctx.ellipse(
            38 + ((i * 29) % 150),
            44 + ((i * 19) % 38),
            2.8,
            1.8,
            i * 0.4,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      } else {
        const slabs: Array<[number, number, number, number]> = [
          [44, 74, 22, 12.5], [80, 68, 24, 13.5], [118, 62, 24, 13.5],
          [156, 58, 22, 12.5], [188, 52, 18, 10.5], [64, 84, 17, 9.5], [136, 76, 19, 10],
        ];
        for (const [x, y, rx, ry] of slabs) {
          // 3D bevel edge underneath
          ctx.fillStyle = darkCol;
          ctx.beginPath();
          ctx.ellipse(x, y + 3.5, rx, ry, -0.1, 0, Math.PI * 2);
          ctx.fill();

          const g = ctx.createLinearGradient(x - rx, y - ry, x + rx, y + ry);
          g.addColorStop(0, lightCol);
          g.addColorStop(0.6, midCol);
          g.addColorStop(1, darkCol);
          ctx.fillStyle = g;
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(x, y, rx, ry, -0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          if (style === 'wood') {
            ctx.strokeStyle = 'rgba(84, 48, 18, 0.42)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(x, y, rx * 0.62, ry * 0.62, -0.1, 0, Math.PI * 2);
            ctx.ellipse(x, y, rx * 0.3, ry * 0.3, -0.1, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            // Sunlit top-left highlight glint on warm limestone
            ctx.fillStyle = 'rgba(255, 252, 240, 0.38)';
            ctx.beginPath();
            ctx.ellipse(x - rx * 0.25, y - ry * 0.25, rx * 0.38, ry * 0.24, -0.15, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      // Small bright grass & thyme sprigs tucked along the alley edge
      for (const [gx, gy] of [[34, 82], [98, 82], [166, 72], [116, 44]]) {
        ctx.fillStyle = '#7AB444';
        ctx.beginPath();
        ctx.ellipse(gx, gy, 7, 3.8, -0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  };
  drawAlleyVariant('slot_allee_allee_pierre', '#FCF2DA', '#E7D4B0', '#BFA780', '#7B684A', 'stone');
  drawAlleyVariant('slot_allee_allee_bois', '#D9A060', '#B6763C', '#7D4B20', '#543215', 'wood');
  drawAlleyVariant('slot_allee_allee_gravier', '#FFF6DA', '#EED8A4', '#CEB075', '#9C804D', 'gravel');

  // J03: Meadow before + 3 painterly botanical variants
  make('slot_prairie_before', 228, 146, (ctx) => {
    const soil = ctx.createRadialGradient(114, 78, 18, 114, 78, 96);
    soil.addColorStop(0, 'rgba(156, 132, 78, 0.56)');
    soil.addColorStop(0.68, 'rgba(132, 124, 68, 0.32)');
    soil.addColorStop(1, 'rgba(132, 124, 68, 0)');
    ctx.fillStyle = soil;
    ctx.beginPath();
    ctx.ellipse(114, 78, 96, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#C7B89A';
    ctx.strokeStyle = '#75664C';
    ctx.lineWidth = 2;
    for (const [px, py] of [[52, 74], [74, 100], [156, 96], [172, 70], [114, 48]]) {
      ctx.beginPath();
      ctx.ellipse(px, py, 8.5, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (const [gx, gy, col] of [
      [76, 74, '#8A9B4C'],
      [110, 78, '#A39952'],
      [142, 72, '#7B9446'],
      [96, 94, '#9C8E4A'],
      [130, 88, '#7E9648'],
      [68, 86, '#A89B54'],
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
    make(key, 228, 146, (ctx) => {
      // Soft feathered ground shadow
      const sh = ctx.createRadialGradient(114, 84, 30, 114, 84, 104);
      sh.addColorStop(0, 'rgba(22, 52, 20, 0.32)');
      sh.addColorStop(1, 'rgba(22, 52, 20, 0)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(114, 84, 102, 50, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sunlit painterly meadow turf (top-left golden green -> deep emerald bottom-right)
      const g = ctx.createRadialGradient(94, 64, 12, 114, 78, 94);
      g.addColorStop(0, '#B5E066');
      g.addColorStop(0.55, '#72B244');
      g.addColorStop(1, '#3E7E32');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(114, 78, 90, 44, 0, 0, Math.PI * 2);
      ctx.fill();

      // Border styling with 3D depth
      if (borderStyle === 'stone') {
        for (let i = 0; i < 18; i++) {
          const a = (i * Math.PI * 2) / 18;
          const sx = 114 + Math.cos(a) * 88;
          const sy = 78 + Math.sin(a) * 43;
          ctx.fillStyle = '#8C7E68';
          ctx.beginPath();
          ctx.ellipse(sx, sy + 2.5, 11, 7, a * 0.5, 0, Math.PI * 2);
          ctx.fill();
          const sg = ctx.createLinearGradient(sx - 8, sy - 6, sx + 8, sy + 6);
          sg.addColorStop(0, '#EFE5CF');
          sg.addColorStop(1, borderColor);
          ctx.fillStyle = sg;
          ctx.strokeStyle = '#6A5E4B';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 10.5, 6.5, a * 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (borderStyle === 'wattle') {
        ctx.strokeStyle = '#6B421F';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.ellipse(114, 80, 88, 43, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(114, 78, 88, 43, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#D9A262';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([12, 8]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Feathered naturalistic grass halo
        for (let i = 0; i < 16; i++) {
          const a = (i * Math.PI * 2) / 16;
          const gx = 114 + Math.cos(a) * 86;
          const gy = 78 + Math.sin(a) * 42;
          ctx.fillStyle = i % 2 === 0 ? '#8BC54E' : '#589B3C';
          ctx.beginPath();
          ctx.ellipse(gx, gy, 10, 6, a, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Painterly foliage tufts inside meadow
      for (const [tx, ty, col] of [
        [72, 74, '#468C36'], [104, 62, '#5BA340'], [142, 72, '#3E8232'],
        [92, 92, '#4F963A'], [134, 88, '#5DA442'], [114, 78, '#4A8E38'],
      ] as const) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(tx, ty, 16, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rich botanical wildflowers (red clover puffs, pink coneflowers, daisies & buttercups)
      const flowers: Array<[number, number, string, number]> = [
        [66, 66, '#D95F9E', 8], [88, 54, '#FFFDF5', 7], [122, 60, '#F4BB42', 7.5],
        [148, 70, '#D95F9E', 8.5], [96, 86, '#ED765C', 8], [132, 92, '#FFFDF5', 7],
        [62, 84, '#F4BB42', 7], [160, 60, '#A56CE0', 7.5], [112, 74, '#E06BA8', 8],
        [80, 74, '#ED765C', 7.5], [142, 82, '#F4BB42', 7], [116, 94, '#A56CE0', 7],
      ];
      for (const [fx, fy, fc, fr] of flowers) {
        // Petals ring
        ctx.fillStyle = fc;
        ctx.strokeStyle = 'rgba(46, 30, 16, 0.35)';
        ctx.lineWidth = 1.4;
        for (let p = 0; p < 5; p++) {
          const pa = (p * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(fx + Math.cos(pa) * (fr * 0.48), fy + Math.sin(pa) * (fr * 0.42), fr * 0.46, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(fx, fy, fr * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = fc === '#F4BB42' ? '#FFF8CC' : '#F4BB42';
        ctx.fill();
        ctx.stroke();
      }
    });
  };
  drawPrairieVariant('slot_prairie_prairie_pierre', '#C2B49A', 'stone');
  drawPrairieVariant('slot_prairie_prairie_plessis', '#A86E38', 'wattle');
  drawPrairieVariant('slot_prairie_prairie_douce', '#87BA48', 'soft');

  // J04: Hedgerow before / after
  make('slot_haie_before', 180, 120, (ctx) => {
    // Soft grounded meadow shadow blending into terrain
    const shadow = ctx.createRadialGradient(90, 94, 10, 90, 94, 78);
    shadow.addColorStop(0, 'rgba(26, 46, 18, 0.36)');
    shadow.addColorStop(1, 'rgba(26, 46, 18, 0)');
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.ellipse(90, 94, 78, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Small rustic wooden stakes with sunlit left bevel
    for (const [sx, sy] of [[40, 64], [88, 66], [136, 64]]) {
      const wood = ctx.createLinearGradient(sx, sy, sx + 9, sy);
      wood.addColorStop(0, '#B98A58');
      wood.addColorStop(1, '#7D532B');
      ctx.fillStyle = wood;
      ctx.strokeStyle = '#4A2F15';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(sx, sy, 9, 28, 3);
      ctx.fill();
      ctx.stroke();
    }

    // Painterly wild thicket clusters with radial foliage gradients
    const tufts: Array<[number, number, number, string, string]> = [
      [48, 78, 18, '#7DA84C', '#3F6630'],
      [66, 82, 15, '#8EB854', '#4B7436'],
      [112, 82, 16, '#79A249', '#3D622E'],
      [130, 76, 19, '#8AB452', '#466F34'],
      [90, 84, 15, '#96BF5C', '#4E7839'],
    ];
    for (const [x, y, r, hi, lo] of tufts) {
      const fg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.15, x, y, r);
      fg.addColorStop(0, hi);
      fg.addColorStop(1, lo);
      ctx.fillStyle = fg;
      ctx.strokeStyle = '#28471F';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Tiny spontaneous grass blades at stake bases
    ctx.strokeStyle = '#538239';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const gx of [34, 78, 102, 146]) {
      ctx.beginPath();
      ctx.moveTo(gx, 96);
      ctx.quadraticCurveTo(gx - 3, 86, gx - 6, 82);
      ctx.moveTo(gx, 96);
      ctx.quadraticCurveTo(gx + 3, 87, gx + 5, 83);
      ctx.stroke();
    }
  });

  make('slot_haie_after', 180, 120, (ctx) => {
    // Soft feathered meadow shadow
    const sh = ctx.createRadialGradient(90, 96, 12, 90, 96, 78);
    sh.addColorStop(0, 'rgba(20, 44, 18, 0.38)');
    sh.addColorStop(0.65, 'rgba(20, 44, 18, 0.16)');
    sh.addColorStop(1, 'rgba(20, 44, 18, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(90, 96, 78, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Deep shaded hedgerow under-canopy
    const backPuffs: [number, number, number, string][] = [
      [38, 78, 22, '#245832'], [64, 64, 28, '#286435'], [94, 58, 30, '#2B6937'],
      [124, 65, 27, '#255D33'], [146, 78, 21, '#20512D'],
    ];
    for (const [x, y, r, col] of backPuffs) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layered sunlit painterly foliage tufts (no heavy outlines)
    const midPuffs: [number, number, number, string, string][] = [
      [44, 74, 21, '#589C43', '#2E6A36'],
      [72, 62, 25, '#6FB049', '#387A3C'],
      [102, 60, 26, '#76B74B', '#3B7E3D'],
      [132, 70, 22, '#5BA044', '#2F6E37'],
      [88, 74, 24, '#8BC654', '#4B8E40'],
      [60, 79, 18, '#74B44B', '#3E7E3D'],
      [118, 80, 18, '#66A746', '#357239'],
    ];
    for (const [x, y, r, hi, lo] of midPuffs) {
      const g = ctx.createRadialGradient(x - r * 0.28, y - r * 0.3, 2, x, y, r);
      g.addColorStop(0, hi);
      g.addColorStop(1, lo);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sun-kissed leaf flecks along upper crown
    ctx.fillStyle = 'rgba(182, 228, 108, 0.55)';
    for (const [lx, ly, lr] of [[52, 58, 7], [76, 48, 8], [104, 46, 8], [128, 57, 6.5], [90, 62, 7]]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, lr, lr * 0.58, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Delicate hawthorn white blossoms & warm rosehip berries
    for (const [bx, by] of [[50, 65], [70, 54], [112, 55], [134, 68], [94, 72]]) {
      ctx.fillStyle = '#FFF9E6';
      for (let p = 0; p < 5; p++) {
        const a = (p * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(bx + Math.cos(a) * 3.2, by + Math.sin(a) * 3.2, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#F4BB42';
      ctx.beginPath();
      ctx.arc(bx, by, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const [rx, ry] of [[82, 56], [87, 59], [122, 74], [127, 71], [62, 77]]) {
      ctx.fillStyle = '#E05B45';
      ctx.beginPath();
      ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFA48F';
      ctx.beginPath();
      ctx.arc(rx - 1, ry - 1, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // J05: Observation Bench before + 3 painterly 3/4 slatted bench variants
  make('slot_banc_before', 162, 118, (ctx) => {
    const sh = ctx.createRadialGradient(81, 90, 8, 81, 90, 56);
    sh.addColorStop(0, 'rgba(26, 40, 18, 0.34)');
    sh.addColorStop(1, 'rgba(26, 40, 18, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(81, 90, 56, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Weathered fallen bench slats resting on grass
    const wg = ctx.createLinearGradient(40, 62, 122, 88);
    wg.addColorStop(0, '#B08F6A');
    wg.addColorStop(1, '#785B3C');
    ctx.fillStyle = wg;
    ctx.strokeStyle = '#4E3822';
    ctx.lineWidth = 2.4;
    ctx.save();
    ctx.translate(81, 76);
    ctx.rotate(-0.12);
    ctx.beginPath();
    ctx.roundRect(-42, -9, 84, 15, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(78, 84);
    ctx.rotate(0.06);
    ctx.beginPath();
    ctx.roundRect(-34, -5, 68, 11, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  const drawBenchVariant = (
    key: string,
    lightCol: string,
    mainCol: string,
    darkCol: string,
    cushionCol?: string,
  ) => {
    make(key, 162, 118, (ctx) => {
      // Feathered sunlit ground shadow
      const sh = ctx.createRadialGradient(81, 96, 10, 81, 96, 62);
      sh.addColorStop(0, 'rgba(22, 42, 16, 0.38)');
      sh.addColorStop(0.7, 'rgba(22, 42, 16, 0.14)');
      sh.addColorStop(1, 'rgba(22, 42, 16, 0)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(81, 96, 62, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rear & front legs with warm outline
      ctx.fillStyle = darkCol;
      ctx.strokeStyle = '#3D2612';
      ctx.lineWidth = 2.4;
      for (const lx of [36, 116]) {
        ctx.beginPath();
        ctx.roundRect(lx, 40, 10, 54, 3);
        ctx.fill();
        ctx.stroke();
      }

      // Slatted backrest with top-left sunlight gradient
      const backG = ctx.createLinearGradient(28, 36, 134, 62);
      backG.addColorStop(0, lightCol);
      backG.addColorStop(0.55, mainCol);
      backG.addColorStop(1, darkCol);
      ctx.fillStyle = backG;
      for (const by of [36, 48]) {
        ctx.beginPath();
        ctx.roundRect(30, by, 102, 10.5, 3.5);
        ctx.fill();
        ctx.stroke();
      }

      // 3/4 Seat deck with bevel thickness
      ctx.fillStyle = darkCol;
      ctx.beginPath();
      ctx.roundRect(24, 68, 114, 12, 4);
      ctx.fill();
      ctx.stroke();

      const seatG = ctx.createLinearGradient(24, 62, 138, 76);
      seatG.addColorStop(0, lightCol);
      seatG.addColorStop(0.7, mainCol);
      seatG.addColorStop(1, darkCol);
      ctx.fillStyle = seatG;
      ctx.beginPath();
      ctx.roundRect(24, 62, 114, 12, 4);
      ctx.fill();
      ctx.stroke();

      // Armrests
      ctx.fillStyle = mainCol;
      for (const ax of [26, 124]) {
        ctx.beginPath();
        ctx.roundRect(ax, 54, 12, 12, 4);
        ctx.fill();
        ctx.stroke();
      }

      if (cushionCol) {
        const cg = ctx.createLinearGradient(46, 54, 116, 70);
        cg.addColorStop(0, '#FFA088');
        cg.addColorStop(0.6, cushionCol);
        cg.addColorStop(1, '#BA4830');
        ctx.fillStyle = cg;
        ctx.strokeStyle = '#6E2A1A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(44, 57, 74, 13, 6);
        ctx.fill();
        ctx.stroke();
      }
    });
  };
  drawBenchVariant('slot_banc_banc_chene', '#E7B575', '#C68846', '#7A4C20');
  drawBenchVariant('slot_banc_banc_vert', '#76BC94', '#4B916B', '#25563B');
  drawBenchVariant('slot_banc_banc_pierre', '#F2E9D8', '#D6C9B2', '#8D806B', '#ED765C');

  // S01: Nettle patch before / after (never shown as trash — valued spontaneous nature!)
  make('slot_orties_before', 160, 120, (ctx) => {
    const base = ctx.createRadialGradient(80, 92, 8, 80, 92, 58);
    base.addColorStop(0, 'rgba(30, 56, 20, 0.36)');
    base.addColorStop(1, 'rgba(30, 56, 20, 0)');
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.ellipse(80, 92, 58, 19, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wild serrated green shoots with sunlit watercolor gradients & central veins
    const shoots: Array<[number, number, number, number]> = [
      [54, 78, -0.25, 0.94],
      [74, 68, -0.06, 1.08],
      [92, 72, 0.12, 1.02],
      [108, 80, 0.28, 0.9],
      [82, 82, 0.02, 0.86],
    ];
    for (const [x, y, rot, sc] of shoots) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(sc, sc);
      const lg = ctx.createLinearGradient(-10, -18, 10, 16);
      lg.addColorStop(0, '#89BF4E');
      lg.addColorStop(0.6, '#4B8A3B');
      lg.addColorStop(1, '#2D602A');
      ctx.fillStyle = lg;
      ctx.strokeStyle = '#1E461F';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -19);
      ctx.lineTo(12, -5);
      ctx.lineTo(9, 12);
      ctx.lineTo(0, 17);
      ctx.lineTo(-9, 12);
      ctx.lineTo(-12, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(218, 245, 162, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(0, 12);
      ctx.stroke();
      ctx.restore();
    }
  });

  make('slot_orties_after', 160, 120, (ctx) => {
    // Feathered wild meadow shadow
    const sh = ctx.createRadialGradient(84, 94, 10, 84, 94, 64);
    sh.addColorStop(0, 'rgba(20, 48, 18, 0.36)');
    sh.addColorStop(0.65, 'rgba(20, 48, 18, 0.14)');
    sh.addColorStop(1, 'rgba(20, 48, 18, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(84, 94, 64, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Small weathered wooden wildlife-refuge stake
    const postG = ctx.createLinearGradient(25, 62, 33, 62);
    postG.addColorStop(0, '#C78E4E');
    postG.addColorStop(1, '#7D4E21');
    ctx.fillStyle = postG;
    ctx.strokeStyle = '#4B2E12';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(26, 62, 7, 34, 2);
    ctx.fill();
    ctx.stroke();

    const signG = ctx.createLinearGradient(16, 52, 16, 70);
    signG.addColorStop(0, '#FFF6DC');
    signG.addColorStop(1, '#E6CFA0');
    ctx.fillStyle = signG;
    ctx.beginPath();
    ctx.roundRect(16, 52, 27, 17, 4);
    ctx.fill();
    ctx.stroke();
    // Tiny painted leaf emblem on sign
    ctx.fillStyle = '#4D8E3E';
    ctx.beginPath();
    ctx.ellipse(29.5, 60.5, 5, 3, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Lush painterly stinging-nettle clump (organic curved botanical leaves + stems)
    const drawNettleStalk = (bx: number, by: number, h: number, lean: number, shade: number) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(lean);
      ctx.strokeStyle = shade > 0 ? '#2E6630' : '#43833A';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(lean * 12, -h * 0.5, 0, -h);
      ctx.stroke();

      const leafPairs = [
        { y: -h * 0.34, s: 1.0 },
        { y: -h * 0.64, s: 0.88 },
        { y: -h * 0.92, s: 0.64 },
      ];
      for (const lp of leafPairs) {
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(0, lp.y);
          ctx.rotate(side * 0.72);
          ctx.scale(lp.s, lp.s);
          const lg = ctx.createLinearGradient(0, -14, 0, 4);
          lg.addColorStop(0, shade > 0 ? '#79B84E' : '#8CCB57');
          lg.addColorStop(1, shade > 0 ? '#2F6C33' : '#3C7F39');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.moveTo(0, 2);
          ctx.bezierCurveTo(side * 8, -2, side * 12, -10, side * 4, -18);
          ctx.bezierCurveTo(side * 1, -12, -side * 4, -6, 0, 2);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(210, 240, 155, 0.55)';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(side * 3.5, -13);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    };

    // Back darker stalks + front sunlit stalks
    drawNettleStalk(64, 92, 42, -0.14, 1);
    drawNettleStalk(86, 88, 48, 0.02, 1);
    drawNettleStalk(110, 92, 44, 0.14, 1);
    drawNettleStalk(56, 97, 36, -0.22, 0);
    drawNettleStalk(76, 98, 44, -0.05, 0);
    drawNettleStalk(98, 97, 42, 0.08, 0);
    drawNettleStalk(122, 98, 34, 0.22, 0);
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
    // Soft dappled ground shadow
    const sh = ctx.createRadialGradient(85, 145, 10, 85, 145, 62);
    sh.addColorStop(0, 'rgba(20, 42, 18, 0.4)');
    sh.addColorStop(0.65, 'rgba(20, 42, 18, 0.15)');
    sh.addColorStop(1, 'rgba(20, 42, 18, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(85, 145, 62, 19, 0, 0, Math.PI * 2);
    ctx.fill();

    // Multi-stemmed hazel trunks with warm bark shading
    ctx.lineCap = 'round';
    const trunks: [number, number, number, number, number][] = [
      [85, 142, 72, 108, 60],
      [85, 142, 97, 110, 110],
      [85, 142, 84, 106, 85],
    ];
    for (const [sx, sy, cx, cy, ex] of trunks) {
      ctx.strokeStyle = '#563518';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(cx, cy, ex, 82);
      ctx.stroke();
      ctx.strokeStyle = '#9B6B3B';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(sx - 1.5, sy - 2);
      ctx.quadraticCurveTo(cx - 1.5, cy, ex - 1, 84);
      ctx.stroke();
    }

    // Shaded inner canopy clusters
    for (const [x, y, r] of [[54, 78, 28], [116, 78, 28], [85, 58, 32], [85, 86, 26]]) {
      ctx.fillStyle = '#255D32';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Painterly sunlit layered hazel foliage puffs
    const puffs: [number, number, number, string, string][] = [
      [56, 74, 26, '#5EA244', '#2F6F36'],
      [114, 74, 26, '#579A41', '#2B6834'],
      [85, 52, 31, '#84C151', '#3E823C'],
      [68, 80, 24, '#8ECA56', '#4A8D3F'],
      [102, 80, 23, '#72B34B', '#38783A'],
      [84, 68, 22, '#9AD360', '#589C43'],
    ];
    for (const [x, y, r, hi, lo] of puffs) {
      const g = ctx.createRadialGradient(x - r * 0.28, y - r * 0.3, 2, x, y, r);
      g.addColorStop(0, hi);
      g.addColorStop(1, lo);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Golden-green crown highlight leaves
    ctx.fillStyle = 'rgba(202, 238, 126, 0.55)';
    for (const [lx, ly] of [[72, 42], [94, 40], [60, 62], [112, 62], [84, 58]]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 8, 4.5, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm nestled hazelnuts in leafy cups
    for (const [nx, ny] of [[66, 72], [98, 62], [108, 84], [78, 84]]) {
      ctx.fillStyle = '#538E39';
      ctx.beginPath();
      ctx.arc(nx, ny + 1, 6.2, 0, Math.PI);
      ctx.fill();
      const ng = ctx.createRadialGradient(nx - 1.5, ny - 2, 1, nx, ny, 5.2);
      ng.addColorStop(0, '#F0B65E');
      ng.addColorStop(1, '#8B4D1C');
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.arc(nx, ny, 4.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // A01: Apiary Shelter before + 3 variants
  make('slot_abri_apicole_before', 210, 150, (ctx) => {
    // Soft feathered meadow shadow
    const sh = ctx.createRadialGradient(105, 126, 12, 105, 126, 80);
    sh.addColorStop(0, 'rgba(24, 38, 16, 0.34)');
    sh.addColorStop(1, 'rgba(24, 38, 16, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(105, 126, 80, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Weathered timber posts with warm sunlit wood gradient
    const drawPost = (x: number, y: number, w: number, h: number) => {
      const g = ctx.createLinearGradient(x, y, x + w, y);
      g.addColorStop(0, '#B58D62');
      g.addColorStop(0.6, '#8F6A44');
      g.addColorStop(1, '#6B4C2E');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#462F19';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 3);
      ctx.fill();
      ctx.stroke();
    };
    drawPost(46, 66, 13, 58);
    drawPost(150, 72, 13, 52);

    // Slightly tilted aged crossbeam with climbing moss tuft
    ctx.save();
    ctx.translate(104, 68);
    ctx.rotate(0.06);
    const beam = ctx.createLinearGradient(0, -8, 0, 8);
    beam.addColorStop(0, '#BC966C');
    beam.addColorStop(1, '#7B5836');
    ctx.fillStyle = beam;
    ctx.strokeStyle = '#462F19';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-64, -7, 128, 14, 3);
    ctx.fill();
    ctx.stroke();
    // Soft moss cushion on the beam
    ctx.fillStyle = '#6FA044';
    ctx.beginPath();
    ctx.ellipse(-28, -7, 15, 5, 0, Math.PI, Math.PI * 2);
    ctx.ellipse(18, -7, 12, 4.5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Base grass & wild clover tufts anchoring posts naturally into meadow
    for (const [tx, ty] of [[42, 122], [62, 124], [144, 123], [165, 121]]) {
      ctx.fillStyle = '#63943F';
      ctx.beginPath();
      ctx.arc(tx, ty, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8BC054';
      ctx.beginPath();
      ctx.arc(tx - 2, ty - 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const drawShelterVariant = (key: string, roofCol: string, trimCol: string, greenRoof = false) => {
    make(key, 210, 150, (ctx) => {
      // Feathered meadow shadow
      const sh = ctx.createRadialGradient(105, 130, 12, 105, 130, 84);
      sh.addColorStop(0, 'rgba(20, 38, 16, 0.4)');
      sh.addColorStop(0.65, 'rgba(20, 38, 16, 0.15)');
      sh.addColorStop(1, 'rgba(20, 38, 16, 0)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(105, 130, 84, 19, 0, 0, Math.PI * 2);
      ctx.fill();

      // Warm planked back wall with soft eaves shadow
      const wallG = ctx.createLinearGradient(56, 70, 56, 124);
      wallG.addColorStop(0, '#B58955');
      wallG.addColorStop(0.25, '#DFBC86');
      wallG.addColorStop(1, '#CCA166');
      ctx.fillStyle = wallG;
      ctx.strokeStyle = '#5B3918';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(56, 72, 98, 50, 3);
      ctx.fill();
      ctx.stroke();
      // Horizontal plank grooves
      ctx.strokeStyle = 'rgba(92, 56, 22, 0.28)';
      ctx.lineWidth = 1.4;
      for (const py of [84, 96, 108]) {
        ctx.beginPath();
        ctx.moveTo(58, py);
        ctx.lineTo(152, py);
        ctx.stroke();
      }

      // Solid timber corner posts with cylindrical wood shading
      for (const px of [42, 154]) {
        const pg = ctx.createLinearGradient(px, 62, px + 14, 62);
        pg.addColorStop(0, '#D49A57');
        pg.addColorStop(0.55, '#AD7338');
        pg.addColorStop(1, '#7A4D20');
        ctx.fillStyle = pg;
        ctx.strokeStyle = '#4F2F12';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(px, 62, 14, 66, 3);
        ctx.fill();
        ctx.stroke();
      }

      // Roof eaves drop shadow onto wall
      ctx.fillStyle = 'rgba(38, 22, 8, 0.24)';
      ctx.fillRect(42, 66, 126, 9);

      // Pitched shingle roof with gradient depth
      const rg = ctx.createLinearGradient(105, 20, 105, 70);
      rg.addColorStop(0, roofCol);
      rg.addColorStop(1, '#7D4D23');
      ctx.fillStyle = greenRoof ? roofCol : rg;
      ctx.strokeStyle = '#4F2F12';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(22, 68);
      ctx.lineTo(105, 20);
      ctx.lineTo(188, 68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle shingle texture lines
      ctx.strokeStyle = 'rgba(255, 245, 218, 0.22)';
      ctx.lineWidth = 1.5;
      for (const [yOff, span] of [[38, 32], [50, 54], [61, 74]]) {
        ctx.beginPath();
        ctx.moveTo(105 - span, yOff);
        ctx.lineTo(105 + span, yOff);
        ctx.stroke();
      }

      // Sunlit ridge fascia trim
      ctx.strokeStyle = trimCol;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(29, 64);
      ctx.lineTo(105, 23);
      ctx.lineTo(181, 64);
      ctx.stroke();

      if (greenRoof) {
        for (const [fx, fy] of [[78, 44], [105, 36], [132, 46], [92, 54], [120, 54]]) {
          ctx.fillStyle = '#F7C948';
          ctx.beginPath();
          ctx.arc(fx, fy, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Base grass tufts rooting posts into meadow
      for (const [gx, gy] of [[39, 126], [58, 127], [150, 127], [170, 126]]) {
        ctx.fillStyle = '#5E9841';
        ctx.beginPath();
        ctx.arc(gx, gy, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8BC455';
        ctx.beginPath();
        ctx.arc(gx - 1.5, gy - 1.8, 3, 0, Math.PI * 2);
        ctx.fill();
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
    // Soft feathered meadow foliage bed (blends organically into terrain without hard oval edges)
    const bed = ctx.createRadialGradient(95, 76, 12, 95, 76, 82);
    bed.addColorStop(0, 'rgba(62, 124, 52, 0.72)');
    bed.addColorStop(0.68, 'rgba(72, 134, 58, 0.42)');
    bed.addColorStop(1, 'rgba(72, 134, 58, 0)');
    ctx.fillStyle = bed;
    ctx.beginPath();
    ctx.ellipse(95, 76, 82, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Silvery-green lavender foliage tufts
    for (const [tx, ty, r] of [[44, 78, 16], [68, 72, 18], [96, 70, 20], [124, 73, 18], [146, 80, 15], [82, 86, 16], [114, 86, 16]]) {
      const g = ctx.createRadialGradient(tx - 3, ty - 4, 2, tx, ty, r);
      g.addColorStop(0, '#78AD66');
      g.addColorStop(1, '#3D6F3D');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(tx, ty, r, r * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Naturalistic clustered lavender flower spikes with stems & florets
    const spikes: [number, number, number][] = [
      [42, 72, -0.18], [56, 65, -0.1], [70, 60, -0.05], [86, 56, 0.02],
      [102, 58, 0.06], [118, 62, 0.1], [134, 68, 0.14], [148, 74, 0.2],
      [64, 80, -0.08], [94, 76, 0.0], [124, 81, 0.1],
    ];
    for (const [x, y, tilt] of spikes) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);
      ctx.strokeStyle = '#4B7D46';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.lineTo(0, -18);
      ctx.stroke();
      // Tiered lavender florets
      const florets: [number, number, number, string][] = [
        [-2.2, -7, 3.2, '#7D52C4'], [2.2, -8, 3.2, '#9267D9'],
        [-2, -13, 3.0, '#9B72E3'], [2, -14, 2.8, '#B490F0'],
        [0, -18.5, 2.6, '#CBB0FA'],
      ];
      for (const [fx, fy, fr, col] of florets) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(fx, fy, fr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Warm golden chamomile & coreopsis meadow blossoms nestled among lavender
    for (const [x, y] of [[52, 82], [78, 76], [108, 74], [138, 82], [90, 88]]) {
      ctx.fillStyle = '#F7C948';
      for (let p = 0; p < 6; p++) {
        const a = (p * Math.PI * 2) / 6;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 3.5, y + Math.sin(a) * 3.5, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#C96D1C';
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // A03: First Beehive before + 3 painterly 3/4 isometric hive variants (matching reference triptych!)
  make('slot_ruche_1_before', 152, 152, (ctx) => {
    const sh = ctx.createRadialGradient(76, 118, 10, 76, 118, 48);
    sh.addColorStop(0, 'rgba(24, 40, 16, 0.34)');
    sh.addColorStop(1, 'rgba(24, 40, 16, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(76, 118, 48, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Prepared timber stand ready to receive the first hive
    const g = ctx.createLinearGradient(36, 92, 116, 116);
    g.addColorStop(0, '#CFA068');
    g.addColorStop(1, '#8C5E2E');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#4E3114';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(40, 102, 9, 16, 2);
    ctx.roundRect(103, 102, 9, 16, 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(34, 92, 84, 14, 4);
    ctx.fill();
    ctx.stroke();
  });

  const drawHiveVariant = (
    key: string,
    lightCol: string,
    bodyCol: string,
    shadeCol: string,
    roofLight: string,
    roofCol: string,
    emblem: 'bee' | 'flower' | 'comb',
  ) => {
    make(key, 152, 152, (ctx) => {
      // Feathered sunlit ground shadow
      const sh = ctx.createRadialGradient(76, 128, 10, 76, 128, 56);
      sh.addColorStop(0, 'rgba(20, 38, 14, 0.42)');
      sh.addColorStop(0.7, 'rgba(20, 38, 14, 0.16)');
      sh.addColorStop(1, 'rgba(20, 38, 14, 0)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(76, 128, 56, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Mortised timber stand & legs
      ctx.fillStyle = '#7E5124';
      ctx.strokeStyle = '#43270E';
      ctx.lineWidth = 2.4;
      for (const lx of [42, 98]) {
        ctx.beginPath();
        ctx.roundRect(lx, 104, 11, 24, 3);
        ctx.fill();
        ctx.stroke();
      }
      // Landing board platform
      const platG = ctx.createLinearGradient(34, 98, 118, 110);
      platG.addColorStop(0, '#E0B26E');
      platG.addColorStop(1, '#9A6630');
      ctx.fillStyle = platG;
      ctx.beginPath();
      ctx.roundRect(34, 98, 84, 10, 3.5);
      ctx.fill();
      ctx.stroke();

      // Main hive body (sunlit front-left + slightly shaded right plank side for 3/4 depth)
      const bodyG = ctx.createLinearGradient(36, 48, 116, 102);
      bodyG.addColorStop(0, lightCol);
      bodyG.addColorStop(0.58, bodyCol);
      bodyG.addColorStop(1, shadeCol);
      ctx.fillStyle = bodyG;
      ctx.beginPath();
      ctx.roundRect(38, 48, 76, 54, 5);
      ctx.fill();
      ctx.stroke();

      // Subtle right-hand shadow face
      ctx.fillStyle = 'rgba(48, 24, 6, 0.14)';
      ctx.fillRect(96, 50, 16, 50);

      // Slatted super seams & handholds
      ctx.strokeStyle = 'rgba(66, 36, 12, 0.55)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(39, 67);
      ctx.lineTo(113, 67);
      ctx.moveTo(39, 85);
      ctx.lineTo(113, 85);
      ctx.stroke();
      // Entrance slit above landing board
      ctx.fillStyle = '#3B200B';
      ctx.beginPath();
      ctx.roundRect(54, 94, 44, 6, 2);
      ctx.fill();

      // Emblem on center super
      if (emblem === 'bee') {
        ctx.fillStyle = '#4A2B10';
        ctx.beginPath();
        ctx.ellipse(76, 76, 9, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FCE27C';
        ctx.fillRect(72, 71, 3, 10);
        ctx.fillRect(77, 71, 3, 10);
        ctx.fillStyle = 'rgba(255, 250, 224, 0.9)';
        ctx.beginPath();
        ctx.ellipse(72, 70, 5.5, 3, -0.45, 0, Math.PI * 2);
        ctx.ellipse(80, 70, 5.5, 3, 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else if (emblem === 'flower') {
        ctx.fillStyle = '#FFFDF5';
        for (let p = 0; p < 5; p++) {
          const a = (p * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(76 + Math.cos(a) * 5.2, 76 + Math.sin(a) * 5.2, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#F4BB42';
        ctx.beginPath();
        ctx.arc(76, 76, 3.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#FCE27C';
        ctx.lineWidth = 2.2;
        for (const [hx, hy] of [[70, 76], [82, 76], [76, 70]]) {
          ctx.beginPath();
          ctx.arc(hx, hy, 4.2, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Overhanging pitched roof with sunlit left slope & cast shadow under eaves
      ctx.fillStyle = 'rgba(42, 22, 8, 0.22)';
      ctx.fillRect(38, 49, 76, 6);

      const roofG = ctx.createLinearGradient(24, 24, 128, 54);
      roofG.addColorStop(0, roofLight);
      roofG.addColorStop(0.55, roofCol);
      roofG.addColorStop(1, '#4A2C16');
      ctx.fillStyle = roofG;
      ctx.strokeStyle = '#43270E';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(26, 52);
      ctx.lineTo(76, 22);
      ctx.lineTo(126, 52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sunlit roof ridge highlight
      ctx.strokeStyle = 'rgba(255, 245, 214, 0.55)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(32, 48);
      ctx.lineTo(76, 25);
      ctx.stroke();
    });
  };
  drawHiveVariant('slot_ruche_1_ruche_miel', '#FCE07A', '#EEAE38', '#BD7D1E', '#C98A46', '#945B22', 'bee');
  drawHiveVariant('slot_ruche_1_ruche_lagon', '#8CD2D8', '#54A4AA', '#327278', '#6B99A2', '#35666E', 'flower');
  drawHiveVariant('slot_ruche_1_ruche_ocre', '#F79D82', '#E56D52', '#AC3F28', '#D97B54', '#983924', 'comb');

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

  // === 6. ORGANIC LIVING WORLD WILDLIFE & FLORA MINIATURES (72x72, ZERO sticker discs!) ===
  const drawLivingSpecies = (id: string, drawBody: (ctx: CanvasRenderingContext2D) => void) => {
    make(`world_${id}`, 72, 72, (ctx) => {
      ctx.save();
      // Soft feathered ground/perch contact shadow integrating the creature directly onto the meadow
      const sh = ctx.createRadialGradient(36, 56, 3, 36, 56, 22);
      sh.addColorStop(0, 'rgba(18, 36, 14, 0.38)');
      sh.addColorStop(0.6, 'rgba(18, 36, 14, 0.14)');
      sh.addColorStop(1, 'rgba(18, 36, 14, 0)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(36, 56, 22, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawBody(ctx);
      ctx.restore();
    });
  };

  // Pâquerette — natural sunlit cluster of wild meadow daisies
  drawLivingSpecies('paquerette', (ctx) => {
    // Low leafy rosette
    ctx.fillStyle = '#4B8E38';
    ctx.strokeStyle = '#244F1E';
    ctx.lineWidth = 1.4;
    for (const [lx, ly, rot] of [[24, 50, -0.5], [48, 50, 0.5], [36, 52, 0]]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 10, 4.5, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Delicate stalks
    ctx.strokeStyle = '#3B7830';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(35, 51);
    ctx.quadraticCurveTo(33, 40, 36, 30);
    ctx.moveTo(38, 51);
    ctx.quadraticCurveTo(46, 44, 50, 38);
    ctx.moveTo(32, 51);
    ctx.quadraticCurveTo(25, 45, 22, 40);
    ctx.stroke();

    const drawDaisy = (cx: number, cy: number, s: number) => {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#FFF8E8';
        ctx.strokeStyle = 'rgba(140, 122, 92, 0.45)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 8 * s, cy + Math.sin(a) * 8 * s, 5.2 * s, 2.5 * s, a, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      const cg = ctx.createRadialGradient(cx - 1.5, cy - 1.5, 1, cx, cy, 5.5 * s);
      cg.addColorStop(0, '#FFF18A');
      cg.addColorStop(0.65, '#F4BB42');
      cg.addColorStop(1, '#B87612');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, cy, 5 * s, 0, Math.PI * 2);
      ctx.fill();
    };
    drawDaisy(22, 39, 0.72);
    drawDaisy(50, 37, 0.76);
    drawDaisy(36, 28, 1.05);
  });

  // Trèfle des prés — lush purple-pink clover blossoms with trifoliate leaves
  drawLivingSpecies('trefle_pres', (ctx) => {
    ctx.strokeStyle = '#347434';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(36, 54);
    ctx.quadraticCurveTo(34, 42, 36, 28);
    ctx.moveTo(36, 52);
    ctx.quadraticCurveTo(46, 44, 51, 36);
    ctx.stroke();
    // Trifoliate leaves with pale chevron
    for (const [lx, ly, rot] of [[24, 46, -0.45], [48, 48, 0.4], [36, 51, 0.05]]) {
      ctx.fillStyle = '#529B3F';
      ctx.strokeStyle = '#204A22';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 9.5, 6, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(220, 248, 180, 0.72)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(lx - 4, ly + 1);
      ctx.quadraticCurveTo(lx, ly - 2.5, lx + 4, ly + 1);
      ctx.stroke();
    }
    const drawCloverHead = (cx: number, cy: number, r: number) => {
      const offsets = [[-5, 3], [5, 3], [-6, -2], [6, -2], [0, -5], [0, 2]];
      for (const [ox, oy] of offsets) {
        const g = ctx.createRadialGradient(cx + ox - 1, cy + oy - 1, 1, cx + ox, cy + oy, r);
        g.addColorStop(0, '#FFBCE0');
        g.addColorStop(0.55, '#DC62A2');
        g.addColorStop(1, '#8C2A5E');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    drawCloverHead(50, 35, 4.4);
    drawCloverHead(36, 26, 6.2);
  });

  // Coccinelle — glossy scarlet 7-spot ladybird perched on a sunlit green leaf
  drawLivingSpecies('coccinelle', (ctx) => {
    // Perched leaf base
    const lg = ctx.createLinearGradient(14, 34, 58, 56);
    lg.addColorStop(0, '#96D052');
    lg.addColorStop(1, '#367532');
    ctx.fillStyle = lg;
    ctx.strokeStyle = '#1E4A22';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(36, 46, 21, 10, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glossy domed red shell
    const bg = ctx.createRadialGradient(31, 31, 2, 36, 38, 16);
    bg.addColorStop(0, '#FF7B6B');
    bg.addColorStop(0.42, '#E2352C');
    bg.addColorStop(1, '#8A1514');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#2A1410';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(36, 38, 13, 14.5, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wing seam & head
    ctx.strokeStyle = '#221410';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(38, 25);
    ctx.lineTo(34, 51);
    ctx.stroke();
    ctx.fillStyle = '#231A17';
    ctx.beginPath();
    ctx.ellipse(39, 23, 7, 5, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF7E4';
    ctx.beginPath();
    ctx.arc(36, 22, 1.5, 0, Math.PI * 2);
    ctx.arc(42, 23, 1.5, 0, Math.PI * 2);
    ctx.fill();
    // Classic black spots
    ctx.fillStyle = '#1E1512';
    for (const [dx, dy, r] of [[30, 34, 2.3], [42, 36, 2.3], [31, 43, 2.1], [41, 44, 2.1], [36.5, 31, 2.1]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Specular shell highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.ellipse(31, 31, 3.6, 1.8, -0.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Rougegorge familier — plump sunlit robin perched freely (no badge!)
  drawLivingSpecies('rougegorge', (ctx) => {
    // Slender legs
    ctx.strokeStyle = '#4B3624';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, 48);
    ctx.lineTo(30, 56);
    ctx.moveTo(40, 48);
    ctx.lineTo(42, 56);
    ctx.stroke();
    // Tail feathers
    ctx.fillStyle = '#6B4F35';
    ctx.strokeStyle = '#3B2818';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(22, 38);
    ctx.lineTo(10, 32);
    ctx.lineTo(13, 41);
    ctx.lineTo(25, 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Olive-brown plump body
    const bodyG = ctx.createRadialGradient(32, 30, 3, 35, 37, 19);
    bodyG.addColorStop(0, '#B08A64');
    bodyG.addColorStop(0.65, '#856241');
    bodyG.addColorStop(1, '#553B24');
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = '#3B2817';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(36, 37, 16, 14, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Signature glowing orange-red breast
    const breastG = ctx.createRadialGradient(41, 33, 2, 42, 36, 12);
    breastG.addColorStop(0, '#FF9458');
    breastG.addColorStop(0.55, '#EB5E2E');
    breastG.addColorStop(1, '#B83D18');
    ctx.fillStyle = breastG;
    ctx.beginPath();
    ctx.ellipse(42, 35, 9.5, 10.5, 0.15, 0, Math.PI * 2);
    ctx.fill();
    // Wing detail
    ctx.fillStyle = '#735335';
    ctx.beginPath();
    ctx.ellipse(29, 38, 10, 6.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Bright dark eye + crisp beak
    ctx.fillStyle = '#1D140E';
    ctx.beginPath();
    ctx.arc(43, 28, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(43.8, 27.2, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3A2A1D';
    ctx.beginPath();
    ctx.moveTo(50, 29);
    ctx.lineTo(58, 31.5);
    ctx.lineTo(50, 34);
    ctx.closePath();
    ctx.fill();
  });

  // Ortie commune — natural serrated sunlit nettle sprig
  drawLivingSpecies('ortie', (ctx) => {
    ctx.strokeStyle = '#2B5B24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(36, 56);
    ctx.quadraticCurveTo(35, 36, 36, 16);
    ctx.stroke();
    const drawNettleLeaf = (x: number, y: number, rot: number, s: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(s, s);
      const lg = ctx.createLinearGradient(-10, -14, 10, 14);
      lg.addColorStop(0, '#AEE062');
      lg.addColorStop(0.55, '#59973A');
      lg.addColorStop(1, '#2B5E26');
      ctx.fillStyle = lg;
      ctx.strokeStyle = '#1E461D';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(6, -8);
      ctx.lineTo(10, -2);
      ctx.lineTo(9, 7);
      ctx.lineTo(0, 14);
      ctx.lineTo(-9, 7);
      ctx.lineTo(-10, -2);
      ctx.lineTo(-6, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(232, 250, 180, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(0, 11);
      ctx.stroke();
      ctx.restore();
    };
    drawNettleLeaf(24, 42, -0.75, 0.95);
    drawNettleLeaf(48, 40, 0.75, 0.95);
    drawNettleLeaf(26, 28, -0.55, 0.8);
    drawNettleLeaf(46, 26, 0.55, 0.8);
    drawNettleLeaf(36, 17, 0.05, 0.7);
  });

  // Paon-du-jour Stage 1 — caterpillars resting on a sunlit nettle leaf
  drawLivingSpecies('paon_chenilles', (ctx) => {
    const lg = ctx.createLinearGradient(12, 30, 60, 52);
    lg.addColorStop(0, '#9AD458');
    lg.addColorStop(1, '#3B7830');
    ctx.fillStyle = lg;
    ctx.strokeStyle = '#1F4B20';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(36, 44, 22, 11, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Velvety black white-speckled caterpillars curving along the leaf
    for (const [cx, cy] of [[22, 45], [28, 40], [35, 37], [42, 38], [48, 41]]) {
      ctx.strokeStyle = '#1B181A';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 3);
      ctx.lineTo(cx - 2, cy - 8);
      ctx.moveTo(cx, cy - 3);
      ctx.lineTo(cx + 2, cy - 8);
      ctx.stroke();
      ctx.fillStyle = '#211E22';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.arc(cx - 1.1, cy - 1.1, 1.05, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Paon-du-jour Stage 2 — vibrant adult butterfly with glowing peacock eyespots
  drawLivingSpecies('paon_du_jour', (ctx) => {
    const drawWing = (dir: number) => {
      ctx.save();
      ctx.translate(36, 36);
      ctx.scale(dir, 1);
      // Hindwing
      const hw = ctx.createRadialGradient(12, 8, 2, 14, 10, 16);
      hw.addColorStop(0, '#E34B32');
      hw.addColorStop(0.75, '#A6231C');
      hw.addColorStop(1, '#4C1A16');
      ctx.fillStyle = hw;
      ctx.strokeStyle = '#2B1410';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(12, 10, 12, 10, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Forewing
      const fw = ctx.createRadialGradient(14, -6, 2, 16, -6, 18);
      fw.addColorStop(0, '#F55E3B');
      fw.addColorStop(0.7, '#C22B22');
      fw.addColorStop(1, '#5C1C16');
      ctx.fillStyle = fw;
      ctx.beginPath();
      ctx.ellipse(15, -6, 15, 11.5, -0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Iconic peacock eyespot
      ctx.fillStyle = '#F7C948';
      ctx.beginPath();
      ctx.arc(17, -7, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3362B8';
      ctx.beginPath();
      ctx.arc(17, -7, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.arc(15.8, -8.2, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawWing(-1);
    drawWing(1);
    // Slender body & antennae
    ctx.fillStyle = '#261812';
    ctx.beginPath();
    ctx.ellipse(36, 37, 2.8, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#261812';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(35, 26);
    ctx.quadraticCurveTo(30, 18, 27, 16);
    ctx.moveTo(37, 26);
    ctx.quadraticCurveTo(42, 18, 45, 16);
    ctx.stroke();
  });

  // Hérisson d'Europe — cozy spiny hedgehog snuffling on the meadow floor
  drawLivingSpecies('herisson', (ctx) => {
    // Little paws
    ctx.fillStyle = '#7A593B';
    ctx.beginPath();
    ctx.ellipse(27, 52, 5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(42, 52, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Spiny back
    const sg = ctx.createRadialGradient(28, 32, 3, 32, 38, 20);
    sg.addColorStop(0, '#9A7856');
    sg.addColorStop(0.55, '#684A2F');
    sg.addColorStop(1, '#3B2616');
    ctx.fillStyle = sg;
    ctx.strokeStyle = '#2D1C10';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(32, 39, 18, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Pale banded spine strokes
    ctx.strokeStyle = '#DFC49E';
    ctx.lineWidth = 1.5;
    for (const [sx, sy] of [[21, 35], [27, 30], [34, 29], [23, 42], [31, 38], [38, 36]]) {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 5, sy + 5);
      ctx.stroke();
    }
    // Warm furry snout & face
    ctx.fillStyle = '#E6C7A0';
    ctx.strokeStyle = '#4F351F';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(41, 31);
    ctx.quadraticCurveTo(56, 35, 58, 42);
    ctx.quadraticCurveTo(51, 49, 39, 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Eye & shiny black nose
    ctx.fillStyle = '#1E140E';
    ctx.beginPath();
    ctx.arc(48, 38, 2.2, 0, Math.PI * 2);
    ctx.arc(58, 42, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(47.4, 37.3, 0.75, 0, Math.PI * 2);
    ctx.fill();
  });

  // Osmie rousse — sunlit foxy-red solitary mason bee
  drawLivingSpecies('osmie', (ctx) => {
    // Translucent veined wings
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.strokeStyle = '#6A868B';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(30, 26, 11, 5.2, -0.5, 0, Math.PI * 2);
    ctx.ellipse(42, 26, 10, 4.8, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Golden pollen belly
    ctx.fillStyle = '#F5C438';
    ctx.beginPath();
    ctx.ellipse(36, 44, 10, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Fuzzy foxy-amber thorax & abdomen
    const fg = ctx.createRadialGradient(33, 33, 2, 37, 37, 14);
    fg.addColorStop(0, '#F5A658');
    fg.addColorStop(0.55, '#C86D24');
    fg.addColorStop(1, '#6E340E');
    ctx.fillStyle = fg;
    ctx.strokeStyle = '#4A240B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(38, 38, 12.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Head & antennae
    ctx.fillStyle = '#3B2314';
    ctx.beginPath();
    ctx.arc(24, 37, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF7E4';
    ctx.beginPath();
    ctx.arc(22.5, 35.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
  });

  // Mésange charbonnière — vibrant yellow-breasted great tit with black cap & white cheek
  drawLivingSpecies('mesange', (ctx) => {
    ctx.strokeStyle = '#454C52';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(33, 48);
    ctx.lineTo(31, 56);
    ctx.moveTo(40, 48);
    ctx.lineTo(42, 56);
    ctx.stroke();
    // Blue-grey tail
    ctx.fillStyle = '#536A7D';
    ctx.strokeStyle = '#263440';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(22, 38);
    ctx.lineTo(10, 35);
    ctx.lineTo(12, 43);
    ctx.lineTo(25, 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lemon-yellow breast
    const bg = ctx.createRadialGradient(39, 34, 2, 36, 39, 16);
    bg.addColorStop(0, '#FFF28A');
    bg.addColorStop(0.6, '#ECC636');
    bg.addColorStop(1, '#B38914');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#3A2D14';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(36, 39, 15, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Olive mantle & blue-grey folded wing
    ctx.fillStyle = '#6B9648';
    ctx.beginPath();
    ctx.ellipse(31, 35, 10, 7, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Signature black tie stripe
    ctx.strokeStyle = '#1D2228';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(43, 35);
    ctx.quadraticCurveTo(40, 43, 37, 50);
    ctx.stroke();
    // Black cap + crisp white cheek + beak
    ctx.fillStyle = '#1D2228';
    ctx.beginPath();
    ctx.arc(44, 27, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(45.5, 29.5, 5, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2E3236';
    ctx.beginPath();
    ctx.moveTo(52, 27);
    ctx.lineTo(59, 29);
    ctx.lineTo(52, 31.5);
    ctx.closePath();
    ctx.fill();
  });

  // Noisetier commun — sunlit twin hazelnuts nestled in fringed green husks
  drawLivingSpecies('noisetier', (ctx) => {
    // Rounded hazel leaves behind
    for (const [lx, ly, rot] of [[24, 30, -0.45], [48, 28, 0.45]]) {
      const lg = ctx.createLinearGradient(lx - 10, ly - 10, lx + 10, ly + 10);
      lg.addColorStop(0, '#9AD258');
      lg.addColorStop(1, '#316C2E');
      ctx.fillStyle = lg;
      ctx.strokeStyle = '#1E4A22';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 13, 9.5, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    const drawNut = (x: number, y: number, rot: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      // Leafy husk
      ctx.fillStyle = '#7FB644';
      ctx.strokeStyle = '#255226';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-10, -7);
      ctx.lineTo(-4, -13);
      ctx.lineTo(0, -8);
      ctx.lineTo(5, -13);
      ctx.lineTo(10, -6);
      ctx.lineTo(8, 5);
      ctx.lineTo(-8, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glossy nut
      const ng = ctx.createRadialGradient(-3, 2, 1.5, 0, 6, 11);
      ng.addColorStop(0, '#F0BD68');
      ng.addColorStop(0.55, '#BE7A2B');
      ng.addColorStop(1, '#6C3C10');
      ctx.fillStyle = ng;
      ctx.strokeStyle = '#4B2A0B';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 6, 8.8, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 246, 210, 0.65)';
      ctx.beginPath();
      ctx.ellipse(-3, 3, 2.2, 4.2, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawNut(29, 39, -0.18);
    drawNut(45, 37, 0.22);
  });

  // Bourdon terrestre — plump velvety buff-tailed bumblebee
  drawLivingSpecies('bourdon', (ctx) => {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.strokeStyle = '#5C747C';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(29, 25, 11, 5.5, -0.45, 0, Math.PI * 2);
    ctx.ellipse(42, 25, 10.5, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Velvety plump rounded body
    ctx.fillStyle = '#231F1B';
    ctx.strokeStyle = '#110E0B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(37, 38, 16, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Golden ochre bands + buff-white tail
    ctx.fillStyle = '#F3BA36';
    ctx.fillRect(27, 28, 7, 20);
    ctx.fillRect(39, 28, 6, 20);
    ctx.fillStyle = '#FBF2DA';
    ctx.beginPath();
    ctx.ellipse(49, 38, 4.8, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.fillStyle = '#1D1916';
    ctx.beginPath();
    ctx.arc(21, 38, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF7E4';
    ctx.beginPath();
    ctx.arc(19.5, 36.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
  });

  // Abeille mellifère — sunlit golden honeybee with delicate translucent wings
  drawLivingSpecies('abeille_mellifere', (ctx) => {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
    ctx.strokeStyle = '#6A838A';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(31, 26, 11, 5, -0.42, 0, Math.PI * 2);
    ctx.ellipse(42, 26, 10, 4.6, 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const bg = ctx.createRadialGradient(34, 34, 2, 38, 38, 15);
    bg.addColorStop(0, '#FFE478');
    bg.addColorStop(0.55, '#F2B434');
    bg.addColorStop(1, '#B37010');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#3B230A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(38, 38, 14, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Dark stripes
    ctx.fillStyle = '#331E09';
    ctx.fillRect(33, 29.5, 3.6, 17);
    ctx.fillRect(40.5, 30, 3.6, 16);
    // Head & glint
    ctx.fillStyle = '#2E1B08';
    ctx.beginPath();
    ctx.arc(23, 38, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF7E4';
    ctx.beginPath();
    ctx.arc(21.5, 36.5, 1.2, 0, Math.PI * 2);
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

  make('zone_plaque', 292, 86, (ctx) => {
    // Drop shadow
    ctx.fillStyle = 'rgba(34, 20, 8, 0.28)';
    ctx.beginPath();
    ctx.roundRect(6, 10, 280, 68, 18);
    ctx.fill();

    // Warm cream parchment board framed in carved oak wood
    const bg = ctx.createLinearGradient(0, 4, 0, 72);
    bg.addColorStop(0, '#FFFDF6');
    bg.addColorStop(1, '#F3E1B9');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#845222';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.roundRect(6, 4, 280, 68, 18);
    ctx.fill();
    ctx.stroke();

    // Subtle inner golden trim with generous breathing room for 2-line French text
    ctx.strokeStyle = 'rgba(232, 174, 52, 0.58)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(13, 11, 266, 54, 12);
    ctx.stroke();

    // Tiny botanical leaf flourishes on left & right inner edges
    for (const [lx, dir] of [[24, 1], [268, -1]]) {
      ctx.save();
      ctx.translate(lx, 38);
      ctx.scale(dir, 1);
      ctx.fillStyle = '#6FA642';
      ctx.beginPath();
      ctx.ellipse(0, -4, 5.5, 2.8, -0.5, 0, Math.PI * 2);
      ctx.ellipse(0, 4, 5.5, 2.8, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });

  // Delicate ambient meadow butterfly for living garden atmosphere
  make('ambient_butterfly', 32, 26, (ctx) => {
    ctx.fillStyle = '#F7B73B';
    ctx.strokeStyle = '#6E3C12';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(10, 10, 7.5, 5.5, -0.45, 0, Math.PI * 2);
    ctx.ellipse(22, 10, 7.5, 5.5, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF0B8';
    ctx.beginPath();
    ctx.ellipse(11, 17, 5, 4, 0.35, 0, Math.PI * 2);
    ctx.ellipse(21, 17, 5, 4, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3B2312';
    ctx.beginPath();
    ctx.ellipse(16, 13, 1.8, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Tiny ambient foraging honeybee for restored meadow & apiary
  make('ambient_bee', 24, 20, (ctx) => {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(10, 6, 4.5, 2.8, -0.4, 0, Math.PI * 2);
    ctx.ellipse(15, 6, 4.5, 2.8, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F4BB3A';
    ctx.strokeStyle = '#3A220A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(12, 12, 6.5, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2E1B08';
    ctx.fillRect(10, 8.2, 2, 7.6);
    ctx.fillRect(14, 8.5, 1.8, 7);
  });
}
