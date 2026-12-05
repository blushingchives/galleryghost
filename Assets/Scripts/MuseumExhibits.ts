// Immutable exhibit facts and calibrated texture coordinates, measured on the bundled artwork images.
export type DetailId = "scream_figure" | "scream_sky" | "cypresses" | "wheat_field" | "clouds" | "skull" | "ribs" | "tail";
export interface Detail {label: string; description: string; rect?: {x: number; y: number; w: number; h: number}; outline?: [number, number][];}
export interface Exhibit {id: string; title: string; artist: string; imageWidth: number; imageHeight: number; intro: string[]; details: Partial<{[id in DetailId]: Detail}>; recordedQuestion: {question: string; answer: string; pointTo: DetailId}; extraQuestion: {question: string; answer: string; pointTo: DetailId};}
export const EXHIBITS: Exhibit[] = [
  {
    id: "great_wave", title: "The Scream", artist: "Edvard Munch", imageWidth: 960, imageHeight: 1192,
    intro: ["Edvard Munch painted this version of The Scream in eighteen ninety-three.", "Follow the straight railing into the distance, then look up at the curves in the sky.", "Munch described sensing a scream pass through nature. Look at how those curves echo the shape of the figure."],
    details: {
      scream_figure: {label: "Figure and hands", description: "The central figure with both hands against its head.", rect: {x: .43, y: .48, w: .19, h: .21}},
      scream_sky: {label: "Sky", description: "The curved red and orange bands above the horizon.", rect: {x: .13, y: .065, w: .73, h: .21}}
    },
    recordedQuestion: {question: "Is the figure screaming?", answer: "Look at the hands pressed against the sides of the head. The figure could be hearing a scream. Munch described sensing it pass through nature.", pointTo: "scream_figure"},
    extraQuestion: {question: "Why does the sky look like it is moving?", answer: "Follow the red and orange bands above the horizon. They bend across the sky and echo the curves of the landscape and the figure.", pointTo: "scream_sky"}
  },
  {
    id: "wheat_field_with_cypresses", title: "Wheat Field with Cypresses", artist: "Vincent van Gogh", imageWidth: 1200, imageHeight: 955,
    intro: ["Look at the tall, dark trees on the right. They are cypresses.", "Van Gogh painted this landscape outdoors in 1889.", "He also sent his brother a drawing of the same view."],
    details: {
      cypresses: {label: "Cypresses", description: "The tall, dark trees at the right of the painting.", rect: {x: .704, y: .073, w: .213, h: .581}},
      wheat_field: {label: "Wheat field", description: "The golden field across the foreground.", rect: {x: .24, y: .71, w: .52, h: .16}},
      clouds: {label: "Clouds", description: "The broad, winding shapes in the sky above the hills.", rect: {x: .058, y: .063, w: .642, h: .44}}
    },
    recordedQuestion: {question: "Which trees are the cypresses?", answer: "The cypresses are the tall, dark trees on the right. Follow their pointed tops into the sky.", pointTo: "cypresses"},
    extraQuestion: {question: "Where is the wheat field?", answer: "The wheat field is the golden area across the bottom of the painting. Look for the curved brushstrokes that make the wheat seem to sway.", pointTo: "wheat_field"}
  },
  {
    id: "michelangelo_david", title: "David", artist: "Michelangelo · scaled study cast", imageWidth: 1, imageHeight: 1,
    intro: ["This is a scaled study cast of David, carved in marble by Michelangelo.", "The original stands more than five metres tall, including its carved base.", "Notice how David rests his weight on one leg and carries the sling over his left shoulder."],
    details: {
      skull: {label: "Face", description: "David looks intently to one side."},
      ribs: {label: "Stance", description: "His weight rests on one leg, while the other relaxes."},
      tail: {label: "Sling", description: "David carries the sling across his left shoulder."}
    },
    recordedQuestion: {question: "Where is David’s sling?", answer: "The sling crosses David’s left shoulder. Follow his raised left hand to find it.", pointTo: "tail"},
    extraQuestion: {question: "Why is David standing like that?", answer: "David rests most of his weight on his right leg and relaxes his left. This shifted stance is called contrapposto, and it makes the figure look poised to move.", pointTo: "ribs"}
  }
];