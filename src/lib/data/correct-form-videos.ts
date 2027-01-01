const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;

export type FormExerciseItem = {
  id: string;
  name: string;
  primaryMuscle: string;
  equipment: string;
  youtubeId: string | null;
};

export const FEATURED_FORM_EXERCISE_NAMES: readonly string[] = [
  "Barbell Bench Press",
  "Back Squat",
  "Deadlift",
  "Overhead Press",
  "Pull-Up",
  "Barbell Row",
];

// oEmbed-verified, publicly embeddable YouTube reference tutorials
export const VERIFIED_YOUTUBE_IDS: Readonly<Record<string, string>> = {
  "Barbell Bench Press": "vcBig73ojpE",
  "Back Squat": "bEv6CCg2BC8",
  Deadlift: "wYREQkVtvEc",
  "Overhead Press": "zoN5EH50Dro",
  "Pull-Up": "eGo4IYlbE5g",
  "Barbell Row": "FWJR5Ve8bnQ",
  "Incline Dumbbell Press": "8fXfwG4ftaQ",
  "Lat Pulldown": "bNmvKpJSWKM",
  "Romanian Deadlift": "5rIqP63yWFg",
  "Leg Press": "EotSw18oR9w",
};

export function isValidYoutubeId(id: string | null | undefined): id is string {
  return typeof id === "string" && YOUTUBE_ID_RE.test(id);
}

export function getYoutubeEmbedUrl(youtubeId: string): string | null {
  if (!isValidYoutubeId(youtubeId)) return null;
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?rel=0&modestbranding=1&autoplay=1`;
}

export function getYoutubeThumbnailUrl(youtubeId: string): string | null {
  if (!isValidYoutubeId(youtubeId)) return null;
  return `https://i.ytimg.com/vi/${encodeURIComponent(youtubeId)}/hqdefault.jpg`;
}

export function getYoutubeWatchUrl(youtubeId: string): string | null {
  if (!isValidYoutubeId(youtubeId)) return null;
  return `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}`;
}

export function getYoutubeSearchUrl(exerciseName: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${exerciseName} proper form tutorial`)}`;
}
