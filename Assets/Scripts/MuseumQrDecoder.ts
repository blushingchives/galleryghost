import decode, {QrLocation} from "./ThirdParty/jsQR";

const MARKER_WIDTH_CM = 10;
const EXHIBIT_CODES: {[code: string]: string} = {
  "MG:WAVE": "great_wave",
  "MG:TREES": "wheat_field_with_cypresses",
  "MG:DAVID": "michelangelo_david",
};

export interface MuseumQrHit {
  id: string;
  distance: number;
  cameraPosition: {x: number; y: number; z: number};
}

type Point = {x: number; y: number};
export interface QrIntrinsics {fx: number; fy: number; cx: number; cy: number}

function corners(location: QrLocation): Point[] {
  return [location.topLeftCorner, location.topRightCorner,
    location.bottomRightCorner, location.bottomLeftCorner];
}

function markerPosition(points: Point[], k: QrIntrinsics): MuseumQrHit["cameraPosition"] | null {
  const [a, b, c, d] = points.map(p => ({x: (p.x - k.cx) / k.fx, y: (p.y - k.cy) / k.fy}));
  // Square-to-image homography in calibrated camera coordinates.
  const bx = b.x - c.x, by = b.y - c.y, dx = d.x - c.x, dy = d.y - c.y;
  const sx = a.x - b.x + c.x - d.x, sy = a.y - b.y + c.y - d.y;
  const determinant = bx * dy - dx * by;
  if (Math.abs(determinant) < 1e-8) return null;
  const g = (sx * dy - dx * sy) / determinant;
  const h = (bx * sy - sx * by) / determinant;
  const ux = b.x - a.x + g * b.x, uy = b.y - a.y + g * b.y;
  const vx = d.x - a.x + h * d.x, vy = d.y - a.y + h * d.y;
  const scale = 2 * MARKER_WIDTH_CM / (Math.hypot(ux, uy, g) + Math.hypot(vx, vy, h));
  const depth = scale * (1 + (g + h) / 2);
  if (!Number.isFinite(depth) || depth <= 0) return null;
  return {x: scale * (a.x + (ux + vx) / 2), y: -scale * (a.y + (uy + vy) / 2), z: -depth};
}

function eraseCode(data: Uint8ClampedArray, width: number, height: number, points: Point[]): void {
  const minY = Math.max(0, Math.ceil(Math.min(...points.map(p => p.y))));
  const maxY = Math.min(height - 1, Math.floor(Math.max(...points.map(p => p.y))));
  for (let y = minY; y <= maxY; y++) {
    const edges: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[(i + 1) % points.length];
      if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) {
        edges.push(a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y));
      }
    }
    if (edges.length !== 2) continue;
    const left = Math.max(0, Math.floor(Math.min(...edges)) - 2);
    const right = Math.min(width, Math.ceil(Math.max(...edges)) + 3);
    if (left < right) data.fill(255, (y * width + left) * 4, (y * width + right) * 4);
  }
}

/** Consumes a scratch RGBA image. Each decoded region is cleared to expose the remaining codes. */
export function scanMuseumCodes(data: Uint8ClampedArray, width: number, height: number, k: QrIntrinsics): MuseumQrHit[] {
  const hits: MuseumQrHit[] = [];
  for (let i = 0; i < 6; i++) {
    const code = decode(data, width, height, {inversionAttempts: "dontInvert"});
    if (!code) break;
    const points = corners(code.location);
    const id = Object.prototype.hasOwnProperty.call(EXHIBIT_CODES, code.data) ? EXHIBIT_CODES[code.data] : "";
    const position = id ? markerPosition(points, k) : null;
    if (position) hits.push({id, distance: Math.hypot(position.x, position.y, position.z), cameraPosition: position});
    eraseCode(data, width, height, points);
  }
  return hits.sort((a, b) => a.distance - b.distance);
}
