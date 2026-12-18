const icons = {
  inicio: "M3 11 12 3l9 8v10h-6v-7H9v7H3Z",
  tarefas: "M20 12v8H4V4h11 M8 11l4 4 9-10",
  habitos: "M12 21V11 M12 16Q2 16 3 6q9 0 9 10 M12 12Q12 3 21 3q0 9-9 9",
  notas: "M5 3h14v13l-5 5H5Z M14 21v-5h5 M9 8h6 M9 12h4",
  sair: "M10 3H4v18h6 M10 12h11l-5-5m5 5-5 5",
  plus: "M12 4v16M4 12h16",
  back: "M20 12H4l7-7m-7 7 7 7",
  next: "m9 6 6 6-6 6",
  prev: "m15 6-6 6 6 6",
  check: "m4 12 5 5L20 6",
  refresh: "M20 10a8 8 0 1 0-2 8 M20 4v6h-6",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
  conta: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 7 0 0 1 16 0",
};
export function Icon({ name }: { name: string }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name as keyof typeof icons]} />
    </svg>
  );
}
export function Brand() {
  return (
    <div className="brand">
      <svg width="35" height="35" viewBox="0 0 40 40" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse
            key={i}
            cx="20"
            cy="10"
            rx="4.1"
            ry="9"
            transform={"rotate(" + i * 45 + " 20 20)"}
            fill="#ca5736"
          />
        ))}
      </svg>
      Notas &amp; Journal
    </div>
  );
}
export function Landscape() {
  return (
    <svg
      className="land"
      viewBox="0 0 580 225"
      preserveAspectRatio="xMaxYMax meet"
      aria-hidden="true"
    >
      <circle cx="374" cy="105" r="72" fill="#ef985f" />
      <path d="M0 225Q100 190 185 125T370 112T580 76V225" fill="#e6ba89" />
      <path d="M60 225Q228 85 361 154Q482 117 580 83V225" fill="#c87450" />
      <path d="M130 225Q231 164 342 181Q488 105 580 125V225" fill="#87977c" />
      <path d="M234 225Q330 180 422 181T580 145V225" fill="#345951" />
      <path
        d="M420 225Q303 200 403 188T418 164Q442 172 411 180T450 190Q356 199 489 225"
        fill="#f5dab6"
      />
      {[490, 516, 548, 247, 265].map((x, i) => (
        <g
          key={x}
          transform={
            "translate(" +
            x +
            " " +
            (i < 3 ? 158 : 206) +
            ") scale(" +
            [0.8, 1, 0.68, 0.61, 0.42][i] +
            ")"
          }
          fill="#254840"
        >
          <path d="M-2 8V-22H2V8M0-108C-18-64-20-8 0-8S16-76 0-108" />
        </g>
      ))}
      <path
        d="M182 44q8-2 13 6 1-8 12-10 M240 64q6 0 9 5 2-7 9-7 M213 25q5 0 9 4 2-6 8-7"
        fill="none"
        stroke="#534939"
        strokeWidth="2.2"
      />
    </svg>
  );
}
