export type MovementPattern =
  | "bench"
  | "fly"
  | "pushup"
  | "dip"
  | "squat"
  | "leg_ext"
  | "leg_curl"
  | "deadlift"
  | "hip_thrust"
  | "ohp"
  | "row"
  | "pulldown"
  | "curl"
  | "triceps"
  | "raise"
  | "lunge"
  | "calf"
  | "ab_wheel"
  | "plank"
  | "leg_raise"
  | "cardio";

export type FormGuide = {
  pattern: MovementPattern;
  cues: string[];
  youtubeId: string;
  youtubeSearchUrl: string;
  videoUrl?: string;
};

const FORM_VIDEO_BY_NAME: Record<string, string> = {
  "Barbell Bench Press": "/videos/form/barbell-bench-press.mp4",
  "Close-Grip Bench Press": "/videos/form/barbell-bench-press.mp4",
  "Incline Dumbbell Press": "/videos/form/incline-dumbbell-press.mp4",
};

// Verified tutorial IDs for core compound patterns
const VIDEO_BY_NAME: Record<string, string> = {
  "Barbell Bench Press": "vcBig73ojpE",
  "Incline Dumbbell Press": "34XRmMTrm-UQ",
  "Dumbbell Bench Press": "34XRmMTrm-UQ",
  "Close-Grip Bench Press": "vcBig73ojpE",
  "Back Squat": "bEv6CCg2BC8",
  "Front Squat": "vmNPOjaGrVE",
  Deadlift: "wYREQkVtvEc",
  "Romanian Deadlift": "x9XyswWefQ8",
  "Overhead Press": "QAo08lKP_Co",
  "Dumbbell Shoulder Press": "XWv35728h8s",
};

const PATTERN_FALLBACK_VIDEO: Record<MovementPattern, string> = {
  bench: "vcBig73ojpE",
  fly: "34XRmMTrm-UQ",
  pushup: "vcBig73ojpE",
  dip: "vcBig73ojpE",
  squat: "bEv6CCg2BC8",
  leg_ext: "bEv6CCg2BC8",
  leg_curl: "x9XyswWefQ8",
  deadlift: "wYREQkVtvEc",
  hip_thrust: "x9XyswWefQ8",
  ohp: "QAo08lKP_Co",
  row: "wYREQkVtvEc",
  pulldown: "QAo08lKP_Co",
  curl: "XWv35728h8s",
  triceps: "vcBig73ojpE",
  raise: "XWv35728h8s",
  lunge: "bEv6CCg2BC8",
  calf: "bEv6CCg2BC8",
  ab_wheel: "vmNPOjaGrVE",
  plank: "vmNPOjaGrVE",
  leg_raise: "vmNPOjaGrVE",
  cardio: "bEv6CCg2BC8",
};

const PATTERN_CUES: Record<MovementPattern, string[]> = {
  bench: [
    "Retract shoulder blades into the bench and plant both feet firmly.",
    "Lower the bar under control to mid-chest with elbows at ~45°.",
    "Press up in a slight arc toward the shoulders without flaring elbows.",
  ],
  fly: [
    "Keep a soft, fixed bend in both elbows throughout the entire rep.",
    "Open arms wide until you feel a deep stretch across the chest.",
    "Sweep handles together in a hugging arc and squeeze at the center.",
  ],
  pushup: [
    "Keep a straight line from head through heels—brace abs and glutes.",
    "Lower chest toward the floor with elbows angled ~45° back.",
    "Press the floor away until arms lock out without sagging hips.",
  ],
  dip: [
    "Depress shoulders away from your ears and lean torso slightly forward.",
    "Lower until upper arms reach parallel to the floor.",
    "Drive straight up through the palms to full elbow lockout.",
  ],
  squat: [
    "Brace your core, set feet shoulder-width, and keep chest proud.",
    "Sit hips back and down; track knees in line with your toes.",
    "Reach parallel depth, then drive evenly through mid-foot to lockout.",
  ],
  leg_ext: [
    "Align knee joint with the machine pivot and keep hips seated.",
    "Extend legs smoothly until quads are fully contracted at the top.",
    "Lower under control for 2 seconds without slamming the stack.",
  ],
  leg_curl: [
    "Keep hips pressed flat against the pad—don't arch your lower back.",
    "Curl heels smoothly toward your glutes and squeeze hamstrings.",
    "Control the eccentric return to full extension.",
  ],
  deadlift: [
    "Stand with mid-foot under the bar and grip just outside your shins.",
    "Pull slack out of the bar, flatten your back, and engage lats.",
    "Push the floor away while keeping the bar close to your legs.",
  ],
  hip_thrust: [
    "Rest upper back (bottom of shoulder blades) across the bench edge.",
    "Drive through heels with ribs tucked until torso is parallel to floor.",
    "Squeeze glutes hard at the top without hyperextending lower back.",
  ],
  ohp: [
    "Grip just outside shoulders with vertical forearms and tight glutes.",
    "Press straight overhead, tucking your chin slightly as the bar passes.",
    "Push your head through at the top to lock out over mid-foot.",
  ],
  row: [
    "Hinge at the hips with a neutral spine and braced core.",
    "Pull elbows back toward your ribs, squeezing shoulder blades together.",
    "Lower the weight slowly without rounding your lower back.",
  ],
  pulldown: [
    "Keep chest lifted and depress shoulder blades before bending elbows.",
    "Drive elbows down toward your sides until the bar reaches upper chest.",
    "Control the eccentric stretch all the way back to the top.",
  ],
  curl: [
    "Pin elbows softly at your sides without swinging your torso.",
    "Curl smoothly until forearms meet biceps with wrists neutral.",
    "Lower slowly over 2–3 seconds to keep tension on the biceps.",
  ],
  triceps: [
    "Keep upper arms locked in place beside your torso or overhead.",
    "Extend elbows fully and squeeze the triceps at peak contraction.",
    "Return under control without letting elbows drift forward.",
  ],
  raise: [
    "Stand tall with a slight bend in the elbows and braced core.",
    "Lead with your elbows/pinkies up to shoulder height, no shrugging.",
    "Pause briefly at the top and lower smoothly.",
  ],
  lunge: [
    "Keep torso upright and take a controlled, balanced stride.",
    "Lower back knee toward the floor while front knee tracks over toes.",
    "Drive through the front heel to return to the starting stance.",
  ],
  calf: [
    "Pause at the bottom for a full Achilles/calf stretch.",
    "Drive straight up onto the balls of your feet and hold for 1 second.",
    "Avoid bouncing at the bottom of each rep.",
  ],
  ab_wheel: [
    "Start kneeling with glutes squeezed and ribs tucked (posterior pelvic tilt).",
    "Roll forward slowly, keeping arms straight and lower back flat—never sag.",
    "Pull back with your lats and abs to return over your knees.",
  ],
  plank: [
    "Stack elbows directly under shoulders and press forearms into the floor.",
    "Squeeze glutes and brace abs so head, hips, and heels form one line.",
    "Breathe steadily while holding tension without letting hips drop.",
  ],
  leg_raise: [
    "Hang with shoulders packed (lats engaged) to stop body swing.",
    "Curl pelvis upward as you raise legs—don't just flex at the hips.",
    "Lower legs slowly back to vertical under full control.",
  ],
  cardio: [
    "Maintain tall posture with relaxed shoulders and steady breathing.",
    "Keep a consistent cadence you can sustain for your target zone.",
    "Land softly / drive smoothly through each stroke or stride.",
  ],
};

export function inferPattern(name: string, primaryMuscle: string): MovementPattern {
  const n = name.toLowerCase();
  if (n.includes("ab wheel") || n.includes("rollout")) return "ab_wheel";
  if (n.includes("plank")) return "plank";
  if (n.includes("leg raise") || n.includes("crunch")) return "leg_raise";
  if (n.includes("fly")) return "fly";
  if (n.includes("push-up") || n.includes("pushup")) return "pushup";
  if (n.includes("dip")) return "dip";
  if (n.includes("hip thrust") || n.includes("glute bridge")) return "hip_thrust";
  if (n.includes("leg extension")) return "leg_ext";
  if (n.includes("leg curl")) return "leg_curl";
  if (n.includes("bench") || n.includes("chest press")) return "bench";
  if (n.includes("lunge") || n.includes("split squat")) return "lunge";
  if (n.includes("squat") || n.includes("leg press")) return "squat";
  if (n.includes("deadlift") || n.includes("kickback")) return "deadlift";
  if (n.includes("overhead press") || n.includes("shoulder press")) return "ohp";
  if (n.includes("row") || n.includes("face pull") || n.includes("rear delt")) return "row";
  if (n.includes("pull-up") || n.includes("pulldown")) return "pulldown";
  if (n.includes("curl")) return "curl";
  if (n.includes("triceps") || n.includes("skull crusher")) return "triceps";
  if (n.includes("raise") && !n.includes("calf") && !n.includes("leg raise")) return "raise";
  if (n.includes("calf")) return "calf";
  if (primaryMuscle === "Abs") return "ab_wheel";
  if (primaryMuscle === "Cardio") return "cardio";
  if (primaryMuscle === "Chest") return "bench";
  if (primaryMuscle === "Back") return "row";
  if (primaryMuscle === "Shoulders") return "ohp";
  if (primaryMuscle === "Biceps") return "curl";
  if (primaryMuscle === "Triceps") return "triceps";
  if (primaryMuscle === "Quads") return "squat";
  if (primaryMuscle === "Hamstrings" || primaryMuscle === "Glutes") return "deadlift";
  if (primaryMuscle === "Calves") return "calf";
  return "squat";
}

export function getFormGuide(ex: { name: string; primaryMuscle: string; instructions: string | null }): FormGuide {
  const pattern = inferPattern(ex.name, ex.primaryMuscle);
  const cues = ex.instructions
    ? [ex.instructions, ...PATTERN_CUES[pattern].slice(0, 2)]
    : PATTERN_CUES[pattern];
  const youtubeId = VIDEO_BY_NAME[ex.name] ?? PATTERN_FALLBACK_VIDEO[pattern];
  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${ex.name} proper form tutorial`)}`;
  const videoUrl = FORM_VIDEO_BY_NAME[ex.name];
  return { pattern, cues, youtubeId, youtubeSearchUrl, videoUrl };
}
