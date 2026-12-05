export interface QrPoint { x: number; y: number }
export interface QrLocation {
  topLeftCorner: QrPoint;
  topRightCorner: QrPoint;
  bottomRightCorner: QrPoint;
  bottomLeftCorner: QrPoint;
}
export default function decode(data: Uint8ClampedArray, width: number, height: number,
  options: {inversionAttempts: "dontInvert"}): {data: string; location: QrLocation} | null;
