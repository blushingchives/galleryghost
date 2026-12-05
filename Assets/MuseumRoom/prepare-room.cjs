// Preserve the CC0 gallery source geometry while decoding KHR_mesh_quantization
// to ordinary FLOAT vertex attributes for the Lens Studio importer.
const fs = require('fs');
const path = require('path');
const source = path.resolve(__dirname, '../MuseumMedia/gallery.glb');
const target = path.resolve(__dirname, 'MuseumRoom.glb');
const sourceBytes = fs.readFileSync(source);
const jsonLength = sourceBytes.readUInt32LE(12);
const doc = JSON.parse(sourceBytes.subarray(20, 20 + jsonLength).toString('utf8'));
const binaryStart = 20 + jsonLength + 8;
const binaryLength = sourceBytes.readUInt32LE(20 + jsonLength);
const original = sourceBytes.subarray(binaryStart, binaryStart + binaryLength);
const chunks = [original];
let total = original.length;
let converted = 0;
const components = {SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16};
const readers = {
  5120:[1,(b,o)=>b.readInt8(o),127,-1],
  5121:[1,(b,o)=>b.readUInt8(o),255,0],
  5122:[2,(b,o)=>b.readInt16LE(o),32767,-1],
  5123:[2,(b,o)=>b.readUInt16LE(o),65535,0],
  5125:[4,(b,o)=>b.readUInt32LE(o),4294967295,0]
};
for (const accessor of doc.accessors) {
  if (accessor.type === 'SCALAR' || accessor.componentType === 5126) continue;
  if (accessor.sparse) throw new Error('Sparse vertex accessor requires explicit decoding.');
  const [bytes, read, divisor, floor] = readers[accessor.componentType];
  const count = components[accessor.type];
  const view = doc.bufferViews[accessor.bufferView];
  const stride = view.byteStride || count * bytes;
  const start = (view.byteOffset || 0) + (accessor.byteOffset || 0);
  const data = Buffer.alloc(accessor.count * count * 4);
  const min = Array(count).fill(Infinity), max = Array(count).fill(-Infinity);
  for (let i=0;i<accessor.count;i++) for (let c=0;c<count;c++) {
    let value = read(original, start + i * stride + c * bytes);
    if (accessor.normalized) value = Math.max(floor, value / divisor);
    data.writeFloatLE(value,(i*count+c)*4);
    min[c]=Math.min(min[c],value); max[c]=Math.max(max[c],value);
  }
  const padding = (4 - total % 4) % 4;
  if(padding){chunks.push(Buffer.alloc(padding));total+=padding;}
  accessor.bufferView = doc.bufferViews.length;
  accessor.byteOffset = 0;
  accessor.componentType = 5126;
  delete accessor.normalized;
  if(accessor.min)accessor.min=min;
  if(accessor.max)accessor.max=max;
  doc.bufferViews.push({buffer:0,byteOffset:total,byteLength:data.length,target:34962});
  chunks.push(data); total+=data.length; converted++;
}
const root = doc.nodes[0];
const keep = n => /^(00[0-9]|01[01]|04[2-5]|04[9]|05[01]|05[5-9]|06[0-3]|086)-/.test(n);
const kept = root.children.filter(i=>keep(doc.nodes[i].name));
root.children = kept;
root.name = 'Museum Room - sourced shell and two frame surrounds';
doc.scenes=[{name:'Museum room prototype',nodes:[0]}]; doc.scene=0;
doc.extensionsUsed=(doc.extensionsUsed||[]).filter(x=>x!=='KHR_mesh_quantization');
doc.extensionsRequired=(doc.extensionsRequired||[]).filter(x=>x!=='KHR_mesh_quantization');
doc.buffers=[{byteLength:total}];
let json = Buffer.from(JSON.stringify(doc),'utf8');
json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
let binary=Buffer.concat(chunks);
binary=Buffer.concat([binary,Buffer.alloc((4-binary.length%4)%4)]);
const header=Buffer.alloc(12), jh=Buffer.alloc(8), bh=Buffer.alloc(8);
header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(12+8+json.length+8+binary.length,8);
jh.writeUInt32LE(json.length);jh.writeUInt32LE(0x4e4f534a,4);
bh.writeUInt32LE(binary.length);bh.writeUInt32LE(0x004e4942,4);
fs.writeFileSync(target,Buffer.concat([header,jh,json,bh,binary]));
const result={source,target,convertedAccessors:converted,kept:kept.map(i=>doc.nodes[i].name),byteLength:fs.statSync(target).size};
fs.writeFileSync(path.resolve(__dirname,'source-preparation.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
