import { readFile } from "node:fs/promises";

const media = new URL("../Assets/MuseumSource/museum-voice/media/", import.meta.url);

export const exhibits = {
  great_wave: {
    title: "The Great Wave", artist: "Katsushika Hokusai",
    facts: ["Japanese woodblock print, about 1830–32.", "It belongs to Thirty-six Views of Mount Fuji.", "The distant mountain looks small beside the wave."],
    details: {mount_fuji: "Small triangular peak in the hollow beneath the wave.", boat: "Long narrow boat near the foot of the wave.", wave_crest: "Curling crest with pale foam."},
    answer: "Look for the little triangular peak in the hollow beneath the wave. That is Mount Fuji.",
    pointTo: "mount_fuji", recording: "great_wave-answer.wav",
  },
  wheat_field_with_cypresses: {
    title: "Wheat Field with Cypresses", artist: "Vincent van Gogh",
    facts: ["Van Gogh painted this landscape outdoors in 1889.", "He sent his brother a drawing of the same view."],
    details: {cypresses: "Tall dark trees on the right.", wheat_field: "Golden field in the foreground.", clouds: "Broad winding shapes above the hills."},
    answer: "The cypresses are the tall, dark trees on the right. Follow their pointed tops into the sky.",
    pointTo: "cypresses", recording: "wheat_field_with_cypresses-answer.wav",
  },
  michelangelo_david: {
    title: "David", artist: "Michelangelo",
    facts: ["Michelangelo carved the original in marble from 1501 to 1504.", "The original is about 5.17 metres tall including the carved base.", "The preview study cast is scaled to about 2.3 metres.", "His weight rests on one leg."],
    details: {skull: "David looks intently to one side.", ribs: "One leg carries his weight while the other relaxes.", tail: "The sling crosses David's left shoulder."},
    answer: "The sling crosses David’s left shoulder. Follow his raised left hand to find it.",
    pointTo: "tail", recording: "david-answer.wav",
  },
};

export function recordedAudio(exhibit) {
  return readFile(new URL(exhibit.recording, media));
}
