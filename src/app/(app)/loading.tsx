import { Loader2 } from "lucide-react";
export default function Loading() {
  return <div role="status" aria-label="Loading" className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-brass-400" /></div>;
}
