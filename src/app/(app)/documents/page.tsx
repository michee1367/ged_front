import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import DocumentsContent from "./documents-content";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl space-y-4 p-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-10 w-full max-w-sm" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <DocumentsContent />
    </Suspense>
  );
}
