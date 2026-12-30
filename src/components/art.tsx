export function Letter() {
  return (
    <svg
      aria-hidden="true"
      className="letter"
      viewBox="0 0 340 210"
      fill="none"
      stroke="#9b506c"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <g id="daisy">
          <path
            fill="#fffaf0"
            d="M0-6C-14-29-27-5-10 0C-30 10-9 23-4 9C1 31 21 15 9 5C31 6 23-17 8-8C15-27-9-28 0-6Z"
          />
          <circle r="5" fill="#ffda79" />
        </g>
        <path
          id="love"
          fill="#ff95b8"
          d="M0 12Q-25-4-13-12Q-6-16 0-7Q8-19 15-10Q22-2 0 12Z"
        />
        <path
          id="glint"
          fill="#ffe18b"
          d="M0-12Q1 0 9 0Q1 1 0 12Q-1 1-9 0Q-1-1 0-12Z"
        />
      </defs>
      <ellipse
        cx="177"
        cy="190"
        rx="108"
        ry="7"
        fill="#ed9cbc"
        opacity=".32"
        stroke="none"
      />
      <path
        d="M83 160Q48 140 66 107M254 126Q296 99 284 63"
        stroke="#79966e"
        strokeWidth="4"
      />
      <path
        fill="#bddaa9"
        stroke="#79966e"
        d="M64 138Q40 136 35 114Q56 115 64 138M65 130Q60 105 83 101Q85 124 65 130M282 96Q283 66 310 69Q302 93 282 96M280 99Q255 92 263 71Q282 79 280 99"
      />
      <use href="#daisy" transform="translate(61 94) rotate(-14)" />
      <use href="#daisy" transform="translate(280 52) scale(1.1)" />
      <g transform="rotate(-7 170 120)">
        <path fill="#ff94ba" d="M79 89L160 24Q170 16 180 24L261 89V181H79Z" />
        <g transform="rotate(14 170 100)">
          <rect x="101" y="40" width="148" height="112" rx="7" fill="#fffdf5" />
          <rect
            x="108"
            y="47"
            width="134"
            height="96"
            rx="4"
            strokeDasharray="3 5"
            stroke="#f3afbf"
          />
          <use href="#love" transform="translate(175 71) scale(.8)" />
          <path d="M129 93H220M140 105H209" stroke="#ecb7bd" strokeWidth="3" />
        </g>
        <path
          fill="#ffbdd4"
          d="M79 89L170 145L261 89V179Q261 186 254 186H86Q79 186 79 179Z"
        />
        <path
          fill="#ffd3e3"
          d="M80 182L162 126Q170 121 178 126L260 182Q258 186 253 186H87Q82 186 80 182Z"
        />
        <path
          d="M90 178L161 131M183 133L250 178"
          stroke="#dc89a6"
          strokeDasharray="4 5"
        />
        <circle cx="170" cy="132" r="21" fill="#f27c9f" />
        <circle cx="170" cy="132" r="16" fill="#ff94b4" />
        <use
          href="#love"
          transform="translate(170 133) scale(.62)"
          style={{ fill: "#fff2e1", stroke: "none" }}
        />
      </g>
      <use href="#glint" x="88" y="42" />
      <use href="#glint" x="306" y="140" />
      <use href="#glint" x="45" y="166" />
      <use href="#love" transform="translate(32 62) rotate(-19) scale(.65)" />
      <use href="#love" transform="translate(233 22) rotate(20) scale(.55)" />
      <use href="#daisy" transform="translate(259 165) scale(.82)" />
    </svg>
  );
}
export function Pet({ kind = 0 }: { kind?: number }) {
  const color = [
    "#fffaf3",
    "#ffd2a2",
    "#d6b1ed",
    "#f9f1df",
    "#edb899",
    "#fffcfa",
  ][kind];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 60 60"
      stroke="#724752"
      strokeWidth="1.8"
      strokeLinejoin="round"
      fill={color}
    >
      {kind % 3 === 0 ? (
        <>
          <ellipse
            cx="20"
            cy="21"
            rx="6"
            ry="16"
            transform="rotate(-12 20 21)"
          />
          <ellipse
            cx="40"
            cy="21"
            rx="6"
            ry="16"
            transform="rotate(12 40 21)"
          />
        </>
      ) : kind % 3 === 1 ? (
        <>
          <circle cx="15" cy="23" r="8" />
          <circle cx="45" cy="23" r="8" />
        </>
      ) : (
        <path d="M10 34L12 12L28 23H32L48 12L50 34" />
      )}
      <path d="M9 38C9 14 51 14 51 38C51 57 9 57 9 38Z" />
      <path d="M21 34v2m18-2v2" strokeWidth="3" strokeLinecap="round" />
      <path fill="none" d="M26 39q2 4 4 0q2 4 4 0" />
      <path
        d="M15 40h4m22 0h4"
        stroke="#ff9aaf"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}
