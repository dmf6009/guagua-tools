function wall() {
  const blocks = [];
  const layers = 8;

  for (let layer = 0; layer < layers; layer++) {
    const y = layer + 0.5;

    if (layer % 2 === 0) {
      for (let i = 0; i < 9; i++) {
        blocks.push({ x: -8 + i * 2, y, z: 0, w: 2, h: 1, d: 1 });
      }
    } else {
      blocks.push({ x: -8.5, y, z: 0, w: 1, h: 1, d: 1 });
      for (let i = 0; i < 8; i++) {
        blocks.push({ x: -7 + i * 2, y, z: 0, w: 2, h: 1, d: 1 });
      }
      blocks.push({ x: 8.5, y, z: 0, w: 1, h: 1, d: 1 });
    }
  }

  const topY = 8.5;
  const merlons = [-8, -4, 0, 4, 8];
  for (let i = 0; i < merlons.length; i++) {
    blocks.push({ x: merlons[i], y: topY, z: 0, w: 2, h: 1, d: 1 });
  }

  return blocks;
}

function score(start, now) {
  const moved = [];
  if (!Array.isArray(start) || !Array.isArray(now)) return moved;

  const length = Math.min(start.length, now.length);
  for (let i = 0; i < length; i++) {
    const a = start[i];
    const b = now[i];
    if (!a || !b) continue;

    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;

    if (Math.sqrt(dx * dx + dy * dy + dz * dz) > 1) {
      moved.push(i);
    }
  }

  return moved;
}

module.exports = { wall, score };
