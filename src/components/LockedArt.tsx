import { cn } from "@/lib/cn";
import { facultyHue } from "@/lib/faculties";

/** Small stable number from an id, so each person's placeholder looks a little different. */
const seedOf = (id: string) => [...id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 997, 7);

type LockedArtProps = {
  person: { person_id: string; faculty_code: string };
  className?: string;
};

/**
 * Stand-in for private media, drawn from public fields only. The real file and its URL
 * never reach the browser, so there is nothing to recover by removing the blur.
 */
export function LockedArt({ person, className }: LockedArtProps) {
  const seed = seedOf(person.person_id);
  const shapes = [
    { left: seed % 45, top: (seed * 3) % 40, size: 55, turn: 0, chroma: 0.15, light: 0.72 },
    { left: 45 + (seed % 25), top: 25 + (seed % 30), size: 60, turn: 70, chroma: 0.13, light: 0.8 },
    { left: (seed * 7) % 60, top: 60, size: 40, turn: 200, chroma: 0.12, light: 0.55 },
  ];

  return (
    <div
      aria-hidden
      style={facultyHue(person.faculty_code)}
      className={cn("relative overflow-hidden bg-faculty", className)}
    >
      <div className="absolute inset-0 scale-110 blur-lg">
        {shapes.map(({ left, top, size, turn, chroma, light }) => (
          <span
            key={turn}
            className="absolute aspect-[4/3] rounded-lg"
            style={{
              left: `${left}%`,
              top: `${top}%`,
              width: `${size}%`,
              rotate: `${(seed % 30) - 15}deg`,
              backgroundColor: `oklch(${light} ${chroma} calc(var(--hue) + ${turn}))`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
