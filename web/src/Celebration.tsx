import { pieces } from "../../shared/celebration";
import type { CSSProperties } from "react";

export function Celebration({ message }: { message: string }) {
  return (
    <div className="celebration" role="status">
      {pieces.map((p, i) => (
        <span
          key={i}
          aria-hidden
          style={
            {
              left: p.x + "%",
              animationDelay: p.delay + "ms",
              background: p.color,
              width: p.size,
              height: p.size * 1.6,
              borderRadius: i % 3 ? 2 : 10,
              "--drift": p.drift + "px",
              "--turn": p.turn + "deg",
            } as CSSProperties
          }
        />
      ))}
      <strong>🏆 {message}</strong>
    </div>
  );
}
