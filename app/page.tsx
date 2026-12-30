"use client";
import { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  ArrowLeft,
  MailOpen,
  Heart,
  Feather,
  Check,
  LockKeyhole,
} from "lucide-react";
import {
  cv,
  stories,
  skills,
  qualifications,
  letter,
  portrait,
  partner,
  results,
  type Decision,
} from "./content";
import Review from "./review";
const tabs = ["Cover", "Résumé", "Cover Letter", "Decision"];
function Resume() {
  return (
    <article>
      <small>Curriculum vitae · 001</small>
      <h1>
        Shainesh <em>Nand</em>
      </h1>
      <div className="grid md:grid-cols-[1.5fr_1fr] gap-10">
        <section>
          {cv.map(([heading, text]) => (
            <div key={heading}>
              <h2>{heading}</h2>
              <p>{text}</p>
            </div>
          ))}
          {stories.map((s) => (
            <p key={s}>{s}</p>
          ))}
        </section>
        <aside>
          <h2>Relationship skills</h2>
          <div className="flex flex-wrap gap-2">
            {skills.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
          <h2>Qualifications</h2>
          {qualifications.map((q) => (
            <p className="flex items-center gap-2" key={q}>
              <Check size={16} />
              {q}
            </p>
          ))}
        </aside>
      </div>
    </article>
  );
}
function Letter() {
  return (
    <article className="letter">
      <Feather className="mx-auto" />
      <h1>
        Cover <em>Letter</em>
      </h1>
      <h2>{partner},</h2>
      {letter.map((p) => (
        <p key={p}>{p}</p>
      ))}
      <h2>
        With love,
        <br />
        <em>Shainesh</em>
      </h2>
    </article>
  );
}
export default function Home() {
  const [page, setPage] = useState(0),
    [decision, save] = useState<Decision | null>(null);
  const [token, setToken] = useState(""),
    [notice, setNotice] = useState("");
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    const key = new URLSearchParams(location.hash.slice(1)).get("invite");
    if (key) {
      sessionStorage.setItem("invite", key);
      history.replaceState(null, "", location.pathname);
    }
    const value = key || sessionStorage.getItem("invite") || "";
    setToken(value);
    if (value)
      fetch("/api/decision", { headers: { Authorization: "Bearer " + value } })
        .then((r) => r.json())
        .then((data) => {
          if (data.decision) save(data.decision);
          if (data.error) setNotice(data.error);
        })
        .catch(() => setNotice("Unable to check the saved decision."));
  }, []);
  function go(n: number) {
    setPage(n);
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }
  const next = (
    <button className="primary" onClick={() => go(page + 1)}>
      {["Review My Application", "Read Cover Letter", "Make a Decision"][page]}
      <ArrowRight size={19} />
    </button>
  );
  return (
    <div className="shell">
      <header>
        <button className="brand" onClick={() => go(0)}>
          <MailOpen size={31} strokeWidth={1.35} /> <i>S.N.</i>
        </button>
        <nav>
          {tabs.map((tab, i) => (
            <button
              key={tab}
              aria-current={page === i ? "step" : undefined}
              onClick={() => go(i)}
            >
              {tab}
            </button>
          ))}
        </nav>
        <small className="private">
          <LockKeyhole size={13} /> Confidential
        </small>
      </header>
      <main ref={main} tabIndex={-1}>
        <div key={page} className="enter">
          {page === 0 ? (
            <div className="cover">
              <div className="intro">
                <small className="ref">Application No. 001</small>
                <h1>
                  My Application
                  <br />
                  <em>to Your Heart</em>
                </h1>
                <div className="ornament">
                  <Heart size={14} fill="currentColor" />
                </div>
                <dl>
                  <div>
                    <dt>Applicant</dt>
                    <dd>Shainesh Nand</dd>
                  </div>
                  <div>
                    <dt>Position</dt>
                    <dd>Your Forever Person</dd>
                  </div>
                </dl>
                <div className="status">
                  <b />
                  {decision
                    ? results[decision][0]
                    : "Awaiting Recruiter Review"}
                </div>
                {next}
              </div>
              <figure>
                <img src={portrait} alt="Applicant portrait" />
                <div className="seal" aria-hidden="true">
                  <Heart size={40} strokeWidth={1.2} />
                </div>
              </figure>
            </div>
          ) : page === 1 ? (
            <Resume />
          ) : page === 2 ? (
            <Letter />
          ) : (
            <Review {...{ token, decision, save, notice, setNotice }} />
          )}
          {page > 0 && (
            <div className="actions">
              <button
                className="flex items-center gap-2"
                onClick={() => go(page - 1)}
              >
                <ArrowLeft size={17} /> Back
              </button>
              {page < 3 && next}
            </div>
          )}
        </div>
      </main>
      <footer>
        <small>Shainesh Nand</small>
        <div className="flex gap-3 items-center">
          {tabs.map((t, i) => (
            <button
              key={t}
              aria-label={"Open " + t}
              onClick={() => go(i)}
              className={page === i ? "active" : ""}
            />
          ))}
        </div>
        <small>0{page + 1} &nbsp; / &nbsp; 04</small>
      </footer>
    </div>
  );
}
