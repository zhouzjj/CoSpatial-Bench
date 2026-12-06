const examples = [
  {
    title: 'Television on a bookshelf', split: 'Base', type: 'Multiple relations', image: 'bookshelf', alt: 'A television on shelves holding books and DVDs beside a bicycle.',
    question: 'Where is the television?',
    options: ['Directly above the shelf filled with DVDs.', 'On the row of bookshelves against the wall to the right of the bicycle, above the rows of books.', 'On the top shelf, directly below the picture frame.', 'None of the above options is correct.'],
    gold: [0, 1], explanation: 'The DVD shelf and the bicycle give two valid ways to locate the same television.'
  },
  {
    title: 'Around the dining table', split: 'Augmented', type: 'Person-centered viewpoint', image: 'dining', alt: 'Children and adults seated around a dining table.',
    question: 'Taking the current body-facing direction of the boy in the gray short-sleeved T-shirt seated at the far end of the dining table as “forward,” where is the child wearing green from that boy’s perspective?',
    options: ['In a seat on the window side of the dining table, directly facing the tabletop with a green plate and a beer bottle.', 'The child wearing green sits beside the dining table, near the woman wearing a burgundy top.', 'Seated on the right of the side of the dining table closest to the plants.', 'At the right end of the long dining table.', 'None of the above options is correct.'],
    gold: [1, 2], explanation: 'Use the seated boy’s orientation for the directional description in C.'
  },
  {
    title: 'A reflected matrix', split: 'Augmented', type: 'Mirror transformation', image: 'matrix', alt: 'A matrix of outlined shapes with one question mark and lettered options beneath it.',
    question: 'Suppose all spatial elements in the image (the shapes and question mark in the upper matrix, and the option shapes below) are reflected left to right about the image’s vertical centerline, while the matrix row and column indices, the option letters, and all other coordinate definitions remain fixed. Where is the question-mark shape?',
    options: ['To the left of the circle containing two small squares in the third row.', 'Slightly below the center of the image.', 'At the very top of the options area.', 'None of the above options is correct.'],
    gold: [0], explanation: 'The horizontal reflection reverses the left–right relation in the third row.'
  },
  {
    title: 'A dog at the shore', split: 'Base', type: 'Object location', image: 'shore', alt: 'A shoreline scene with boats and a spotted dog.',
    question: 'Where is the white spotted dog?',
    options: ['To the right of the red boat, near the shore.', 'None of the above options is correct.'],
    gold: [1], explanation: 'The proposed position relative to the red boat does not fit the scene.'
  },
  {
    title: 'Beside the fireplace', split: 'Augmented', type: 'Attribute-based reference', image: 'fireplace', alt: 'A living room containing a fireplace, television and small green table.',
    question: 'Where is the device used to display or play audiovisual content?',
    options: ['To the right of the fireplace.', 'Beside the small green table.', 'None of the above options is correct.'],
    gold: [0, 1], explanation: 'The functional description identifies the television. Both the fireplace and the green table locate it.'
  }
];

// Model, Base EM/EFC/FSR, Augmented EM/EFC/FSR. Option-order seed 42.
const seed42 = [
  ["Gemini 3.8 Flash High", 33.13, 49.94, 19.5, 27.88, 45.74, 16.73],
  ["Qwen3.8-Max", 32.93, 41.08, 42.21, 32.12, 41.66, 38.01],
  ["Claude Opus 5.5 High", 31.52, 42.67, 38.08, 33.13, 44.05, 31.14],
  ["GPT-6 Astra High", 30.91, 39.16, 44.99, 26.67, 33.69, 48.74],
  ["Doubao Seed 2.0 Pro High", 27.47, 42.33, 18.06, 25.25, 39.22, 16.25],
  ["Qwen3.8-27B", 27.47, 36.95, 42.52, 25.25, 39.37, 30.08],
  ["Gemini 3.1 Pro High", 27.27, 41.12, 30.44, 28.89, 42.73, 23.6],
  ["GPT-6 Sol High", 26.87, 35.73, 52.84, 27.47, 35.18, 45.55],
  ["GPT-5.6 Sol High", 25.86, 32.48, 57.69, 26.46, 32.24, 52.71],
  ["Kimi K3 High", 25.05, 36.43, 44.89, 25.05, 37.41, 34.72],
  ["Qwen3.5-4B", 18.99, 30.89, 39.42, 18.38, 28.04, 39.26],
  ["Qwen3-VL-8B Thinking", 14.95, 27.65, 38.7, 15.56, 30.39, 33.66],
  ["Qwen3-VL-8B Instruct", 11.52, 27.22, 36.02, 9.9, 25.15, 31.24]
];

// Model, Base EM/EFC/FSR, Augmented EM/EFC/FSR. Option-order seed 24.
const seed24 = [
  ["Gemini 3.8 Flash High", 31.72, 48.46, 20.43, 29.29, 45.34, 16.73],
  ["Qwen3.8-Max", 33.33, 41.46, 43.65, 29.9, 40.42, 38.1],
  ["Claude Opus 5.5 High", 32.93, 43.72, 38.18, 31.92, 42.68, 31.04],
  ["GPT-6 Astra High", 30.91, 38.07, 50.36, 27.27, 34.61, 48.74],
  ["Doubao Seed 2.0 Pro High", 26.46, 40.82, 16.82, 26.06, 40.94, 16.15],
  ["Gemini 3.1 Pro High", 28.08, 41.12, 32.51, 27.88, 40.74, 24.95],
  ["GPT-6 Sol High", 25.86, 33.62, 53.66, 26.06, 33.86, 47.39],
  ["GPT-5.6 Sol High", 25.25, 31.16, 58.51, 26.26, 32.96, 52.71],
  ["Kimi K3 High", 25.66, 36.46, 43.03, 24.85, 35.81, 37.91],
  ["Qwen3.8-27B", 28.08, 38.78, 39.32, 24.04, 39.02, 31.24],
  ["Qwen3-VL-8B Thinking", 16.16, 29.14, 41.38, 13.94, 28.56, 34.82],
  ["Qwen3.5-4B", 20.61, 28.9, 40.35, 18.18, 26.15, 38.97],
  ["Qwen3-VL-8B Instruct", 10.71, 25.47, 38.39, 10.1, 26.44, 31.91]
];

// Model, C0/P/PR (EM, EFC, FSR, exact count), assigned-error profile, R1/R2 direction. Tables 14, 16 and 17.
const diagnosticRows = [
  ["Qwen3.8-Max", [32.93, 41.08, 42.21, 163.0], [51.72, 59.28, 24.87, 256.0], [70.51, 76.97, 9.49, 349.0], [322.0, 629.0, 64.07, 35.93, 15.53], [193.0, 81.0, 70.44, 100.0, 77.0, 56.5]],
  ["Qwen3.8-27B", [27.47, 36.95, 42.52, 136.0], [47.27, 57.93, 19.71, 234.0], [66.67, 76.57, 6.81, 330.0], [356.0, 696.0, 58.19, 41.81, 18.54], [180.0, 96.0, 65.22, 130.0, 96.0, 57.52]],
  ["Qwen3.5-4B", [18.99, 30.89, 39.42, 94.0], [34.95, 46.75, 24.25, 173.0], [53.13, 64.81, 10.22, 263.0], [366.0, 784.0, 49.23, 50.77, 25.68], [171.0, 109.0, 61.07, 75.0, 129.0, 36.76]],
  ["GPT-6 Astra", [30.91, 39.16, 44.99, 153.0], [48.69, 56.54, 18.37, 241.0], [58.79, 65.73, 11.56, 291.0], [340.0, 640.0, 68.59, 31.41, 17.06], [204.0, 76.0, 72.86, 109.0, 75.0, 59.24]],
  ["Doubao Seed 2.0 Pro", [27.47, 42.33, 18.06, 136.0], [40.61, 55.4, 8.26, 201.0], [49.29, 64.53, 4.44, 244.0], [359.0, 759.0, 31.36, 68.64, 20.33], [99.0, 181.0, 35.36, 61.0, 202.0, 23.19]],
  ["Gemini 3.8 Flash", [33.13, 49.94, 19.5, 164.0], [47.47, 63.35, 5.16, 235.0], [60.4, 75.82, 2.06, 299.0], [330.0, 638.0, 31.19, 68.81, 18.79], [107.0, 149.0, 41.8, 27.0, 170.0, 13.71]]
];

// Table 15. Category, errors, share, false selections, omissions.
const taxonomy = [
  ["P1 · Visual localization", 345.0, 8.32, 138.0, 207.0],
  ["P2 · Visual attributes", 242.0, 5.84, 88.0, 154.0],
  ["P3 · Counting and ordinal judgments", 36.0, 0.87, 12.0, 24.0],
  ["P4 · Two-dimensional visual relations", 537.0, 12.95, 310.0, 227.0],
  ["P5 · Perceptual hallucination", 89.0, 2.15, 66.0, 23.0],
  ["R1 · Spatial reasoning", 1646.0, 39.7, 954.0, 692.0],
  ["R2 · Logical and semantic reasoning", 1251.0, 30.17, 502.0, 749.0]
];

// Table 3. Qwen3.5-4B Base evaluation.
const postTraining = [
  ["Base Model", 18.99, 30.89, 39.42],
  ["Answer-only SFT", 19.14, 29.64, 46.75],
  ["GRPO (EM)", 18.79, 26.79, 50.77],
  ["GRPO (EFC)", 20.4, 28.78, 49.74],
  ["GRPO (PEFC)", 22.02, 32.7, 36.22]
];
