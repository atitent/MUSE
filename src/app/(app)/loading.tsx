import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 p-4 md:p-8">
      <div className="space-y-3">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[16/10] rounded-2xl" />
        ))}
      </div>
      <div className="columns-2 gap-4 lg:columns-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton
            key={i}
            className={`mb-4 rounded-xl ${i % 3 === 0 ? "aspect-square" : "aspect-[4/3]"}`}
          />
        ))}
      </div>
    </div>
  );
}
