const fs = require('node:fs');
const path = require('node:path');
const {NodeIO, Document} = require('../DinosaurTools/node_modules/@gltf-transform/core');
(async () => {
const T = await import('../Desktop/vendor/three.module.js');
const io = new NodeIO();
const root = path.resolve(__dirname,'../..');
const room = await io.read(path.join(root,'MuseumRoom/MuseumRoom.glb'));
const {MeshoptSimplifier} = require('../DinosaurTools/node_modules/meshoptimizer');
const {sceneObjects} = require('../Desktop/staged-scene.json');
const meshes = require('../Desktop/mesh-info.json');
const objects = new Map(sceneObjects.map(o => [o.id,o]));
const groups = new Map();
for (const o of sceneObjects) {
 const g = new T.Object3D();
 g.position.fromArray(o.transform.position);
 g.rotation.set(...o.transform.rotation.map(T.MathUtils.degToRad),'XYZ');
 g.scale.fromArray(o.transform.scale);
 groups.set(o.id,g);
}
for(const o of sceneObjects) if(groups.has(o.parentId)) groups.get(o.parentId).add(groups.get(o.id));
function belongs(o){return o && (['SimulationScenery','GreatWaveSimulationVisuals','WheatFieldSimulationVisuals'].includes(o.name) || belongs(objects.get(o.parentId)));}
function world(o){const g=groups.get(o.id);g.updateWorldMatrix(true,false);return g.matrixWorld;}
const pos=[],norm=[],uv=[],tan=[],indices=[];
function inFossilHall(o){
 return !!o && (o.name==="NaturalHistoryHall" || inFossilHall(objects.get(o.parentId)));
}
const davidX = 949;
function append(p,n,t,ix,m,slot,flat=false,extendGallery=false,compactHall=false){
 const base=pos.length/3, nm=new T.Matrix3().getNormalMatrix(m);
 for(let i=0;i<p.length/3;i++){
  const v=new T.Vector3().fromArray(p,i*3).applyMatrix4(m);
  if(extendGallery && v.z > -170) v.z += (v.z+170)*.8;
  if(compactHall){
   v.x = 400 + (v.x - 400) * .61;
   const fromDoorCenter = v.z + 300;
   const outsideDoor = Math.max(0, Math.abs(fromDoorCenter) - 100);
   v.z -= Math.sign(fromDoorCenter) * outsideDoor * .38;
   if(v.y > 60) v.y = 60 + (v.y - 60) * .55;
  }
  pos.push(v.x/1000,-v.z/1000,(v.y+160)/1000);
  const a=new T.Vector3().fromArray(n,i*3).applyMatrix3(nm).normalize();
  norm.push(a.x,-a.z,a.y);
  const b=new T.Vector3(1,0,0);if(Math.abs(a.x)>.9)b.set(0,0,1);
  b.addScaledVector(a,-a.dot(b)).normalize();tan.push(b.x,-b.z,b.y,1);
  let tile = slot;
  let u = flat ? .5 : T.MathUtils.clamp(t[i*2],0,1);
  let w = flat ? .5 : T.MathUtils.clamp(t[i*2+1],0,1);
  // Map the two gallery wall faces into baked lighting tiles in world space.
  if (extendGallery && flat && slot === 0 && a.z > .95 && Math.abs(v.z+600)<14) {
    tile = 10;
    u = T.MathUtils.clamp((v.x+400)/800,0,1);
    w = T.MathUtils.clamp((160-v.y)/320,0,1);
  }
  if (extendGallery && flat && slot === 0 && a.x < -.95 && Math.abs(v.x-400)<15) {
    tile = 11;
    u = T.MathUtils.clamp((v.z+600)/600,0,1);
    w = T.MathUtils.clamp((160-v.y)/320,0,1);
  }
  uv.push((tile%4+.015+u*.97)/4,(Math.floor(tile/4)+.015+w*.97)/4);
 }
 for(const i of ix)indices.push(base+i);
}
function primitive(p,m,slot,flat,extendGallery,compactHall){append(p.getAttribute('POSITION').getArray(),p.getAttribute('NORMAL').getArray(),p.getAttribute('TEXCOORD_0')?.getArray() ?? [],p.getIndices().getArray(),m,slot,flat,extendGallery,compactHall);}
const map=new Map();
for(const m of room.getRoot().listMeshes())m.listPrimitives().forEach((p,i,a)=>map.set(m.getName().replaceAll('/','_')+(a.length===1?'':'_'+i),p));
const colors={GalleryWarmPlaster:0,GalleryLimestone:1,GalleryCharcoal:2,GalleryOakAccent:3,GalleryLightDiffuser:4,GalleryStoneJoint:5,MountPale:6};
const box=new T.BoxGeometry(1,1,1);
for(const info of meshes){
 const o=objects.get(info.id); if(!belongs(o) || !o.enabled)continue;
 if(o.name.startsWith('Hokusai')) continue;
 const ref=o.components.find(c=>c.type==='RenderMeshVisual')?.properties.mainMaterial;
 const slot=colors[ref?.split('/').pop().replace('.mat','')]??0;
 const hall = inFossilHall(o);
 if(o.name.startsWith("HallStoneJoint") || o.name.startsWith("GalleryJoint")) continue;
 if(o.name.startsWith("056-gallery-doorway-module/") || o.name==="GalleryRightRearSkirting" ||
    (hall && o.name.includes("Skirting"))) continue;
 const placement = world(o).clone();
 if(o.name==="061-gallery-doorway-module/leaf/steel") placement.elements[14] -= 6;
 if(info.mesh==='RoomFinishBox')append(box.attributes.position.array,box.attributes.normal.array,box.attributes.uv.array,box.index.array,placement,slot,true,!hall,hall);
 else if(map.has(info.mesh))primitive(map.get(info.mesh),placement,slot,true,!hall,hall);
}
function finishBox(x,y,z,width,height,depth,slot,gallery=false) {
 const pose=new T.Matrix4().makeTranslation(x,y,z).multiply(new T.Matrix4().makeScale(width,height,depth));
 append(box.attributes.position.array,box.attributes.normal.array,box.attributes.uv.array,box.index.array,pose,slot,true,gallery);
}
// The adjoining hall already provides the structural wall. Finish the opening
// to the same dimensions on the gallery side and keep the floor level through it.
finishBox(396,110,-300,8,100,200,0,true);
for (const z of [-400,-200]) finishBox(404,-50,z,34,220,5,2);
// Set the trim underside below the structural header to avoid coplanar faces.
finishBox(404,61,-300,34,6,205,2);
finishBox(401,-160.25,-300,12,.7,195,1);
for (const [x,z,length,gallery] of [[390,-500,195,true],[390,-100,195,true],[414,-601.5,398,false],[414,1.5,398,false]]) {
 finishBox(x,-154,z,3,12,length,2,gallery);
}
// Use the compact hall's finished wall faces, which also bound its tile grid.
const hallFloor = {minX:400,maxX:1498,minZ:-803,maxZ:203};
const hallTrimLeft = 413;
const hallTrimRight = hallFloor.maxX - 1.5;
const hallTrimRear = hallFloor.minZ + 1.5;
const hallTrimFront = hallFloor.maxZ - 1.5;
const hallTrimWidth = hallFloor.maxX - hallTrimLeft;
const hallTrimDepth = hallTrimFront - hallTrimRear - 3;
for (const [y,height] of [[-154,12],[266,6]]) {
 for (const z of [hallTrimRear,hallTrimFront]) {
  finishBox(hallTrimLeft+hallTrimWidth/2,y,z,hallTrimWidth,height,3,2);
 }
 finishBox(hallTrimRight,y,-300,3,height,hallTrimDepth,2);
}
finishBox(hallTrimLeft,266,-300,3,6,hallTrimDepth,2);
for (const z of [hallTrimRear,hallTrimFront]) {
 for (const x of [hallTrimLeft,600,800,1000,1200,1400,hallTrimRight]) {
  finishBox(x,56,z,3,408,3,2);
 }
}
for (const z of [-600,-400,-200,0]) finishBox(hallTrimRight,56,z,3,408,3,2);
// Continue the front-wall baseboard from the existing run to the oak door jambs.
finishBox(222,-154,-1,55,12,2,2,true);
finishBox(374,-154,-1,44,12,2,2,true);
finishBox(300,50,5,100,5,3,2,true);
const plane=new T.PlaneGeometry(1,1);
const screamWidth = 73.5;
const screamHeight = 91;
// The adjacent vertical trim centers are at x = -200 and x = 0.
const screamFrame = {x: -100, y: -10, z: -596};
finishBox(screamFrame.x,screamFrame.y,screamFrame.z-1,screamWidth+8,screamHeight+8,2,2);
finishBox(screamFrame.x,screamFrame.y,screamFrame.z-.3,screamWidth+3,screamHeight+3,1,6);
for(const [name,w,h,slot] of [['GreatWaveRoot',screamWidth,screamHeight,8],['WheatFieldRoot',93.4,93.4*955/1200,9]]){
 const pose=name==='GreatWaveRoot'
  ? new T.Matrix4().makeTranslation(screamFrame.x,screamFrame.y,screamFrame.z)
  : world(sceneObjects.find(o=>o.name===name)).clone();
 const m=pose.multiply(new T.Matrix4().makeTranslation(0,0,.5)).multiply(new T.Matrix4().makeScale(w,h,1));
 const tex=Array.from(plane.attributes.uv.array,(x,i)=>i%2?1-x:x);
 append(plane.attributes.position.array,plane.attributes.normal.array,tex,plane.index.array,m,slot);
}
const stl = fs.readFileSync(path.join(root,'MuseumMedia/David-ScanTheWorld.stl'));
const count = stl.readUInt32LE(80);
if (84 + count*50 !== stl.length) throw new Error('Expected a binary STL');
const xyz=[], sourceIndices=new Uint32Array(count*3), vertexIds=new Map();
for(let i=0;i<sourceIndices.length;i++){
 const offset=96+Math.floor(i/3)*50+(i%3)*12;
 const x=stl.readFloatLE(offset), y=stl.readFloatLE(offset+4), z=stl.readFloatLE(offset+8);
 const key=[x,y,z].map(value=>Math.round(value*1000)).join(',');
 let index=vertexIds.get(key);
 if(index===undefined){index=xyz.length/3;vertexIds.set(key,index);xyz.push(x-82.441,z,56.876-y);}
 sourceIndices[i]=index;
}
await MeshoptSimplifier.ready;
const points=new Float32Array(xyz);
const [simplified]=MeshoptSimplifier.simplify(sourceIndices,points,3,150000,.012);
const davidGeom=new T.BufferGeometry();
davidGeom.setAttribute('position',new T.BufferAttribute(points,3));
davidGeom.setIndex(new T.BufferAttribute(simplified,1));
davidGeom.computeVertexNormals();
const compact=new Map(), davidP=[], davidN=[], davidUV=[], davidI=[];
const rotation=new T.Matrix4().makeRotationY(-Math.PI*.40);
const spotPosition = new T.Vector3(davidX-190,236,-420);
const spotTarget = new T.Vector3(davidX,0,-300);
const spotAxis = spotTarget.clone().sub(spotPosition).normalize();
const statueScale = 230/395.03;
for(const source of simplified){
 if(!compact.has(source)){
  compact.set(source,davidP.length/3);
  const point=new T.Vector3().fromArray(points,source*3);
  const n=new T.Vector3().fromArray(davidGeom.attributes.normal.array,source*3);
  davidP.push(point.x,point.y,point.z);
  davidN.push(n.x,n.y,n.z);
  const statuePoint = point.clone().multiplyScalar(statueScale).applyMatrix4(rotation)
   .add(new T.Vector3(davidX,-125,-300));
  const towardSpot = spotPosition.clone().sub(statuePoint).normalize();
  const cone = T.MathUtils.smoothstep(-towardSpot.dot(spotAxis),.86,.97);
  const diffuse = Math.max(0,n.transformDirection(rotation).dot(towardSpot));
  davidUV.push(Math.min(.99,.16+cone*(.35+.75*diffuse)),.5);
 }
 davidI.push(compact.get(source));
}
const matrix=new T.Matrix4().makeTranslation(davidX,-125,-300).multiply(rotation).multiply(new T.Matrix4().makeScale(statueScale,statueScale,statueScale));
append(davidP,davidN,davidUV,davidI,matrix,12);
const plinth=new T.Matrix4().makeTranslation(davidX,-142.5,-300).multiply(new T.Matrix4().makeScale(135,35,110));
append(box.attributes.position.array,box.attributes.normal.array,box.attributes.uv.array,box.index.array,plinth,2,true);
const plaques = [
 { position: [screamFrame.x,-67,-593.8], yaw: 0, size: [40,10], tile: 13 },
 { position: [383,-63,-510], yaw: -Math.PI/2, size: [48,12], tile: 14 },
 { position: [davidX-70,-100,-380], yaw: -Math.PI/2, size: [50,12.5], tile: 15 },
];
const moduleSize = 10/21;
const qrSize = 29*moduleSize;
const printUV = Array.from(plane.attributes.uv.array,(value,index)=>index%2?(1-value)*.25:value);
for(const plaque of plaques){
 const pose=new T.Matrix4().makeTranslation(...plaque.position)
   .multiply(new T.Matrix4().makeRotationY(plaque.yaw))
   .multiply(new T.Matrix4().makeTranslation(-qrSize/2,0,0))
   .multiply(new T.Matrix4().makeScale(plaque.size[0],qrSize,1));
 append(plane.attributes.position.array,plane.attributes.normal.array,printUV,plane.index.array,pose,plaque.tile);
}
const plaqueStand=new T.Matrix4().makeTranslation(davidX-67,-133,-380).multiply(new T.Matrix4().makeScale(5,54,9));
append(box.attributes.position.array,box.attributes.normal.array,box.attributes.uv.array,box.index.array,plaqueStand,2,true);
const plaqueBacking=new T.Matrix4().makeTranslation(davidX-69,-100,-380).multiply(new T.Matrix4().makeScale(1,qrSize,50+qrSize));
append(box.attributes.position.array,box.attributes.normal.array,box.attributes.uv.array,box.index.array,plaqueBacking,2,true);
const qrPrints = fs.readFileSync(path.join(__dirname,'../Markers/Museum-QR-Plaques.html'),'utf8');
const qrPaths = Array.from(qrPrints.matchAll(/<svg[^>]*viewBox="0 0 29 29"[^>]*>.*?<path d="([^"]+)"/g), match => match[1]);
if(qrPaths.length !== plaques.length) throw new Error('Expected one printable QR code per exhibit');
function qrQuad(pose,x,y,size,tile){
 const placement = pose.clone()
   .multiply(new T.Matrix4().makeTranslation(x,y,0))
   .multiply(new T.Matrix4().makeScale(size,size,1));
 append(plane.attributes.position.array,plane.attributes.normal.array,printUV,plane.index.array,placement,tile,true);
}
for(const [index,plaque] of plaques.entries()){
 const pose = new T.Matrix4().makeTranslation(...plaque.position)
   .multiply(new T.Matrix4().makeRotationY(plaque.yaw))
   .multiply(new T.Matrix4().makeTranslation(plaque.size[0]/2,0,0));
 const blankPlaqueUV = [.98,.19,.98,.19,.98,.19,.98,.19];
 const backing = pose.clone().multiply(new T.Matrix4().makeScale(qrSize,qrSize,1));
 append(plane.attributes.position.array,plane.attributes.normal.array,blankPlaqueUV,plane.index.array,backing,plaque.tile);
 const ink = pose.clone().multiply(new T.Matrix4().makeTranslation(0,0,.03));
 for(const [,column,row] of qrPaths[index].matchAll(/M(\d+),(\d+)l1,0/g)){
  qrQuad(ink,(Number(column)-14)*moduleSize,(14-Number(row))*moduleSize,moduleSize,2);
 }
}
const spotFixture = new T.CylinderGeometry(8,8,17,16);
const spotLens = new T.CylinderGeometry(6,6,1,16);
const fixtureRotation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),spotAxis);
for(const [geometry,offset,tile] of [[spotFixture,0,2],[spotLens,8.8,4]]){
 const center = spotPosition.clone().addScaledVector(spotAxis,offset);
 const pose = new T.Matrix4().compose(center,fixtureRotation,new T.Vector3(1,1,1));
 append(geometry.attributes.position.array,geometry.attributes.normal.array,geometry.attributes.uv.array,geometry.index.array,pose,tile,true);
}
const spotMount = new T.Matrix4().makeTranslation(spotPosition.x,250,spotPosition.z)
 .multiply(new T.Matrix4().makeScale(5,28,5));
append(box.attributes.position.array,box.attributes.normal.array,box.attributes.uv.array,box.index.array,spotMount,2,true);
const lightPool = new T.Matrix4().makeTranslation(davidX-45,-159.4,-300)
 .multiply(new T.Matrix4().makeRotationX(-Math.PI/2))
 .multiply(new T.Matrix4().makeScale(530,435,1));
append(plane.attributes.position.array,plane.attributes.normal.array,plane.attributes.uv.array,plane.index.array,lightPool,7);
function floorJoint(x,z,width,length){
 const pose = new T.Matrix4().makeTranslation(x,-159.15,z)
   .multiply(new T.Matrix4().makeScale(width,.15,length));
 append(box.attributes.position.array,box.attributes.normal.array,box.attributes.uv.array,box.index.array,pose,5,true);
}
// Continue the painting room's 100 cm world-space limestone grid into the hall.
const galleryFloor = {minX:-400,maxX:400,minZ:-600,maxZ:136};
const tileSize = 100;
const jointWidth = .4;
for (const {minX,maxX,minZ,maxZ} of [galleryFloor,hallFloor]) {
 for (let x=Math.ceil(minX/tileSize)*tileSize;x<maxX;x+=tileSize) {
  if (x>minX || x===hallFloor.minX) floorJoint(x,(minZ+maxZ)/2,jointWidth,maxZ-minZ);
 }
 for (let z=Math.ceil(minZ/tileSize)*tileSize;z<maxZ;z+=tileSize) {
  if (z>minZ) floorJoint((minX+maxX)/2,z,maxX-minX,jointWidth);
 }
}
const doc=new Document(), buffer=doc.createBuffer();
const attr=(type,values)=>doc.createAccessor().setType(type).setArray(new Float32Array(values)).setBuffer(buffer);
const p=doc.createPrimitive().setAttribute('POSITION',attr('VEC3',pos)).setAttribute('NORMAL',attr('VEC3',norm)).setAttribute('TEXCOORD_0',attr('VEC2',uv)).setAttribute('TANGENT',attr('VEC4',tan)).setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(indices)).setBuffer(buffer));
doc.createScene().addChild(doc.createNode().setMesh(doc.createMesh('NativeMuseumMerged').addPrimitive(p)));
await io.write(path.join(__dirname,'NativeMuseumDavidTiled.glb'),doc);
console.log({vertices:pos.length/3,triangles:indices.length/3, statueTriangles:davidI.length/3});
})().catch(e=>{console.error(e);process.exitCode=1});






















