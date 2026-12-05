import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';

const homeFolder = fileURLToPath(new URL('./', import.meta.url));
const exhibits = JSON.parse(await readFile(join(homeFolder, 'exhibits.json'), 'utf8'));
const [mode = 'offline', countArg = '1', ...words] = process.argv.slice(2);

function verifyWav(bytes) {
  if (bytes.length < 44 || bytes.toString('ascii', 0, 4) !== 'RIFF' ||
      bytes.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('Expected a complete RIFF/WAVE audio file.');
  }
  if (bytes.readUInt32LE(4) + 8 !== bytes.length) throw new Error('Incomplete WAV download.');
}

async function checkOffline() {
  for (const [id, exhibit] of Object.entries(exhibits)) {
    const intro = exhibit.intro.map((_, i) => id + '-intro-' + String(i + 1).padStart(2, '0') + '.wav');
    for (const filename of [...intro, id + '-answer.wav']) {
      verifyWav(await readFile(join(homeFolder, 'media', filename)));
    }
    console.log('\n' + exhibit.title + ' • ' + exhibit.artist);
    console.log(exhibit.recordedQuestion.question + ' → ' + exhibit.recordedQuestion.pointTo);
    console.log(exhibit.recordedQuestion.answer);
    console.log('Listen: ' + join(homeFolder, 'media', id + '-answer.wav'));
  }
  console.log('\nBundled samples verified. To time the webhooks, open the HTTPS test in AR-Museum-Guide-Plan.md.');
}

function demoConfig() {
  const address = process.env.MUSEUM_WEBHOOK_BASE;
  const token = process.env.MUSEUM_DEMO_KEY;
  if (!address || !token) throw new Error('Set MUSEUM_WEBHOOK_BASE and MUSEUM_DEMO_KEY as shown in the HTTPS test in AR-Museum-Guide-Plan.md.');
  const base = new URL(address);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname);
  if (base.protocol !== 'https:' && !(local && base.protocol === 'http:')) {
    throw new Error('Use HTTPS for a hosted webhook.');
  }
  if (base.username || base.password || base.search || base.hash) throw new Error('Use the plain webhook base URL.');
  if (!base.pathname.endsWith('/')) base.pathname += '/';
  return { base, token };
}

async function post(config, path, payload) {
  const res = await fetch(new URL(path, config.base), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Museum-Demo': config.token },
    body: JSON.stringify(payload), redirect: 'error', signal: AbortSignal.timeout(35_000)
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw new Error(path + ' returned HTTP ' + res.status + (typeof msg.error === 'string' ? ' (' + msg.error + ')' : ''));
  }
  return res;
}

function summary(label, values) {
  if (!values.length) return;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  console.log(label + ' • median ' + median.toFixed(0) + ' ms, slowest ' + sorted.at(-1) + ' ms (n=' + sorted.length + ')');
}

async function measure() {
  const count = Number(countArg);
  if (!['fixed', 'live'].includes(mode) || !Number.isInteger(count) || count < 1 || count > 10) {
    throw new Error('Use node check-voice.mjs offline, or node check-voice.mjs fixed|live [1-10] ["question"].');
  }
  const config = demoConfig();
  const exhibitId = process.env.MUSEUM_EXHIBIT || 'great_wave';
  if (!Object.hasOwn(exhibits, exhibitId)) throw new Error('Unknown MUSEUM_EXHIBIT. See exhibits.json.');
  const exhibit = exhibits[exhibitId];
  const question = words.join(' ') || exhibit.recordedQuestion.question;
  const selectedDetailId = process.env.MUSEUM_DETAIL || null;
  const resultsRoot = resolve('museum-results');
  await mkdir(resultsRoot, { recursive: true });
  const output = await mkdtemp(join(resultsRoot, mode + '-'));
  const rows = [];
  console.log(exhibit.title + ' • ' + mode + ' • ' + question);
  for (let i = 1; i <= count; i++) {
    const row = { turn: i, answerMs: null, speechMs: null, totalMs: null, pointTo: null, status: 'ok' };
    const start = performance.now();
    try {
      const request = { mode, exhibitId, turnId: i, selectedDetailId, question };
      const res = await post(config, 'museum-guide-ask', request);
      const reply = await res.json();
      if (reply.turnId !== i || reply.exhibitId !== exhibitId || typeof reply.answer !== 'string' ||
          !reply.answer.trim() || (reply.pointTo !== null && !Object.hasOwn(exhibit.details, reply.pointTo))) {
        throw new Error('The answer did not match the active turn or an allowed pointing target.');
      }
      const answerAt = performance.now();
      row.answerMs = Math.round(answerAt - start);
      row.pointTo = reply.pointTo;
      if (i === 1) console.log(reply.answer + '  [pointTo=' + reply.pointTo + ']');
      if (mode === 'fixed' && (reply.pointTo !== exhibit.recordedQuestion.pointTo ||
          reply.answer !== exhibit.recordedQuestion.answer)) throw new Error('Unexpected recorded answer.');
      const speechStart = performance.now();
      const voice = await post(config, 'museum-guide-voice', { mode, exhibitId, turnId: i, answer: reply.answer });
      const bytes = Buffer.from(await voice.arrayBuffer());
      const voiceAt = performance.now();
      verifyWav(bytes);
      row.speechMs = Math.round(voiceAt - speechStart);
      row.totalMs = Math.round(voiceAt - start);
      await writeFile(join(output, 'reply.wav'), bytes);
      if (mode === 'live' && question === exhibit.recordedQuestion.question && reply.pointTo !== exhibit.recordedQuestion.pointTo) {
        throw new Error('The audio arrived but the guide missed the expected target ' + exhibit.recordedQuestion.pointTo + '.');
      }
      console.log('Turn ' + i + ': answer ' + row.answerMs + ' ms, full WAV ' + row.totalMs + ' ms');
    } catch (err) {
      row.status = 'failed';
      console.error('Turn ' + i + ': ' + err.message);
      process.exitCode = 1;
    }
    rows.push(row);
  }
  const columns = Object.keys(rows[0]);
  const csv = [columns.join(','), ...rows.map(row => columns.map(key => row[key] ?? '').join(','))].join('\n') + '\n';
  await writeFile(join(output, 'timings.csv'), csv);
  for (const [column, label] of [['answerMs', 'Answer JSON'], ['speechMs', 'Speech request and transfer'], ['totalMs', 'Question to full WAV']]) {
    summary(label, rows.map(row => row[column]).filter(Number.isFinite));
  }
  console.log(rows.filter(row => row.status === 'ok').length + '/' + count + ' passed. Results: ' + output);
}

try {
  if (mode === 'offline') await checkOffline();
  else await measure();
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
