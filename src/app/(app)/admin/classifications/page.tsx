import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import ClassificationsContent from "./classifications-content";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl space-y-4 p-6">
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <ClassificationsContent />
    </Suspense>
  );
}
