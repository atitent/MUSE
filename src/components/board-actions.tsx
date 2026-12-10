"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Copy, Eye, Globe, MoreHorizontal, Pencil, Share2, Trash2 } from "lucide-react";
import { deleteBoard, updateBoard } from "@/app/actions/boards";
import type { Board } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CreateBoardDialog } from "@/components/dialogs/create-board-dialog";

export function ShareButton() {
  return (
    <Button
      variant="outline"
      onClick={async () => {
        await navigator.clipboard.writeText(location.href);
        toast.success("Link copied — share it anywhere.");
      }}
    >
      <Share2 />
      Share
    </Button>
  );
}

export function CopyAllPalette({ colors }: { colors: string[] }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={async () => {
        await navigator.clipboard.writeText(colors.join(", "));
        toast.success("Palette copied.");
      }}
    >
      <Copy />
      Copy all
    </Button>
  );
}

export function BoardMenu({ board, userId }: { board: Board; userId: string }) {
  const router = useRouter();
  const [edit, setEdit] = useState(false);
  const [confirm, setConfirm] = useState(false);

  async function toggleVisibility() {
    const res = await updateBoard(board.id, {
      title: board.title,
      description: board.description ?? undefined,
      category: board.category,
      is_public: !board.is_public,
      cover_url: board.cover_url,
    });
    if (res && "error" in res && res.error) toast.error(res.error);
    else {
      toast.success(board.is_public ? "Board is now private." : "Board is now public.");
      router.refresh();
    }
  }

  async function remove() {
    const res = await deleteBoard(board.id, board.slug);
    if (res.error) return toast.error(res.error);
    toast.success("Board deleted.");
    router.push("/dashboard");
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label="Board settings">
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem onClick={() => setEdit(true)}>
            <Pencil />
            Edit board
          </DropdownMenuItem>
          <DropdownMenuItem onClick={toggleVisibility}>
            {board.is_public ? <Eye /> : <Globe />}
            {board.is_public ? "Make private" : "Make public"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => setConfirm(true)}
          >
            <Trash2 />
            Delete board
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* controlled edit dialog */}
      <CreateBoardDialog
        board={board}
        userId={userId}
        open={edit}
        onOpenChange={setEdit}
      />

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete “{board.title}”?</DialogTitle>
            <DialogDescription>
              The board and all of its items will be permanently deleted. This
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={remove}>
              <Trash2 />
              Delete board
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
