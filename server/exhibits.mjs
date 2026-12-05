import { readFile } from "node:fs/promises";

const media = new URL("../Assets/MuseumSource/museum-voice/media/", import.meta.url);

export const exhibits = {
  great_wave: {
    title: "The Scream", artist: "Edvard Munch",
    facts: ["This version was painted in 1893.", "Munch described sensing a scream pass through nature.", "The figure presses both hands against its head."],
    details: {scream_figure: "The central figure and its hands.", scream_sky: "The red and orange bands above the horizon."},
    answer: "Look at the hands pressed against the sides of the head. The figure could be hearing a scream. Munch described sensing it pass through nature.",
    pointTo: "scream_figure", recording: "the_scream-answer.wav",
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
