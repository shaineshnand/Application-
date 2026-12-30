import { useRef, useState } from "react";
import { MailOpen, Heart } from "lucide-react";
import { choices, results, partner, type Decision } from "./content";
type Props = {
  token: string;
  decision: Decision | null;
  save: (v: Decision) => void;
  notice: string;
  setNotice: (s: string) => void;
};
function Celebration() {
  return (
    <div aria-hidden className="rain">
      {Array.from({ length: 65 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37) % 100) + "%",
            animationDelay: ((i * 19) % 40) / 10 + "s",
            color: ["#8d2843", "#c09659", "#db9192"][i % 3],
          }}
        >
          {i % 4 ? "▪" : "♥"}
        </i>
      ))}
    </div>
  );
}
export default function Review({
  token,
  decision,
  save,
  notice,
  setNotice,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [choice, select] = useState<Decision>("approved"),
    [busy, lock] = useState(false);
  async function submit() {
    if (busy) return;
    lock(true);
    try {
      const response = await fetch("/api/decision", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ decision: choice }),
      });
      const data = await response.json();
      if (data.decision) {
        save(data.decision);
        setNotice(
          data.existing
            ? "A decision was already recorded. It hasn’t been changed."
            : data.accepted
              ? ""
              : "Your decision is saved. Email notification couldn’t be confirmed.",
        );
      } else setNotice(data.error);
    } catch {
      setNotice("Connection interrupted. Reload to check your decision.");
    } finally {
      lock(false);
      dialog.current?.close();
    }
  }
  return (
    <article className="review" aria-live="polite">
      {decision === "approved" ? (
        <>
          <Celebration />
          <Heart className="mx-auto" fill="currentColor" />
        </>
      ) : (
        <MailOpen className="mx-auto" size={36} />
      )}
      {decision ? (
        <>
          <h1>{results[decision][0]}</h1>
          <p>{results[decision][1]}</p>
        </>
      ) : (
        <>
          <h1>
            Recruitment <em>Decision</em>
          </h1>
          <p>{partner}, the decision is yours.</p>
          {(Object.keys(choices) as Decision[]).map((k) => (
            <button
              className="option"
              key={k}
              disabled={!token || busy}
              onClick={() => {
                select(k);
                dialog.current?.showModal();
              }}
            >
              {choices[k]}
            </button>
          ))}
          {!token && <p>Open the private recruiter link to respond.</p>}
          <dialog
            ref={dialog}
            onCancel={(e) => {
              if (busy) e.preventDefault();
            }}
          >
            <h2>Confirm your decision?</h2>
            <strong>{choices[choice]}</strong>
            <p>
              This will be the final response for application 001, including a
              request for more time. Shainesh will be notified by email if
              delivery succeeds.
            </p>
            <button className="primary" disabled={busy} onClick={submit}>
              {busy ? "Saving…" : "Confirm decision"}
            </button>
            <button disabled={busy} onClick={() => dialog.current?.close()}>
              Cancel
            </button>
          </dialog>
        </>
      )}
      {notice && <p role="status">{notice}</p>}
    </article>
  );
}
