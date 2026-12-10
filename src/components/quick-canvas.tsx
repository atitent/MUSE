"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PenLine } from "lucide-react";
import { getOrCreateSketchboard } from "@/app/actions/boards";
import { Button } from "@/components/ui/button";
import { AddInspirationDialog } from "@/components/dialogs/add-inspiration-dialog";

export function QuickCanvas({ userId }: { userId: string }) {
  const router = useRouter();
  const [board, setBoard] = useState<{ id: string; slug: string } | null>(null);
  const [open, setOpen] = useState(false);
  const starting = useRef(false);

  async function start() {
    if (starting.current) return;
    starting.current = true;
    try {
      const res = await getOrCreateSketchboard();
      if ("error" in res) {
        toast.error(res.error);
        return;
      }
      setBoard((prev) => (prev?.id === res.id ? prev : res));
      setOpen(true);
      router.refresh();
    } finally {
      starting.current = false;
    }
  }

  return (
    <>
      <Button variant="outline" className="shrink-0" onClick={start}>
        <PenLine />
        Sketch
      </Button>
      {board && (
        <AddInspirationDialog
          boardId={board.id}
          userId={userId}
          defaultType="canvas"
          open={open}
          onOpenChange={setOpen}
        />
      )}
    </>
  );
}
