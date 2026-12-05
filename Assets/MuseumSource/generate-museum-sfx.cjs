const fs = require('fs');
const path = require('path');
const audio = require('C:/Users/wenka/.codex/plugins/cache/ls-extensions/ls-clad/1.1.0/skills/build-sfx/tools');
const PROJECT_ASSETS_SFX = 'C:/Users/wenka/data/spectest1/musguide/Assets/GeneratedSFX';
fs.mkdirSync(PROJECT_ASSETS_SFX, {recursive: true});
for (const [name, duration, source] of [
  ['MuseumButtonClick', 0.07, audio.sfx_presets.uiClick({character:'soft'})],
  ['MuseumEngaged', 0.22, audio.sfx_presets.uiHover({})]
]) {
  const result = new Float32Array(Math.round(44100 * duration));
  result.set(source.subarray(0, result.length));
  audio.mix_bus.masterChain(result, {normalize:'peak'});
  for (let i=0; i<result.length; i++) result[i] *= 0.25;
  audio.fadeOut(result, 0.008);
  const file = path.join(PROJECT_ASSETS_SFX, name+'.wav');
  audio.WavBuilder.write(result, file);
  const wav = fs.readFileSync(file);
  if (wav.toString('ascii',0,4)!=='RIFF' || wav.toString('ascii',8,12)!=='WAVE' || wav.length<1000) throw new Error('Invalid WAV: '+file);
  console.log(name, wav.length, 'bytes', duration, 'seconds');
}
