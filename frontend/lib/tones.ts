// One colour for each area of the site, so that an icon already says what a thing is about:
// teal for courses, blue for people, orange for assignments, violet for results,
// rose for announcements, slate for the structure of the institute.
// Gold is not an area: it marks the one thing that should stand out.
export type AreaTone = "teal" | "blue" | "violet" | "orange" | "rose" | "slate" | "gold";

// The dark theme is calm: there the areas are grey, and only the open page has the accent.
function inDark(classes: Record<AreaTone, string>, dark: string) {
  return Object.fromEntries(Object.entries(classes).map(([tone, light]) => [tone, `${light} ${dark}`])) as Record<
    AreaTone,
    string
  >;
}

const quiet: Record<AreaTone, string> = {
  teal: "bg-accent-soft text-accent",
  blue: "bg-blue-soft text-blue",
  violet: "bg-violet-soft text-violet",
  orange: "bg-orange-soft text-orange",
  rose: "bg-rose-soft text-rose",
  slate: "bg-slate-soft text-slate",
  gold: "bg-gold-soft text-gold-strong",
};

// A small tile behind an icon
export const tile = inDark(quiet, "dark:bg-wash dark:text-muted");
// In the menu
export const menuTile = inDark(quiet, "dark:bg-transparent dark:text-muted");
// The open page in the bar at the bottom of a phone
export const tabTile = inDark(quiet, "dark:bg-accent-soft dark:text-accent");

// The same background without the text colour, for a band behind normal text
export const soft = inDark(
  {
    teal: "bg-accent-soft",
    blue: "bg-blue-soft",
    violet: "bg-violet-soft",
    orange: "bg-orange-soft",
    rose: "bg-rose-soft",
    slate: "bg-slate-soft",
    gold: "bg-gold-soft",
  },
  "dark:bg-transparent"
);

// Dots, and the legend of a chart: the same colours as "text"
export const dot: Record<AreaTone, string> = {
  teal: "bg-accent text-on-accent",
  blue: "bg-blue text-on-accent",
  violet: "bg-violet text-on-accent",
  orange: "bg-orange text-on-accent",
  rose: "bg-rose text-on-accent",
  slate: "bg-slate text-on-accent",
  gold: "bg-gold text-on-gold",
};

// A strong tile
export const solid = inDark(dot, "dark:bg-wash dark:text-ink");
// The open page in the menu, and bars
export const active = inDark(dot, "dark:bg-accent dark:text-on-accent");

// A large area behind white text
export const cover: Record<AreaTone, string> = {
  teal: "bg-cover-teal",
  blue: "bg-cover-blue",
  violet: "bg-cover-violet",
  orange: "bg-cover-orange",
  rose: "bg-cover-rose",
  slate: "bg-cover-slate",
  gold: "bg-gold-strong",
};

// For the lines of a chart: they take the text colour.
export const text: Record<AreaTone, string> = {
  teal: "text-accent",
  blue: "text-blue",
  violet: "text-violet",
  orange: "text-orange",
  rose: "text-rose",
  slate: "text-slate",
  gold: "text-gold-strong",
};

const covers: AreaTone[] = ["teal", "blue", "violet", "orange", "rose"];

// The colour of a thing with a name, such as a course, a department or a person. It comes
// from the name (a course uses its code), so the same thing has the same colour everywhere.
export function toneOf(name: string): AreaTone {
  let n = 1;
  for (const letter of name) n = (n * 17 + letter.charCodeAt(0)) % 9973;
  return covers[n % covers.length];
}
