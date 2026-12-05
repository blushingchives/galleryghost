const {NodeIO} = require('@gltf-transform/core');
const {KHRDracoMeshCompression} = require('@gltf-transform/extensions');
const draco = require('draco3dgltf');
async function main() {
  const io = new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({'draco3d.decoder': await draco.createDecoderModule()});
  const doc = await io.read('Assets/MuseumMedia/TyrannosaurusSource.glb');
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const [index, primitive] of mesh.listPrimitives().entries()) {
      const positions = primitive.getAttribute('POSITION');
      const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
      const array=positions.getArray();
      for(let i=0;i<array.length;i++) { const axis=i%3; min[axis]=Math.min(min[axis],array[i]);max[axis]=Math.max(max[axis],array[i]); }
      console.log(JSON.stringify({index,material:primitive.getMaterial()?.getName(),vertices:positions.getCount(),triangles:primitive.getIndices().getCount()/3,min,max}));
    }
  }
  for(const ext of doc.getRoot().listExtensionsUsed()) ext.dispose();
  await io.write('Assets/MuseumMedia/TyrannosaurusDecoded.glb',doc);
}
main().catch(e=>{console.error(e);process.exit(1)});
