import type { LucideIcon } from "lucide-react";
import { Pet } from "./art";
import { pairs } from "@/features/home/data";
export function StatisticCard({
  name,
  total,
  icon: Icon,
  tone,
}: {
  name: string;
  total: number;
  icon: LucideIcon;
  tone: number;
}) {
  return (
    <div className="panel stat">
      <span className={"badge tone" + tone}>
        <Icon />
      </span>
      <div>
        <p>{name}</p>
        <strong>{total}</strong>
      </div>
    </div>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="blank">
      <Pet />
      {children}
    </div>
  );
}
const interests = [
  "Poetry and baking",
  "Cycling and jazz",
  "Birdwatching",
  "Street photography",
  "Pottery",
  "Chess",
  "Hiking",
  "Wildflowers",
  "Watercolours",
  "Art history",
];
export function Profiles({ index }: { index?: number }) {
  return (
    <div className="profiles">
      {pairs.flatMap(({ names }, i) =>
        index === undefined
          ? i < 2
            ? cards(names, i)
            : []
          : i === index
            ? cards(names, i)
            : [],
      )}
    </div>
  );
}
function cards(names: string, i: number) {
  return names.split(" & ").map((name, j) => (
    <article className="profile" key={name}>
      <Pet kind={(2 * i + j) % 6} />
      <b>{name}</b>
      <div>{interests[2 * i + j]}</div>
    </article>
  ));
}
export function LetterCards() {
  return (
    <>
      {["Mia", "Oliver"].map((name) => (
        <article className="note" key={name}>
          <b>To {name} ♡</b>
          <p>
            Hi {name}! We found someone who also loves quiet cafés and
            bookshops. Would you like an introduction? It’s completely fine to
            pass.
          </p>
          <strong>Consent request · Sample draft</strong>
        </article>
      ))}
    </>
  );
}
