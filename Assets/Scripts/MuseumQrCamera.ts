import {MuseumQrHit, scanMuseumCodes} from "./MuseumQrDecoder";

export class MuseumQrCamera {
  private texture: Texture | null = null;
  private provider: CameraTextureProvider | null = null;
  private registration: EventRegistration | null = null;
  private camera: DeviceCamera;
  private latestPose: mat4 | null = null;
  private lastScan = -Infinity;
  private pixels = new Uint8Array(0);
  private rgba = new Uint8ClampedArray(0);

  start(head: Transform): boolean {
    try {
      const module = require("LensStudio:CameraModule") as CameraModule;
      const request = CameraModule.createCameraRequest();
      request.cameraId = CameraModule.CameraId.Right_Color;
      request.imageSmallerDimension = 640;
      this.camera = global.deviceInfoSystem.getTrackingCameraForId(request.cameraId);
      this.texture = module.requestCamera(request);
      this.provider = this.texture.control as CameraTextureProvider;
      this.registration = this.provider.onNewFrame.add(() => {
        this.latestPose = head.getWorldTransform();
      });
      this.lastScan = -Infinity;
      return true;
    } catch (error) {
      this.stop();
      print("Museum QR camera unavailable: " + error);
      return false;
    }
  }

  stop(): void {
    if (this.provider && this.registration) this.provider.onNewFrame.remove(this.registration);
    this.registration = null;
    this.provider = null;
    this.texture = null;
    this.latestPose = null;
  }

  update(now: number): {hit: MuseumQrHit; worldPosition: vec3; viewAngle: number}[] | null {
    if (!this.texture || !this.latestPose || now - this.lastScan < .2) return null;
    const headPose = this.latestPose;
    this.latestPose = null;
    this.lastScan = now;
    const width = this.texture.getWidth(), height = this.texture.getHeight();
    if (!width || !height) return [];
    if (this.pixels.length !== width * height * 4) {
      this.pixels = new Uint8Array(width * height * 4);
      this.rgba = new Uint8ClampedArray(this.pixels.length);
    }
    const copy = ProceduralTextureProvider.createFromTexture(this.texture);
    (copy.control as ProceduralTextureProvider).getPixels(0, 0, width, height, this.pixels);
    const stride = width * 4;
    for (let y = 0; y < height; y++) {
      const rowStart = (height - y - 1) * stride;
      this.rgba.set(this.pixels.subarray(rowStart, rowStart + stride), y * stride);
    }
    const sx = width / this.camera.resolution.x, sy = height / this.camera.resolution.y;
    const hits = scanMuseumCodes(this.rgba, width, height, {
      fx: this.camera.focalLength.x * sx, fy: this.camera.focalLength.y * sy,
      cx: this.camera.principalPoint.x * sx, cy: this.camera.principalPoint.y * sy,
    });
    return hits.map(hit => {
      const {x, y, z} = hit.cameraPosition;
      const referencePosition = this.camera.pose.multiplyPoint(new vec3(x, y, z));
      const viewAngle = Math.atan2(Math.hypot(referencePosition.x, referencePosition.y), -referencePosition.z);
      return {hit, worldPosition: headPose.multiplyPoint(referencePosition), viewAngle};
    });
  }
}
