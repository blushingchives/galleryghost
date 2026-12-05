import {vertices as previewVertices, indices as previewIndices} from "./MuseumPreviewOccluder";

export class MuseumSpatialOverlays {
  private readonly ring: RenderMeshVisual;
  private depthVisual?: RenderMeshVisual;
  private floorSession?: HitTestSession;
  private center: vec3 | null = null;
  private nextFloorQuery = 0;
  private placed = false;

  constructor(camera: SceneObject, private readonly physical: boolean, private readonly radius: number) {
    const solid = requireAsset("../Materials/MuseumSolid.mat") as Material;
    this.ring = this.createVisual("Exhibit Range Ring", camera.layer);
    this.ring.mainMaterial = solid.clone();
    this.ring.mainPass.Port_FinalColor1_N004 = new vec4(.18, .85, 1, 1);
    this.ring.mainPass.depthTest = true;
    this.ring.mainPass.depthWrite = false;
    this.ring.setRenderOrder(10);
    this.ring.enabled = false;

    const tracked = this.findDepthVisual();
    if (physical) {
      this.depthVisual = tracked;
      try {
        const worldQuery = require("LensStudio:WorldQueryModule") as WorldQueryModule;
        this.floorSession = worldQuery.createHitTestSession();
      } catch (error) {
        print("Museum floor tracking unavailable: " + error);
      }
    } else {
      if (tracked) tracked.enabled = false;
      this.depthVisual = this.createVisual("Preview Museum Depth", camera.layer);
      this.depthVisual.mesh = this.buildMesh(previewVertices, previewIndices);
    }
    if (this.depthVisual) {
      this.depthVisual.mainMaterial = solid.clone();
      const depthPass = this.depthVisual.mainPass;
      depthPass.colorMask = new vec4b(false, false, false, false);
      depthPass.depthWrite = true;
      depthPass.depthTest = true;
      depthPass.twoSided = true;
      this.depthVisual.setRenderOrder(-100);
    }
  }

  show(center: vec3, visitor: vec3): void {
    if (!this.center) this.floorSession?.start();
    this.center = center;
    this.placed = false;
    this.nextFloorQuery = 0;
    this.ring.enabled = false;
    if (this.physical) this.update(visitor, getTime());
    else this.placeRing(-160);
  }

  update(visitor: vec3, now: number): void {
    const center = this.center;
    if (!center || this.placed || !this.floorSession || now < this.nextFloorQuery) return;
    this.nextFloorQuery = now + .4;
    const forward = new vec3(center.x - visitor.x, 0, center.z - visitor.z);
    const target = forward.length > 1 ? visitor.add(forward.normalize().uniformScale(Math.min(forward.length, 140))) : visitor;
    this.floorSession.hitTest(visitor, new vec3(target.x, visitor.y - 275, target.z), hit => {
      if (this.center !== center || this.placed || !hit || hit.normal.y < .75 || hit.position.y > visitor.y - 65) return;
      if (hit.classification !== SurfaceClassification.Ground && hit.classification !== SurfaceClassification.None) return;
      this.placeRing(hit.position.y);
    });
  }

  hide(): void {
    if (this.center) this.floorSession?.stop();
    this.center = null;
    this.ring.enabled = false;
  }

  destroy(): void {
    this.hide();
    this.ring.getSceneObject().destroy();
    if (!this.physical) this.depthVisual?.getSceneObject().destroy();
  }

  private placeRing(floorY: number): void {
    const center = this.center;
    if (!center) return;
    const vertices: number[] = [], indices: number[] = [];
    const segments = 160;
    const halfWidth = 1.6;
    for (let i = 0; i <= segments; i++) {
      const angle = 2 * Math.PI * i / segments;
      for (const radius of [this.radius - halfWidth, this.radius + halfWidth]) {
        vertices.push(center.x + radius * Math.cos(angle), floorY + 1.8, center.z + radius * Math.sin(angle));
      }
      if (i === 0) continue;
      const midpoint = angle - Math.PI / segments;
      const x = center.x + this.radius * Math.cos(midpoint);
      const z = center.z + this.radius * Math.sin(midpoint);
      if (!this.physical && !this.isPreviewFloor(x, z, center.x)) continue;
      const a = (i - 1) * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    this.placed = true;
    if (!indices.length) return;
    this.ring.mesh = this.buildMesh(vertices, indices);
    this.ring.mainPass.twoSided = true;
    this.ring.enabled = true;
  }

  private isPreviewFloor(x: number, z: number, centerX: number): boolean {
    if (centerX >= 400) return x >= 400 && x <= 1498 && z >= -803 && z <= 203;
    return x >= -400 && x <= 400 && z >= -600 && z <= 136;
  }

  private createVisual(name: string, layer: LayerSet): RenderMeshVisual {
    const object = global.scene.createSceneObject(name);
    object.layer = layer;
    return object.createComponent("Component.RenderMeshVisual");
  }

  private buildMesh(vertices: number[], indices: number[]): RenderMesh {
    const builder = new MeshBuilder([{name: "position", components: 3}]);
    builder.topology = MeshTopology.Triangles;
    builder.indexType = MeshIndexType.UInt16;
    builder.appendVerticesInterleaved(vertices);
    builder.appendIndices(indices);
    const mesh = builder.getMesh();
    builder.updateMesh();
    return mesh;
  }

  private findDepthVisual(): RenderMeshVisual | undefined {
    for (let i = 0; i < global.scene.getRootObjectsCount(); i++) {
      const object = global.scene.getRootObject(i);
      if (object.name === "Museum World Occlusion") return object.getComponent("Component.RenderMeshVisual") || undefined;
    }
  }
}
