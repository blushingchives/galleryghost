const {NodeIO}=require('@gltf-transform/core');
const fs=require('fs');
async function main(){
  const io=new NodeIO();
  const doc=await io.read('Assets/MuseumMedia/TyrannosaurusDecoded.glb');
  const mesh=doc.getRoot().listMeshes()[0];
  // The fifth primitive is the separate Triceratops underneath the standing T. rex.
  const removed=mesh.listPrimitives()[4];mesh.removePrimitive(removed);removed.dispose();
  let count=0,sx=0,sy=0,sxx=0,syy=0,sxy=0;
  for(const p of mesh.listPrimitives()){
    const a=p.getAttribute('POSITION').getArray();
    for(let i=0;i<a.length;i+=3){const x=a[i],y=a[i+1];count++;sx+=x;sy+=y;sxx+=x*x;syy+=y*y;sxy+=x*y;}
  }
  const angle=.5*Math.atan2(2*(sxy/count-sx*sy/count/count),(sxx-syy)/count-(sx*sx-sy*sy)/count/count);
  const c=Math.cos(angle),s=Math.sin(angle);
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const p of mesh.listPrimitives()){
    const a=p.getAttribute('POSITION').getArray();
    for(let i=0;i<a.length;i+=3){const x=a[i],y=a[i+1],z=a[i+2];a[i]=c*x+s*y;a[i+1]=-z;a[i+2]=-s*x+c*y;for(let k=0;k<3;k++){min[k]=Math.min(min[k],a[i+k]);max[k]=Math.max(max[k],a[i+k]);}}
    const normals=p.getAttribute('NORMAL');if(normals){const n=normals.getArray();for(let i=0;i<n.length;i+=3){const x=n[i],y=n[i+1],z=n[i+2];n[i]=c*x+s*y;n[i+1]=-z;n[i+2]=-s*x+c*y;}}
  }
  const scale=12/(max[0]-min[0]);
  for(const p of mesh.listPrimitives()){
    const a=p.getAttribute('POSITION').getArray();
    for(let i=0;i<a.length;i+=3){a[i]=(a[i]-(min[0]+max[0])/2)*scale;a[i+1]=(a[i+1]-min[1])*scale;a[i+2]=(a[i+2]-(min[2]+max[2])/2)*scale;}
  }
  for(const n of doc.getRoot().listNodes()){n.setRotation([0,0,0,1]);n.setTranslation([0,0,0]);n.setScale([1,1,1]);}
  const parts=mesh.listPrimitives().map((p,index)=>{const a=p.getAttribute('POSITION').getArray();const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.length;i++) {const k=i%3;min[k]=Math.min(min[k],a[i]);max[k]=Math.max(max[k],a[i]);}return{index,min,max,triangles:p.getIndices().getCount()/3};});
  const report={source:'Smithsonian Digitization Program Office via https://zenodo.org/records/21530057',license:'CC0-1.0',lengthMetres:12,heightMetres:(max[1]-min[1])*scale,widthMetres:(max[2]-min[2])*scale,parts};
  doc.getRoot().setExtras(report);
  const usedMaterials=new Set(mesh.listPrimitives().map(p=>p.getMaterial()));
  for(const m of doc.getRoot().listMaterials()) if(!usedMaterials.has(m)) m.dispose();
  for(const a of doc.getRoot().listAccessors()) if(a.listParents().length===1) a.dispose();
  for(const t of doc.getRoot().listTextures()) if(t.listParents().length===1) t.dispose();
  await io.write('Assets/MuseumMedia/TyrannosaurusSkeleton.glb',doc);
  fs.writeFileSync('Assets/MuseumSource/Tyrannosaurus-geometry.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}
main().catch(e=>{console.error(e);process.exit(1)});
