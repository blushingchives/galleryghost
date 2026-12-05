const fs = require('fs');
const path = require('path');
const folder = path.resolve(__dirname, '../museum-voice');
const exhibitId = 'trex_skeleton';
const answer = 'Its long, powerful tail helped balance its large head and body as it moved on two legs.';
const card = {
  title: 'Tyrannosaurus rex',
  artist: 'Natural history exhibit',
  source: 'https://www.nhm.ac.uk/discover/dino-directory/tyrannosaurus.html',
  sources: ['https://www.nhm.ac.uk/discover/dino-directory/tyrannosaurus.html', 'https://www.nms.ac.uk/discover-catalogue/tyrannosaurus-rex'],
  notes: ['Tyrannosaurus rex was a carnivorous dinosaur that moved on two legs.', 'It lived in North America during the Late Cretaceous, about 68 to 66 million years ago.', 'Adults typically reached about 12 metres in length. Size varied between individuals.', 'The long tail helped balance its large head and body.', 'The exhibit is a static digital reproduction of a skeleton, uniformly scaled to 12 metres long.'],
  details: {skull: 'The large skull at the front of the skeleton, with its jaws and teeth.', ribs: 'The curved ribs below the spine, enclosing the chest.', tail: 'The long chain of vertebrae extending behind the hips, which helped balance the animal.'},
  intro: ['This is Tyrannosaurus rex, one of the largest meat-eating dinosaurs.', 'An adult could reach about twelve metres from its head to the tip of its tail.', 'Look at the huge skull, the deep rib cage, and the long tail that helped balance its body.'],
  recordedQuestion: {question: 'Why is its tail so long?', answer, pointTo: 'tail'}
};
function read(relative) { return JSON.parse(fs.readFileSync(path.join(folder, relative), 'utf8')); }
function save(relative, value) { fs.writeFileSync(path.join(folder, relative), JSON.stringify(value, null, 2) + '\n'); }
function extendLiteral(code, variable, value) {
  const expression = new RegExp('^const ' + variable + ' = ([\\s\\S]*?);\\r?\\n');
  const match = code.match(expression);
  if (!match) throw new Error('Missing workflow literal ' + variable);
  const data = JSON.parse(match[1]);
  data[exhibitId] = value;
  return code.replace(expression, 'const ' + variable + ' = ' + JSON.stringify(data, null, 2) + ';\n');
}
const exhibits = read('exhibits.json'); exhibits[exhibitId] = card; save('exhibits.json', exhibits);
const question = read('workflows/01-question.json');
const prepareQuestion = question.nodes.find(n => n.name === 'Prepare question');
prepareQuestion.parameters.jsCode = extendLiteral(prepareQuestion.parameters.jsCode, 'exhibits', card);
save('workflows/01-question.json', question);
const voice = read('workflows/02-voice.json');
const prepareVoice = voice.nodes.find(n => n.name === 'Prepare voice');
prepareVoice.parameters.jsCode = extendLiteral(prepareVoice.parameters.jsCode, 'recorded', answer);
const recordingsNode = voice.nodes.find(n => n.name === 'Recorded WAV files');
const recordings = JSON.parse(recordingsNode.parameters.jsonOutput);
recordings[exhibitId] = fs.readFileSync(path.join(folder, 'media/tyrannosaurus-answer.wav')).toString('base64');
recordingsNode.parameters.jsonOutput = JSON.stringify(recordings, null, 2);
save('workflows/02-voice.json', voice);
// Exercise the production fixed-answer branch with the same node source n8n executes.
const result = new Function('$input', prepareQuestion.parameters.jsCode)({first: () => ({json:{body:{mode:'fixed',exhibitId,turnId:12,question:card.recordedQuestion.question}}})});
if (result[0].json.body.answer !== answer || result[0].json.body.pointTo !== 'tail') throw new Error('Dinosaur workflow fixed-answer regression');
console.log('Dinosaur fact card, fixed answer, and recorded voice added and checked.');
