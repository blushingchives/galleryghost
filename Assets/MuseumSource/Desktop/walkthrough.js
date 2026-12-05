import * as T from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
window.addEventListener('unhandledrejection',event=>{
 document.querySelector('#status').textContent='Museum could not load. '+event.reason;
});

const scene = new T.Scene();
scene.background = new T.Color('#aaa394');
const camera = new T.PerspectiveCamera(62, innerWidth / innerHeight, 1, 10000);
const renderer = new T.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.autoClear = false;
document.body.appendChild(renderer.domElement);
scene.add(new T.HemisphereLight(0xfff6df,0x746d5f,1.1));
const sun = new T.DirectionalLight(0xffecd0,.8);
sun.position.set(0,140,-100); scene.add(sun);
const loader = new GLTFLoader();
const [snapshot, meshInfo, room, rex] = await Promise.all([
 fetch('./staged-scene.json').then(r=>r.json()),
 fetch('./mesh-info.json').then(r=>r.json()),
 loader.loadAsync('../../MuseumRoom/MuseumRoom.glb'),
 loader.loadAsync('../../MuseumMedia/TyrannosaurusSkeleton.glb')
]);
const objects = new Map();
for(const item of snapshot.sceneObjects){
 const group=new T.Group(); group.name=item.name;
 group.position.fromArray(item.transform.position);
 group.rotation.set(...item.transform.rotation.map(T.MathUtils.degToRad),'XYZ');
 group.scale.fromArray(item.transform.scale); objects.set(item.id,group);
}
for(const item of snapshot.sceneObjects){
 const parent=objects.get(item.parentId);
 if(parent) parent.add(objects.get(item.id));
}
const materialColors={GalleryWarmPlaster:0xc6c1b4,GalleryLimestone:0x9c9789,GalleryCharcoal:0x343633,GalleryOakAccent:0x9b7147,GalleryLightDiffuser:0xfff3d0,GalleryStoneJoint:0x77756a,MountPale:0xeee6cd};
const materials=new Map();
function finishTexture(wood){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
 const context=canvas.getContext('2d');
 const image=context.createImageData(256,256);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const index=(y*256+x)*4;
  const grain=wood?Math.sin(y*.5+Math.sin(x*.018)*3)*12:Math.sin(x*19.7+y*37.1)*4;
  const value=222+grain;
  image.data[index]=image.data[index+1]=image.data[index+2]=value;image.data[index+3]=255;
 }
 context.putImageData(image,0,0);
 const texture=new T.CanvasTexture(canvas);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(wood?2:4,wood?1:4);texture.colorSpace=T.SRGBColorSpace;
 return texture;
}
function materialFor(ref=''){
 const name=ref.split('/').pop().replace('.mat','');
 if(!materials.has(name)){
  const mat=new T.MeshStandardMaterial({color:materialColors[name]||0xc8c1af,roughness:.78});
  if(name==='GalleryLimestone'||name==='GalleryOakAccent')mat.map=finishTexture(name==='GalleryOakAccent');
  if(name.includes('Diffuser')){mat.emissive=new T.Color(0xffe6a8);mat.emissiveIntensity=.5;}
  materials.set(name,mat);
 }
 return materials.get(name);
}
const sourceMeshes=new Map();
for(let i=0;i<room.parser.json.meshes.length;i++){
 const def=room.parser.json.meshes[i];
 const object=await room.parser.getDependency('mesh',i);
 const meshes=[];object.traverse(o=>{if(o.isMesh)meshes.push(o)});
 meshes.forEach((m,j)=>{
  const importedName=def.name.replaceAll('/','_');
  sourceMeshes.set(meshes.length===1?importedName:importedName+'_'+j,m.geometry);
 });
}
const lookup=new Map(snapshot.sceneObjects.map(o=>[o.id,o]));
const roots=['SimulationScenery','GreatWaveSimulationVisuals','WheatFieldSimulationVisuals'];
function inMuseum(item){return roots.includes(item.name)||(item.parentId&&inMuseum(lookup.get(item.parentId)));}
for(const info of meshInfo){
 const item=lookup.get(info.id);
 if(!item || !inMuseum(item))continue;
 let geometry=sourceMeshes.get(info.mesh);
 if(info.mesh==='RoomFinishBox')geometry=new T.BoxGeometry(1,1,1);
 if(!geometry)continue;
 const visual=item.components.find(c=>c.type==='RenderMeshVisual');
 const mesh=new T.Mesh(geometry,materialFor(visual?.properties.mainMaterial));
 mesh.castShadow=true;mesh.receiveShadow=true;objects.get(item.id).add(mesh);
}
for(const item of snapshot.sceneObjects.filter(o=>!o.parentId)){
 const group=objects.get(item.id);
 if(group.getObjectByProperty('isMesh',true))scene.add(group);
}
rex.scene.scale.setScalar(100);rex.scene.position.set(1300,-160,-300);
rex.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
scene.add(rex.scene);
const textureLoader=new T.TextureLoader();
const exhibits=[
 {root:'GreatWaveRoot',file:'great_wave.jpg',w:38.1,h:25.4,title:'The Great Wave',artist:'Katsushika Hokusai · ca. 1830–32'},
 {root:'WheatFieldRoot',file:'wheat_field_with_cypresses.jpg',w:93.4,h:73.2,title:'Wheat Field with Cypresses',artist:'Vincent van Gogh · 1889'}
];
for(const exhibit of exhibits){
 const root=[...objects.values()].find(o=>o.name===exhibit.root);
 const texture=await textureLoader.loadAsync('../../MuseumMedia/'+exhibit.file);texture.colorSpace=T.SRGBColorSpace;
 const image=new T.Mesh(new T.PlaneGeometry(exhibit.w,exhibit.h),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
 root.add(image);scene.add(root);
 const light=new T.SpotLight(0xffedd0,12000,600,.44,.75,1.5);
 root.updateWorldMatrix(true,false);const point=root.getWorldPosition(new T.Vector3());
 light.position.copy(point).add(new T.Vector3(-40,145,110));light.target=image;
 light.castShadow=true;light.shadow.mapSize.set(1024,1024);scene.add(light);
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=220;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#e9e4d6';ctx.fillRect(0,0,1024,220);ctx.fillStyle='#252821';ctx.font='48px sans-serif';ctx.fillText(exhibit.title,32,80);ctx.font='34px sans-serif';ctx.fillText(exhibit.artist,32,150);
 const plaque=new T.Mesh(new T.PlaneGeometry(36,7.7),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),toneMapped:false}));plaque.position.set(exhibit.w/2+25,-exhibit.h/2,1);root.add(plaque);
}
const steel=new T.MeshStandardMaterial({color:0x434a48,metalness:.7,roughness:.4});
function bar(x,y,z,sx,sy,sz){const m=new T.Mesh(new T.BoxGeometry(sx,sy,sz),steel);m.position.set(x,y,z);m.castShadow=true;scene.add(m);}
for(const z of [-515,-85]){bar(1300,-65,z,1320,3,3);for(let x=640;x<=1960;x+=220)bar(x,-112,z,3,96,3);}
for(const x of [1050,1400])bar(x,-15,-300,4,290,4);
const cue=new T.Scene();
const ring=new T.Mesh(new T.RingGeometry(2.4,2.8,64),new T.MeshBasicMaterial({color:0xffd451,side:T.DoubleSide,depthTest:false}));
ring.position.set(-35,-14,-594);cue.add(ring);
let yaw=0,pitch=0,last=performance.now();
const keys=new Set();onkeydown=e=>keys.add(e.code);onkeyup=e=>keys.delete(e.code);
let dragging=false;renderer.domElement.onpointerdown=e=>{dragging=true;renderer.domElement.setPointerCapture(e.pointerId)};
renderer.domElement.onpointerup=()=>dragging=false;
renderer.domElement.onpointermove=e=>{if(dragging){yaw-=e.movementX*.003;pitch=Math.max(-1.3,Math.min(1.3,pitch-e.movementY*.003));camera.rotation.set(pitch,yaw,0,'YXZ');}};
const views={entry:[[-80,0,-110],[-40,-10,-596]],wave:[[-40,0,-495],[-40,-10,-596]],edge:[[-40,0,-495],[5,-10,-596]],wheat:[[260,0,-510],[386,-10,-510]],rex:[[1300,0,-700],[1300,70,-300]]};
function view(name){name=({trex:'rex',hokusai:'wave'})[name]||name;const [position,target]=views[name];camera.position.fromArray(position);camera.rotation.order='YXZ';camera.lookAt(...target);yaw=camera.rotation.y;pitch=camera.rotation.x;
 const dinosaur=name==='rex';ring.position.set(...(dinosaur?[1650,170,-300]:name==='wheat'?[384,5,-510]:[-35,-14,-594]));ring.scale.setScalar(dinosaur?30:1);ring.rotation.y=name==='wheat'?Math.PI/2:0;
 document.querySelector('#caption').textContent=dinosaur?'Its long tail helped balance its head and body.':name==='wheat'?'Look at the cypresses beside the wheat field.':'Look at Mount Fuji beneath the wave.';
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));
document.querySelector('#ar').onchange=e=>{document.querySelector('#caption').hidden=!e.target.checked;};
const requestedView=new URLSearchParams(location.search).get('view');
view(({hokusai:'wave',trex:'rex'})[requestedView]||requestedView in views&&requestedView||'entry');
document.querySelector('#status').textContent='Desktop museum review · WASD to move · drag to look · guide cue is a visual sample';
function animate(now){
 const dt=Math.min((now-last)/1000,.05);last=now;
 const motion=new T.Vector3((keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),0,(keys.has('KeyS')?1:0)-(keys.has('KeyW')?1:0));
 motion.applyAxisAngle(new T.Vector3(0,1,0),yaw).multiplyScalar(dt*130);camera.position.add(motion);
 renderer.setScissorTest(false);renderer.clear();renderer.render(scene,camera);
 if(document.querySelector('#ar').checked){renderer.setScissor(innerWidth*.28,innerHeight*.16,innerWidth*.44,innerHeight*.68);renderer.setScissorTest(true);renderer.clearDepth();renderer.render(cue,camera);}
 requestAnimationFrame(animate);
}
onresize=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)};
window.museumReview={scene,camera,renderer,view,ready:true};
requestAnimationFrame(animate);
