import { requireUser } from "@/lib/auth/session";
import {
  FEATURED_FORM_EXERCISE_NAMES,
  VERIFIED_YOUTUBE_IDS,
  isValidYoutubeId,
  type FormExerciseItem,
} from "@/lib/data/correct-form-videos";
import { exercises } from "@/server/container";
import { CorrectFormClient } from "@/components/correct-form/CorrectFormClient";

export const metadata = { title: "Correct Form" };

export default async function CorrectFormPage() {
  const user = await requireUser();
  const list = await exercises.list(user.id);

  const items: FormExerciseItem[] = list.map((e) => {
    const rawId = VERIFIED_YOUTUBE_IDS[e.name];
    return {
      id: e.id,
      name: e.name,
      primaryMuscle: e.primaryMuscle,
      equipment: e.equipment,
      youtubeId: isValidYoutubeId(rawId) ? rawId : null,
    };
  });

  const featuredIds = FEATURED_FORM_EXERCISE_NAMES
    .map((name) => items.find((item) => item.name === name)?.id)
    .filter((id): id is string => Boolean(id));

  return <CorrectFormClient exercises={items} featuredIds={featuredIds} />;
}
