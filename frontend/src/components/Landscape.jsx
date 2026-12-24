// Reuse a single pine silhouette across the ridgeline.
function Pines({ right = false }) {
  return (
    <g transform={right ? "translate(720 0) scale(-1 1)" : undefined}>
      {Array.from({ length: 32 }, (_, i) => {
        const x = i * 10;
        const scale = (1 - i / 34) * (0.32 + ((i * 17) % 11) / 14);
        return (
          <use key={x} href="#pine" transform={`translate(${x} ${335 + x * 0.53}) scale(${scale})`} />
        );
      })}
    </g>
  );
}

export default function Landscape() {
  return (
    <>
      <svg className="flight" viewBox="0 0 280 150" aria-hidden="true">
        <path
          d="M2 143C90 156 181 68 111 64C41 60 141 182 223 50"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray="5 7"
          strokeLinecap="round"
        />
        <g transform="rotate(10 232 45)">
          <path d="M181 47L270 4L244 83L220 62L208 74L206 54Z" fill="currentColor" />
          <path d="M206 54L270 4L216 58L208 74Z" fill="var(--talkly-surface)" opacity=".75" />
          <path d="M216 58L270 4L244 83Z" fill="var(--talkly-surface)" opacity=".3" />
        </g>
      </svg>
      <svg className="hills" viewBox="0 0 720 510" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <path
            id="pine"
            d="M0 -148L-10 -108L-5 -111L-18 -80L-9 -83L-23 -55L-13 -58L-30 -24L-16 -28L-32 0H32L16 -28L30 -24L13 -58L23 -55L9 -83L18 -80L5 -111L10 -108Z"
          />
          <linearGradient id="mist" x2="0" y2="1">
            <stop stopColor="currentColor" />
            <stop offset="1" stopColor="var(--talkly-surface)" />
          </linearGradient>
        </defs>
        <g fill="url(#mist)">
          <path
            opacity=".28"
            d="M0 140L76 178L128 161L226 214L370 274L520 201L548 202L616 146L666 131L720 98V510H0Z"
          />
          <path opacity=".44" d="M0 189L114 236L183 241L356 304L506 276L640 201L720 176V510H0Z" />
          <path opacity=".75" d="M0 249Q110 262 264 334T720 239V510H0Z" />
        </g>
        <path fill="currentColor" opacity=".55" d="M0 301Q226 402 354 404T720 269V510H0Z" />
        <g fill="var(--ridge)">
          <Pines />
          <Pines right />
          <path d="M0 314Q244 457 398 454Q520 445 720 312V510H0Z" />
        </g>
      </svg>
    </>
  );
}
