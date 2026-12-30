import { useRef, useState } from "react";
import { MailOpen, Heart } from "lucide-react";
import { choices, results, partner, type Decision } from "./content";
type Props = {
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
          {i % 4 ? "\u25aa" : "\u2665"}
        </i>
      ))}
    </div>
  );
}
export default function Review({ decision, save, notice, setNotice }: Props) {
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
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ decision: choice }),
      });
      const data = await response.json();
      if (response.ok && data.accepted && data.decision === choice) {
        save(choice);
        setNotice("");
        try {
          localStorage.setItem("application-001", choice);
        } catch {
          /* Mail was accepted even if browser storage is unavailable. */
        }
      } else
        setNotice(
          data.error || "Email could not be confirmed. Please try again.",
        );
    } catch {
      setNotice(
        "Connection interrupted. Please check with Shainesh before retrying.",
      );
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
              disabled={busy}
              onClick={() => {
                select(k);
                dialog.current?.showModal();
              }}
            >
              {choices[k]}
            </button>
          ))}
          <dialog
            ref={dialog}
            onCancel={(e) => {
              if (busy) e.preventDefault();
            }}
          >
            <h2>Confirm your decision?</h2>
            <strong>{choices[choice]}</strong>
            <p>
              This will email your response for application 001 to Shainesh. You
              cannot edit the email after sending.
            </p>
            <button className="primary" disabled={busy} onClick={submit}>
              {busy ? "Sending..." : "Confirm decision"}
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
