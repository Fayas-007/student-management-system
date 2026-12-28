import type { StaticImageData } from "next/image";
import books from "@/public/photos/books.webp";
import business from "@/public/photos/business.webp";
import cap from "@/public/photos/cap.webp";
import computing from "@/public/photos/computing.webp";
import data from "@/public/photos/data.webp";
import engineering from "@/public/photos/engineering.webp";
import hall from "@/public/photos/hall.webp";
import maths from "@/public/photos/maths.webp";
import readingRoom from "@/public/photos/reading-room.webp";
import science from "@/public/photos/science.webp";
import shelves from "@/public/photos/shelves.webp";
import web from "@/public/photos/web.webp";
import windows from "@/public/photos/windows.webp";
import writing from "@/public/photos/writing.webp";

// Real photos from Unsplash. The photographers are in docs/PICTURES.md: add a line there
// for every new photo. Show them with <Photo>.
export const photos = {
  books, business, cap, computing, data, engineering, hall, maths, readingRoom, science, shelves, web, windows, writing,
} satisfies Record<string, StaticImageData>;

export type PhotoName = keyof typeof photos;

// The first line that fits wins, so "Computer Science" is computing and "Engineering
// Mathematics" is maths.
const subjects: [RegExp, PhotoName][] = [
  [/\b(web|html|css|front|mobile|app|ux|ui|design)/i, "web"],
  [/\b(data|sql|cloud|network|server)/i, "data"],
  [/\b(comput|software|program|algorithm|cod(e|ing)|java|python|cyber|security|artificial|machine learning|information (tech|sys)|it\b|ict\b)/i, "computing"],
  [/\b(math|statist|algebra|calculus|geometry|probab)/i, "maths"],
  [/\b(engineer|mechan|electr|circuit|civil|construct|robot)/i, "engineering"],
  [/\b(business|account|financ|market|manage|econom|commerc|entrepren|trade|tax|audit)/i, "business"],
  [/\b(scien|physic|chemi|biolog|bio|medic|nurs|health|pharma)/i, "science"],
];

// The photo for a course, from the words in its name.
export function subjectPhoto(name: string): PhotoName {
  return subjects.find(([words]) => words.test(name))?.[1] ?? "books";
}
