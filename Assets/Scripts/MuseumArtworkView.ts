// Artwork-local projection, original image display and calibrated detail outlines. No tour or UI state.
import {EXHIBITS, DetailId, Exhibit} from "./MuseumExhibits";
import {buildDetailRing, createDetailMaterial} from "./MuseumExhibitView";
export interface ArtworkHit {distance: number; detailId: DetailId | null; u: number; v: number;}

@component
export class MuseumArtworkView extends BaseScriptComponent {
  @input @hint("Exhibit data key") exhibitId: string = "great_wave";
  @input @hint("Displayed artwork width in centimetres; preserves original aspect") widthCm: number = 38.1;
  @input @allowUndefined @hint("Unlit image material with texture enabled") imageMaterial: Material;
  @input @allowUndefined @hint("Unlit solid material for frame and outline") solidMaterial: Material;
  @input @allowUndefined @hint("Authored local highlight root") highlightRoot: SceneObject;
  @input @allowUndefined @hint("Preview-only artwork face parent; target and cue remain outside this subtree") simulationVisualRoot: SceneObject;
  @input @hint("Legacy flat backing; disable when an authored physical frame surrounds the image") drawFrameBacking: boolean = false;
  public selectedDetailId = "";
  public heightCm = 102.5;
  private exhibit: Exhibit;
  private collider: ColliderComponent;
  private imageMesh: RenderMesh;
  private ringMesh: RenderMesh;
  private cueVisual: RenderMeshVisual;
  private boatMesh?: RenderMesh;
  private outlineScale: vec3 | null = null;
  private pulseStartedAt = 0;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.buildVisuals());
    this.createEvent("UpdateEvent").bind(() => this.updateOutlinePulse());
  }

  private buildVisuals(): void {
    this.exhibit = EXHIBITS.find(e => e.id === this.exhibitId) || EXHIBITS[0];
    this.heightCm = this.widthCm * this.exhibit.imageHeight / this.exhibit.imageWidth;
    if (!this.imageMaterial || !this.solidMaterial || !this.highlightRoot) {
      print("MuseumArtworkView: missing material or Highlight root on " + this.sceneObject.name);
      return;
    }
    const image = this.imageMaterial.clone();
    image.mainPass.baseTex = this.exhibitId === "great_wave"
      ? requireAsset("../MuseumMedia/great_wave.jpg") as Texture
      : requireAsset("../MuseumMedia/wheat_field_with_cypresses.jpg") as Texture;
    image.mainPass.baseColor = new vec4(1, 1, 1, 1);
    const frame = this.solidMaterial.clone();
    frame.mainPass.baseColor = new vec4(.16, .12, .075, 1);
    const cyan = createDetailMaterial(this.solidMaterial);
    this.imageMesh = this.quad(this.widthCm, this.heightCm);
    // Simulation geometry is independent of the persistent projection plane and cue.
    // A missing simulation root leaves the physical-device target usable without a digital picture.
    if (this.simulationVisualRoot) {
      this.visual("OriginalImage", this.simulationVisualRoot, this.imageMesh, image, 0);
      if (this.drawFrameBacking) this.visual("FrameBacking", this.simulationVisualRoot, this.quad(this.widthCm + 5, this.heightCm + 5), frame, -.6);
    }
    this.ringMesh = buildDetailRing();
    const boat = this.exhibit.details.boat;
    if (boat?.outline) this.boatMesh = this.buildContour(boat.outline, boat.rect);
    this.cueVisual = this.visual("CyanDetailOutline", this.highlightRoot, this.ringMesh, cyan, 0);
    this.highlightRoot.enabled = false;
    this.collider = this.sceneObject.createComponent("Physics.ColliderComponent");
    const box = Shape.createBoxShape();
    box.size = new vec3(this.widthCm, this.heightCm, 1);
    this.collider.shape = box;
    this.collider.intangible = true;
  }

  public setDebug(enabled: boolean): void { if (this.collider) this.collider.debugDrawEnabled = enabled; }

  public rayHit(origin: vec3, direction: vec3): ArtworkHit | null {
    const inverse = this.getTransform().getInvertedWorldTransform();
    const localOrigin = inverse.multiplyPoint(origin), localDirection = inverse.multiplyDirection(direction);
    if (Math.abs(localDirection.z) < 1e-6) return null;
    const distanceAlongRay = -localOrigin.z / localDirection.z;
    if (distanceAlongRay <= 0) return null;
    const point = localOrigin.add(localDirection.uniformScale(distanceAlongRay));
    const u = point.x / this.widthCm + .5, v = .5 - point.y / this.heightCm;
    if (u < 0 || u > 1 || v < 0 || v > 1) return null;
    const exhibit = this.exhibit || EXHIBITS.find(e => e.id === this.exhibitId) || EXHIBITS[0];
    const keys = Object.keys(exhibit.details) as DetailId[];
    const detailId = keys.find(id => { const r = exhibit.details[id].rect; return !!r && u >= r.x && u <= r.x + r.w && v >= r.y && v <= r.y + r.h; }) || null;
    const worldPoint = this.getTransform().getWorldTransform().multiplyPoint(point);
    return {distance: origin.distance(worldPoint), detailId, u, v};
  }

  public highlight(id: DetailId | null): void {
    this.selectedDetailId = id || "";
    if (!this.highlightRoot) return;
    const detail = id && (this.exhibit || EXHIBITS.find(e => e.id === this.exhibitId)).details[id];
    this.highlightRoot.enabled = !!detail;
    this.outlineScale = null;
    if (!detail) return;
    const r = detail.rect, transform = this.highlightRoot.getTransform();
    transform.setLocalPosition(this.detailLocalPosition(id));
    const contour = id === "boat" ? this.boatMesh : undefined;
    if (this.cueVisual) this.cueVisual.mesh = contour || this.ringMesh;
    this.outlineScale = new vec3(this.widthCm * r.w * (contour ? 1 : 1.12),
      this.heightCm * r.h * (contour ? 1 : 1.15), 1);
    this.pulseStartedAt = getTime();
    transform.setLocalScale(this.outlineScale);
  }

  private updateOutlinePulse(): void {
    if (!this.outlineScale) return;
    const progress = Math.min(1, (getTime() - this.pulseStartedAt) / .55);
    const scale = 1 + .22 * Math.sin(Math.PI * progress);
    const steady = this.outlineScale;
    this.highlightRoot.getTransform().setLocalScale(new vec3(steady.x * scale, steady.y * scale, steady.z));
    if (progress >= 1) this.outlineScale = null;
  }

  public detailWorldPosition(id: DetailId): vec3 {
    return this.getTransform().getWorldTransform().multiplyPoint(this.detailLocalPosition(id));
  }

  private detailLocalPosition(id: DetailId): vec3 {
    const r = (this.exhibit || EXHIBITS.find(e => e.id === this.exhibitId)).details[id].rect;
    // The native Preview artwork layer sits 10 cm above the Lens detail anchors.
    const previewOffsetY = global.deviceInfoSystem.isEditor() ? 10 : 0;
    return new vec3((r.x + r.w / 2 - .5) * this.widthCm, (.5 - r.y - r.h / 2) * this.heightCm + previewOffsetY, .7);
  }

  private visual(name: string, parent: SceneObject, mesh: RenderMesh, material: Material, depth: number): RenderMeshVisual {
    const child = global.scene.createSceneObject(name);
    child.setParent(parent);
    child.layer = parent.layer;
    child.getTransform().setLocalPosition(new vec3(0, 0, depth));
    const visual = child.createComponent("Component.RenderMeshVisual");
    visual.mesh = mesh;
    visual.mainMaterial = material;
    return visual;
  }
  private quad(width: number, height: number): RenderMesh {
    const builder = new MeshBuilder([{name: "position", components: 3}, {name: "normal", components: 3}, {name: "texture0", components: 2}]);
    builder.topology = MeshTopology.Triangles; builder.indexType = MeshIndexType.UInt16;
    builder.appendVerticesInterleaved([-width/2,-height/2,0,0,0,1,0,0, width/2,-height/2,0,0,0,1,1,0, width/2,height/2,0,0,0,1,1,1, -width/2,height/2,0,0,0,1,0,1]);
    builder.appendIndices([0,1,2,0,2,3]); builder.updateMesh(); return builder.getMesh();
  }
  private buildContour(points: [number, number][], rect: {x: number; y: number; w: number; h: number}): RenderMesh {
    const builder = new MeshBuilder([{name: "position", components: 3}, {name: "normal", components: 3}, {name: "texture0", components: 2}]);
    builder.topology = MeshTopology.Triangles;
    builder.indexType = MeshIndexType.UInt16;
    const vertices: number[] = [], indices: number[] = [];
    const centerX = rect.x + rect.w / 2, centerY = rect.y + rect.h / 2;
    const width = this.widthCm * rect.w, height = this.heightCm * rect.h;
    const positions = points.map(([u, v]) => new vec2((u - centerX) * this.widthCm, (centerY - v) * this.heightCm));
    positions.forEach((point, i) => {
      const before = positions[(i + positions.length - 1) % positions.length];
      const after = positions[(i + 1) % positions.length];
      const tangent = after.sub(before).normalize();
      const normal = new vec2(-tangent.y, tangent.x);
      for (const side of [-.18, .18]) {
        vertices.push((point.x + normal.x * side) / width, (point.y + normal.y * side) / height, 0, 0, 0, 1, 0, 0);
      }
    });
    for (let i = 0; i < points.length; i++) {
      const a = i * 2, b = ((i + 1) % points.length) * 2;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
    builder.appendVerticesInterleaved(vertices);
    builder.appendIndices(indices);
    builder.updateMesh();
    return builder.getMesh();
  }

}
