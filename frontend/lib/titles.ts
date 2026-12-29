import type { PastStudy } from "./types";

// The titles that a program or a past study can have, from low to high, after the levels of
// the Sri Lanka Qualifications Framework. The server has the same list in
// backend/.../validation/Titles.java. Change both.

const schoolTitles = ["GCE O/L", "GCE A/L"];

export const programTitles = [
  "Certificate",
  "Advanced Certificate",
  "NVQ Certificate",
  "Foundation",
  "Diploma",
  "National Diploma",
  "Higher Diploma",
  "HND",
  "Bachelor's Degree",
  "Bachelor's Honours Degree",
  "Postgraduate Certificate",
  "Postgraduate Diploma",
  "Master's Degree",
  "MPhil",
  "Doctorate",
  "Professional Qualification",
  "Other",
];

// A school exam can be a past study, but not a program.
export const pastTitles = [...schoolTitles, ...programTitles];

const longNames: Record<string, string> = {
  "GCE O/L": "GCE O/L (Ordinary Level)",
  "GCE A/L": "GCE A/L (Advanced Level)",
  "NVQ Certificate": "NVQ Certificate (vocational)",
  HND: "HND (Higher National Diploma)",
  MPhil: "MPhil (Master of Philosophy)",
  Doctorate: "Doctorate (PhD, MD, DSc)",
};

// For lists to choose from
export const longTitle = (title: string) => longNames[title] ?? title;

// Low titles first. A title from before this list comes last.
export function byTitle(a: string, b: string) {
  const place = (title: string) => (programTitles.includes(title) ? programTitles.indexOf(title) : programTitles.length);
  return place(a) - place(b);
}

// "Diploma, City College, 2021"
export function pastDetail(p: PastStudy) {
  return [p.title, p.institute, p.finishedYear].filter(Boolean).join(", ");
}
