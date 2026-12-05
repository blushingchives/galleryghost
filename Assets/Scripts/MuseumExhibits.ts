// Immutable exhibit facts and calibrated texture coordinates, measured on the bundled Met images.
export type DetailId = "mount_fuji" | "boat" | "wave_crest" | "cypresses" | "wheat_field" | "clouds" | "skull" | "ribs" | "tail";
export interface Detail {label: string; description: string; rect?: {x: number; y: number; w: number; h: number}; outline?: [number, number][];}
export interface Exhibit {id: string; title: string; artist: string; imageWidth: number; imageHeight: number; intro: string[]; details: Partial<{[id in DetailId]: Detail}>; recordedQuestion: {question: string; answer: string; pointTo: DetailId}; extraQuestion: {question: string; answer: string; pointTo: DetailId};}
export const EXHIBITS: Exhibit[] = [
  {
    id: "great_wave", title: "The Great Wave", artist: "Katsushika Hokusai", imageWidth: 1200, imageHeight: 820,
    intro: ["Hokusai made this woodblock print for a series about Mount Fuji.", "Follow the curve of the wave down to the horizon.", "The little triangle you see in the distance is the mountain the series is named after."],
    details: {
      mount_fuji: {label: "Mount Fuji", description: "The small triangular mountain in the distance, framed by the hollow under the wave.", rect: {x: .575, y: .637, w: .117, h: .09}},
      boat: {label: "Boat", description: "One of the long, narrow boats near the foot of the wave.", rect: {x: .39, y: .74, w: .43, h: .22},
        outline: [[.40,.75],[.44,.79],[.48,.833],[.57,.87],[.67,.885],[.73,.865],[.81,.875],[.79,.92],[.74,.955],[.65,.966],[.55,.944],[.475,.90],[.43,.835]]},
      wave_crest: {label: "Wave crest", description: "The curling blue wave with pale fingers of foam.", rect: {x: .225, y: .11, w: .367, h: .329}}
    },
    recordedQuestion: {question: "Where is Mount Fuji?", answer: "Look for the little triangular peak in the hollow beneath the wave. That is Mount Fuji.", pointTo: "mount_fuji"},
    extraQuestion: {question: "Where are the boats?", answer: "Look beneath the breaking wave. The long, narrow boats sit low in the water, with their crews crouched as the waves rise around them.", pointTo: "boat"}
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