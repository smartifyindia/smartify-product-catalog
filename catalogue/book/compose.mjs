import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

/**
 * Composite a real product render onto a room plate. The product is fitted (never distorted)
 * inside `box` and centred in it; a soft contact shadow is cast on the wall.
 * `shadow`: { blur, dx, dy, opacity } (defaults give a gentle downward shadow).
 * Returns a JPEG buffer with the room's dimensions.
 */
export async function composite({ roomPath, productPath, box, shadow = {} }) {
  const { blur = 10, dx = 3, dy = 8, opacity = 0.3 } = shadow;
  const room = sharp(roomPath);
  const { width, height } = await room.metadata();
  const fitted = await sharp(productPath)
    .ensureAlpha()
    .resize({ width: Math.round(box.w), height: Math.round(box.h), fit: 'inside' })
    .png()
    .toBuffer();
  const pm = await sharp(fitted).metadata();
  const left = Math.round(box.x + (box.w - pm.width) / 2);
  const top = Math.round(box.y + (box.h - pm.height) / 2);

  // Shadow: the product's own alpha, flattened to warm dark, blurred, softened.
  const alpha = await sharp(fitted).extractChannel('alpha').toBuffer();
  const mk = async (b, op) => sharp({ create: { width: pm.width, height: pm.height, channels: 3, background: '#2a2018' } })
    .joinChannel(await sharp(alpha).linear(op, 0).toBuffer())
    .png().toBuffer();
  const pad = Math.ceil(blur * 3);
  const soft = await sharp(await mk(0, opacity)).extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } }).blur(Math.max(0.3, blur)).png().toBuffer();
  const contact = await sharp(await mk(0, opacity * 1.4)).extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } }).blur(Math.max(0.3, blur / 4)).png().toBuffer();

  return room
    .composite([
      { input: soft, left: left - pad + dx, top: top - pad + dy },
      { input: contact, left: left - pad + Math.round(dx / 3), top: top - pad + Math.round(dy / 3) },
      { input: fitted, left, top },
    ])
    .jpeg({ quality: 85 })
    .toBuffer();
}

/** Read rooms/manifest.json into the shape bookHtml expects: { app?, tac?, toq?, interface?, <id>? for the newer plates } with image (and half, the 800x900 single-page crop, detail, the 800x450 close-up, lead, a large explainer view, device, where the product sits in the half crop, and marks, what a Layer overlay points at, when there are ones) relative to the asset base. */
export async function loadRooms(dir) {
  const manifest = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'));
  const rooms = {};
  for (const e of manifest) rooms[e.family ?? e.id] = { image: `rooms/${e.file}`, ...(e.half ? { half: `rooms/${e.half}` } : {}), ...(e.detail ? { detail: `rooms/${e.detail}` } : {}), ...(e.lead ? { lead: `rooms/${e.lead}` } : {}), ...(e.half_device ? { device: e.half_device } : {}), ...(e.marks ? { marks: e.marks } : {}), ...(e.line ? { line: e.line } : {}) };
  return rooms;
}
