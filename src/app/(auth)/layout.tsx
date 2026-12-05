import Link from "next/link";
import { Dumbbell } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
      <Link href="/" className="mb-6 flex items-center gap-2 text-lg font-bold"><Dumbbell className="h-6 w-6 text-brass-400" aria-hidden /> Ironlog</Link>
      <div className="card">{children}</div>
    </main>
  );
}
