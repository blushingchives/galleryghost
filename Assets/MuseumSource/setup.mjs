import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const plan = resolve(process.argv[2]);
const target = process.argv[3] ? resolve(process.argv[3]) : join(dirname(plan), 'museum-voice');
const markdown = readFileSync(plan, 'utf8').replace(/\r\n/g, '\n');

function section(label) {
  const marker = new RegExp('^' + '\x60'.repeat(3) + '\\w+ museum-' + label + '\\n', 'm');
  const start = marker.exec(markdown);
  if (!start) throw new Error('Missing source block: ' + label);
  const content = markdown.slice(start.index + start[0].length);
  const end = /^\x60{3}[ \t]*$/m.exec(content);
  if (!end) throw new Error('Unclosed source block: ' + label);
  return content.slice(0, end.index).trimEnd();
}

function run(program, args, cwd) {
  const result = spawnSync(program, args, { cwd, encoding: 'utf8', windowsHide: true });
  if (result.error || result.status !== 0) {
    throw new Error(program + ' could not finish. ' + (result.error?.message || result.stderr || result.stdout));
  }
}

function record(folder, lines) {
  const filters = spawnSync('ffmpeg', ['-hide_banner', '-filters'], { encoding: 'utf8', windowsHide: true });
  if (filters.status === 0 && /\bflite\s/.test(filters.stdout)) {
    for (const line of lines) {
      writeFileSync(join(folder, 'utterance.txt'), line.text, 'utf8');
      run('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-f', 'lavfi', '-i',
        'flite=textfile=utterance.txt:voice=slt', '-ar', '24000', '-ac', '1',
        '-c:a', 'pcm_s16le', '-map_metadata', '-1', line.file], folder);
    }
    rmSync(join(folder, 'utterance.txt'));
    return;
  }
  if (process.platform !== 'win32') throw new Error('Audio setup needs FFmpeg with the flite filter on this operating system.');
  writeFileSync(join(folder, 'utterances.json'), JSON.stringify(lines), 'utf8');
  run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', section('windows-voice')], folder);
  rmSync(join(folder, 'utterances.json'));
}

function prepare(folder) {
  const exhibits = JSON.parse(section('exhibits'));
  const question = JSON.parse(section('question-workflow'));
  const voice = JSON.parse(section('voice-workflow'));
  // Follow current Gemini examples, which do not pin a beta revision header.
  for (const workflow of [question, voice]) {
    for (const node of workflow.nodes) {
      const headers = node.parameters?.headerParameters?.parameters;
      if (headers) node.parameters.headerParameters.parameters = headers.filter(h => h.name.toLowerCase() !== 'api-revision');
    }
  }
  const files = [];
  for (const [id, exhibit] of Object.entries(exhibits)) {
    exhibit.intro.forEach((text, i) => files.push({
      file: 'media/' + id + '-intro-' + String(i + 1).padStart(2, '0') + '.wav', text
    }));
    files.push({ file: 'media/' + id + '-answer.wav', text: exhibit.recordedQuestion.answer });
  }
  mkdirSync(join(folder, 'media'));
  mkdirSync(join(folder, 'workflows'));
  record(folder, files);

  const answerText = {};
  const answerAudio = {};
  for (const [id, exhibit] of Object.entries(exhibits)) {
    answerText[id] = exhibit.recordedQuestion.answer;
    answerAudio[id] = readFileSync(join(folder, 'media', id + '-answer.wav')).toString('base64');
  }
  const json = data => JSON.stringify(data, null, 2);
  const params = (flow, name) => flow.nodes.find(node => node.name === name).parameters;
  params(question, 'Prepare question').jsCode = section('prepare-question').replace('__EXHIBITS__', () => json(exhibits));
  params(question, 'Read answer').jsCode = section('read-answer');
  params(voice, 'Prepare voice').jsCode = section('prepare-voice').replace('__ANSWERS__', () => json(answerText));
  params(voice, 'Read speech').jsCode = section('read-voice');
  params(voice, 'Recorded WAV files').jsonOutput = json(answerAudio);
  writeFileSync(join(folder, 'exhibits.json'), json(exhibits) + '\n');
  writeFileSync(join(folder, 'workflows', '01-question.json'), json(question) + '\n');
  writeFileSync(join(folder, 'workflows', '02-voice.json'), json(voice) + '\n');
  writeFileSync(join(folder, 'check-voice.mjs'), section('timing-client') + '\n');
  run(process.execPath, ['check-voice.mjs', 'offline'], folder);
}

if (existsSync(target)) throw new Error('Folder already exists: ' + target + '. Reuse it or choose another output folder.');
const stage = mkdtempSync(join(dirname(target), '.museum-voice-'));
try {
  prepare(stage);
  renameSync(stage, target);
  console.log('Ready: ' + target);
} finally {
  if (existsSync(stage)) console.log("Staging retained for inspection: " + stage);
}
