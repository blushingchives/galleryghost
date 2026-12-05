import {DetailId} from "./MuseumExhibits";
import {buildDetailRing, createDetailMaterial, ExhibitHit, MuseumExhibitView} from "./MuseumExhibitView";

/** Invisible spatial target and persistent cues; the sourced skeleton is a separate Preview visual. */
@component
export class MuseumDinosaurView extends BaseScriptComponent implements MuseumExhibitView {
  @input @hint("Exhibit data key") exhibitId: string = "michelangelo_david";
  @input @hint("Measured exhibit-local minimum, centimetres") boundsMinCm: vec3 = new vec3(0, 0, 0);
  @input @hint("Measured exhibit-local maximum, centimetres") boundsMaxCm: vec3 = new vec3(0, 0, 0);
  @input @allowUndefined @hint("Authored skull centre; remains outside simulation") skullAnchor: SceneObject;
  @input @allowUndefined @hint("Authored rib cage centre; remains outside simulation") ribsAnchor: SceneObject;
  @input @allowUndefined @hint("Authored tail centre; remains outside simulation") tailAnchor: SceneObject;
  @input @allowUndefined @hint("Persistent cue root outside the hidden skeleton subtree") highlightRoot: SceneObject;
  @input @allowUndefined @hint("Unlit solid cue material") solidMaterial: Material;
  @input @hint("Skull pointing region radius, centimetres") skullRadiusCm: number = 80;
  @input @hint("Rib cage pointing region radius, centimetres") ribsRadiusCm: number = 110;
  @input @hint("Tail pointing region radius, centimetres") tailRadiusCm: number = 110;
  public selectedDetailId = "";
  private collider: ColliderComponent;
  private activeCue?: {anchor: SceneObject; radius: number};
  private cueStartedAt = 0;

  onAwake(): void { this.createEvent("OnStartEvent").bind(() => this.build()); }

  private build(): void {
    const size = this.boundsMaxCm.sub(this.boundsMinCm);
    if (size.x <= 0 || size.y <= 0 || size.z <= 0) {
      print("MuseumDinosaurView: measured skeleton bounds must be wired before targeting.");
      return;
    }
    // The collider is intangible authoring evidence; analytical rays resolve individual regions.
    const hitVolume = global.scene.createSceneObject("DinosaurHitVolume");
    hitVolume.setParent(this.sceneObject);
    hitVolume.layer = this.sceneObject.layer;
    hitVolume.getTransform().setLocalPosition(this.boundsMinCm.add(this.boundsMaxCm).uniformScale(.5));
    this.collider = hitVolume.createComponent("Physics.ColliderComponent");
    const box = Shape.createBoxShape();
    box.size = size;
    this.collider.shape = box;
    this.collider.intangible = true;
    if (!this.highlightRoot || !this.solidMaterial) return;
    const material = createDetailMaterial(this.solidMaterial);
    const mesh = buildDetailRing(.478);
    const rotations = [
      quat.angleAxis(0, vec3.up()),
      quat.angleAxis(Math.PI / 2, vec3.up()),
      quat.angleAxis(Math.PI / 2, new vec3(1, 0, 0)),
    ];
    rotations.forEach((rotation, index) => {
      const child = global.scene.createSceneObject("StatueDetailRing" + (index + 1));
      child.setParent(this.highlightRoot);
      child.layer = this.highlightRoot.layer;
      child.getTransform().setLocalRotation(rotation);
      const visual = child.createComponent("Component.RenderMeshVisual");
      visual.mesh = mesh;
      visual.mainMaterial = material;
    });
    this.highlightRoot.enabled = false;
  }

  public setDebug(enabled: boolean): void { if (this.collider) this.collider.debugDrawEnabled = enabled; }

  public rayHit(origin: vec3, direction: vec3): ExhibitHit | null {
    const inverse = this.getTransform().getInvertedWorldTransform();
    const localOrigin = inverse.multiplyPoint(origin), localDirection = inverse.multiplyDirection(direction.normalize());
    let near = -Infinity, far = Infinity;
    for (const axis of ["x", "y", "z"]) {
      const o = localOrigin[axis], d = localDirection[axis], lo = this.boundsMinCm[axis], hi = this.boundsMaxCm[axis];
      if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) return null; continue; }
      const a = (lo - o) / d, b = (hi - o) / d;
      near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b));
      if (near > far) return null;
    }
    if (far <= 0 || !isFinite(far)) return null;
    const distance = Math.max(0, near);
    const unit = direction.normalize();
    let detailId: DetailId | null = null, closest = Infinity;
    this.regions().forEach(region => {
      if (!region.anchor) return;
      const centre = region.anchor.getTransform().getWorldPosition();
      const along = centre.sub(origin).dot(unit);
      if (along <= 0) return;
      const offset = origin.add(unit.uniformScale(along)).distance(centre);
      if (offset <= region.radius && along < closest) { closest = along; detailId = region.id; }
    });
    return {distance, detailId};
  }

  public highlight(id: DetailId | null): void {
    const region = this.regions().find(row => row.id === id && row.anchor);
    this.selectedDetailId = region ? id : "";
    if (!this.highlightRoot) return;
    this.activeCue = region;
    this.highlightRoot.enabled = false;
    this.cueStartedAt = getTime();
  }

  public updateCue(camera: Transform, now: number): void {
    if (!this.activeCue || !this.highlightRoot) return;
    const {anchor, radius} = this.activeCue;
    const center = anchor.getTransform().getWorldPosition();
    const towardEye = camera.getWorldPosition().sub(center);
    const distance = towardEye.length;
    if (distance <= 1) {
      this.highlightRoot.enabled = false;
      return;
    }
    const pulse = 1 + .22 * Math.sin(Math.PI * Math.min(1, (now - this.cueStartedAt) / .55));
    // Leave room for the far side of the sphere in front of the sculpture.
    const fraction = Math.min((2 * radius * pulse + 12) / distance, .5);
    const diameter = 2 * radius * (1 - fraction) * pulse;
    const transform = this.highlightRoot.getTransform();
    transform.setWorldPosition(center.add(towardEye.uniformScale(fraction)));
    transform.setWorldRotation(camera.getWorldRotation());
    transform.setWorldScale(new vec3(diameter, diameter, diameter));
    this.highlightRoot.enabled = true;
  }

  public detailWorldPosition(id: DetailId): vec3 {
    const region = this.regions().find(row => row.id === id && row.anchor);
    return region ? region.anchor.getTransform().getWorldPosition() : this.getTransform().getWorldPosition();
  }

  private regions(): {id: DetailId; anchor: SceneObject; radius: number}[] {
    return [
      {id: "skull", anchor: this.skullAnchor, radius: this.skullRadiusCm},
      {id: "ribs", anchor: this.ribsAnchor, radius: this.ribsRadiusCm},
      {id: "tail", anchor: this.tailAnchor, radius: this.tailRadiusCm}
    ];
  }
}
