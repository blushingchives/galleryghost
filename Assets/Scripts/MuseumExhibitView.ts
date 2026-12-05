import {DetailId} from "./MuseumExhibits";

/** Shared targeting contract for flat pictures and spatial exhibits. */
export interface ExhibitHit {distance: number; detailId: DetailId | null; u?: number; v?: number;}
export interface MuseumExhibitView {
  exhibitId: string;
  getSceneObject(): SceneObject;
  rayHit(origin: vec3, direction: vec3): ExhibitHit | null;
  highlight(detail: DetailId | null): void;
  detailWorldPosition(detail: DetailId): vec3;
  setDebug(enabled: boolean): void;
}

export function createDetailMaterial(source: Material): Material {
  const material = source.clone();
  material.mainPass.baseColor = new vec4(.08, .9, 1, 1);
  material.mainPass.twoSided = true;
  return material;
}

export function buildDetailRing(innerRadius = .41): RenderMesh {
    const builder = new MeshBuilder([{name: "position", components: 3}, {name: "normal", components: 3}, {name: "texture0", components: 2}]);
    builder.topology = MeshTopology.Triangles; builder.indexType = MeshIndexType.UInt16;
    const vertices: number[] = [], indices: number[] = [], segments = 72;
    for (let i = 0; i <= segments; i++) {
      const angle = i / segments * Math.PI * 2;
      [.5,innerRadius].forEach(radius => vertices.push(Math.cos(angle)*radius, Math.sin(angle)*radius, 0, 0,0,1, 0,0));
      if (i < segments) { const a=i*2; indices.push(a,a+2,a+1,a+1,a+2,a+3); }
    }
    builder.appendVerticesInterleaved(vertices); builder.appendIndices(indices); builder.updateMesh(); return builder.getMesh();
  }
