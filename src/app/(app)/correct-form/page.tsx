import { requireUser } from "@/lib/auth/session";
import { exercises } from "@/server/container";
import { PageHeader } from "@/components/ui/primitives";
import { CorrectFormGuide } from "@/components/form-guide/CorrectFormGuide";

export const metadata = { title: "Correct Form" };

export default async function CorrectFormPage() {
  const user = await requireUser();
  const list = await exercises.list(user.id);

  return (
    <>
      <PageHeader
        title="Correct Form"
        subtitle="Inspect 3D posture animations and watch form tutorials for every exercise."
      />
      <CorrectFormGuide exercises={list} />
    </>
  );
}
