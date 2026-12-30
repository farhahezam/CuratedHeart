"use client";
import { useActionState } from "react";
import { saveRound } from "@/app/actions";
export type Round = {
  name: string;
  id: string;
  counts?: {
    total: number;
    eligible: number;
    suggested: number;
    approved: number;
    paired: number;
  };
  status: string;
};
export function RoundForm({ round }: { round?: Round }) {
  const [message, action, pending] = useActionState(saveRound, "");
  return (
    <form
      className="round"
      action={action}
      onSubmit={(event) => {
        if (
          round &&
          round.status !== "archived" &&
          new FormData(event.currentTarget).has("archive") &&
          !window.confirm(
            "Archive this round for everyone? You can restore it in Love Rounds.",
          )
        )
          event.preventDefault();
      }}
    >
      <label>
        {round ? "Round name" : "Create a shared round"}
        <input name="name" required maxLength={80} defaultValue={round?.name} />
      </label>
      {round && (
        <>
          <input name="round" type="hidden" value={round.id} />
          <label>
            <input
              name="archive"
              type="checkbox"
              value="yes"
              defaultChecked={round.status === "archived"}
            />{" "}
            Archived
          </label>
        </>
      )}
      <button disabled={pending} className="btn pink">
        {pending ? "Saving…" : round ? "Save changes" : "Create round"}
      </button>
      <span role="status">{message}</span>
    </form>
  );
}
