import Landscape from "./Landscape";
import { Fragment, useReducer, useEffect, useRef } from "react";
import { CheckCheck, MessageCircle } from "lucide-react";
import { useThemeStore } from "../store/useThemeStore";
function CompactArt() {
  const root = useRef(null),
    frame = useRef(0),
    point = useRef(null),
    reduced = useThemeStore((s) => s.reduceMotion);
  const reset = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    root.current?.style.removeProperty("--art-x");
    root.current?.style.removeProperty("--art-y");
    root.current?.style.removeProperty("--art-lit");
  };
  useEffect(() => {
    reset();
    return reset;
  }, [reduced]);
  const move = (e) => {
    if (
      reduced ||
      e.pointerType !== "mouse" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    point.current = { x: e.clientX, y: e.clientY };
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const el = root.current;
      if (!el) return;
      const r = el.getBoundingClientRect(),
        x = Math.max(-1, Math.min(1, ((point.current.x - r.left) / r.width) * 2 - 1)),
        y = Math.max(-1, Math.min(1, ((point.current.y - r.top) / r.height) * 2 - 1));
      el.style.setProperty("--art-x", String(x));
      el.style.setProperty("--art-y", String(y));
      el.style.setProperty("--art-lit", "1");
    });
  };
  return (
    <div
      ref={root}
      onPointerMove={move}
      onPointerLeave={reset}
      className="talkly-conversation-art is-compact"
      aria-hidden="true"
    >
      <div className="talkly-art-spot" />
      <div className="talkly-art-orbit" />
      <div className="talkly-art-orb" />
      <div className="talkly-art-layer art-layer-one">
        <div className="talkly-art-bubble art-incoming">
          <MessageCircle size={23} />
          <span className="art-dots">
            <i />
            <i />
            <i />
          </span>
        </div>
      </div>
      <div className="talkly-art-layer art-layer-two">
        <div className="talkly-art-bubble art-outgoing">
          <span className="art-lines">
            <i />
            <i />
          </span>
          <CheckCheck size={19} />
        </div>
      </div>
      <div className="talkly-art-layer art-layer-three">
        <div className="talkly-art-typing">
          <i />
          <i />
          <i />
        </div>
      </div>
    </div>
  );
}

const headline = "Every connection starts with a hello.".split(" ");

export default function ConversationArt({ compact = false }) {
  const [play, replay] = useReducer((n) => n + 1, 0);
  const frame = useRef(0);
  const reduced = useThemeStore((s) => s.reduceMotion);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  if (compact) return <CompactArt />;

  function move(event) {
    if (
      reduced ||
      event.pointerType !== "mouse" ||
      !matchMedia("(min-width: 901px) and (prefers-reduced-motion: no-preference)").matches
    )
      return;
    const { currentTarget: node, clientX, clientY } = event;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const rect = node.getBoundingClientRect();
      node.style.setProperty("--dx", ((clientX - rect.left) / rect.width - 0.5) * 20 + "px");
      node.style.setProperty("--dy", ((clientY - rect.top) / rect.height - 0.5) * 16 + "px");
    });
  }
  return (
    <div
      className="scene"
      onPointerMove={move}
      onPointerLeave={(event) => {
        cancelAnimationFrame(frame.current);
        event.currentTarget.style.removeProperty("--dx");
        event.currentTarget.style.removeProperty("--dy");
      }}
    >
      <Landscape />
      <h2>
        {headline.map((word, i) => (
          <Fragment key={word}>
            {i === 2 && <br />}
            <span style={{ "--i": i }}>
              {i === 5 ? (
                <em>
                  {word}
                  <svg viewBox="0 0 130 18" aria-hidden="true">
                    <path d="M2 15Q52 -6 128 7Q69 4 2 18Z" fill="currentColor" />
                  </svg>
                </em>
              ) : (
                word
              )}
            </span>{" "}
          </Fragment>
        ))}
      </h2>
      <button
        type="button"
        className="sample"
        aria-label="Replay sample conversation"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") replay();
        }}
        onClick={replay}
      >
        <span key={play} className="exchange">
          <span className="hello bubble">
            <Portrait />
            Hey! How’s your day? 👋
          </span>
          <span className="dots">
            <i />
            <i />
            <i />
          </span>
          <span className="reply bubble">
            Better now! 😊 <CheckCheck size={18} />
            <Portrait second />
          </span>
          <span className="reaction">❤️</span>
        </span>
      </button>
    </div>
  );
}

function Portrait({ second }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="portrait">
      <circle cx="24" cy="24" r="24" fill={second ? "oklch(var(--in))" : "oklch(var(--wa))"} />
      {!second && <path d="M8 40Q4 6 24 6T40 40" />}
      <path fill="var(--skin)" d="M19 31h10v12H19z" />
      <ellipse cx="24" cy="23" rx="12" ry="14" fill="var(--skin)" />
      <path
        d={
          second
            ? "M12 25Q5 15 13 12Q15 4 23 7Q30 3 34 10Q43 12 36 25L32 16Q22 21 15 17Z"
            : "M11 24Q10 6 24 7T37 24Q31 21 25 14Q21 20 11 24"
        }
      />
      <circle cx="19" cy="24" r="1.3" />
      <circle cx="29" cy="24" r="1.3" />
      <path
        d="M21 29q3 3 6 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M6 48Q8 39 18 37Q24 43 30 37Q40 39 42 48"
        fill={second ? "oklch(var(--n))" : "oklch(var(--s))"}
      />
    </svg>
  );
}
