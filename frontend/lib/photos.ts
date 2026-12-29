import type { StaticImageData } from "next/image";
import accounting from "@/public/photos/courses/accounting.webp";
import books from "@/public/photos/books.webp";
import business from "@/public/photos/business.webp";
import cap from "@/public/photos/cap.webp";
import circuits from "@/public/photos/courses/circuits.webp";
import communication from "@/public/photos/courses/communication.webp";
import computing from "@/public/photos/computing.webp";
import data from "@/public/photos/data.webp";
import engineering from "@/public/photos/engineering.webp";
import essay from "@/public/photos/courses/essay.webp";
import hall from "@/public/photos/hall.webp";
import hardware from "@/public/photos/courses/hardware.webp";
import ideas from "@/public/photos/courses/ideas.webp";
import management from "@/public/photos/courses/management.webp";
import marketing from "@/public/photos/courses/marketing.webp";
import maths from "@/public/photos/maths.webp";
import meeting from "@/public/photos/courses/meeting.webp";
import numbers from "@/public/photos/courses/numbers.webp";
import objects from "@/public/photos/courses/objects.webp";
import officeSoftware from "@/public/photos/courses/office-software.webp";
import onlineShop from "@/public/photos/courses/online-shop.webp";
import planning from "@/public/photos/courses/planning.webp";
import readingRoom from "@/public/photos/reading-room.webp";
import science from "@/public/photos/science.webp";
import shelves from "@/public/photos/shelves.webp";
import software from "@/public/photos/courses/software.webp";
import statistics from "@/public/photos/courses/statistics.webp";
import teamwork from "@/public/photos/courses/teamwork.webp";
import testing from "@/public/photos/courses/testing.webp";
import web from "@/public/photos/web.webp";
import webDesign from "@/public/photos/courses/web-design.webp";
import windows from "@/public/photos/windows.webp";
import writing from "@/public/photos/writing.webp";

// Real photos from Unsplash. The photographers are in docs/PICTURES.md: add a line there
// for every new photo. Show them with <Photo>.
export const photos = {
  accounting,
  books,
  business,
  cap,
  circuits,
  communication,
  computing,
  data,
  engineering,
  essay,
  hall,
  hardware,
  ideas,
  management,
  marketing,
  maths,
  meeting,
  numbers,
  objects,
  officeSoftware,
  onlineShop,
  planning,
  readingRoom,
  science,
  shelves,
  software,
  statistics,
  teamwork,
  testing,
  web,
  webDesign,
  windows,
  writing,
} satisfies Record<string, StaticImageData>;

export type PhotoName = keyof typeof photos;

// The photos for the words in the name of a course. The first line that fits wins, so the
// exact subjects come first and the wide ones last. Each course should have its own photo:
// for a new subject, add a photo and a line. A wide line has several photos, and the name
// decides which one, so a course always keeps the same photo.
const subjects: [RegExp, ...PhotoName[]][] = [
  [/marketing|advertis|brand/i, "marketing"],
  [/project manag|planning/i, "planning"],
  [/organi[sz]ational|human resource|leadership|teamwork/i, "teamwork"],
  [/entrepren|innovation|start-?up/i, "ideas"],
  [/communicat|presentation|speaking/i, "communication"],
  [/account|audit|tax/i, "accounting"],
  [/statist|probab|analytics/i, "statistics"],
  [/principles of manag/i, "management"],
  [/e-?(business|commerce)|online shop|payment/i, "onlineShop"],
  [/english|language|writing|literature|essay/i, "essay"],
  [/web design|html|css|\b(ux|ui)\b/i, "webDesign"],
  [/\b(web|front|mobile|app)\b/i, "web"],
  [/computer applications|office|spreadsheet/i, "officeSoftware"],
  [/computer systems|hardware|architecture|operating/i, "hardware"],
  [/test|quality/i, "testing"],
  [/object|class/i, "objects"],
  [/software eng|software dev/i, "software"],
  [/circuit|electronic/i, "circuits"],
  [/data structure|algorithm/i, "numbers"],
  [/data|sql|cloud|network|server/i, "data"],
  [/programming|\bcod(e|ing)\b/i, "computing"],
  [/math|algebra|calculus|geometry/i, "maths"],
  [/business and (it|information|tech)/i, "business"],
  [/comput|software|java|python|cyber|security|artificial|machine learning|information (tech|sys)|\b(it|ict)\b/i, "computing", "software", "objects", "testing"],
  [/engineer|mechan|electr|civil|construct|robot/i, "engineering", "circuits"],
  [/business|financ|market|manage|econom|commerc|trade|law/i, "business", "meeting"],
  [/scien|physic|chemi|biolog|medic|nurs|health|pharma/i, "science"],
];
const others: PhotoName[] = ["books", "meeting", "essay"];

// "CS205 Database Systems (2026 Semester 2)" gets the same photo as "Database Systems".
export function subjectPhoto(title: string): PhotoName {
  const name = title.replace(/^[A-Z]+\d+ | \(.*\)$/g, "");
  const fitting = subjects.find(([words]) => words.test(name))?.slice(1) as PhotoName[] | undefined;
  return pick(fitting ?? others, name);
}

const groups: PhotoName[] = ["teamwork", "management", "communication", "meeting", "planning", "writing"];

// A batch is a group of people, so its photo does not come from a subject. With the id,
// batches that were added one after the other have different photos.
export const groupPhoto = (id: number) => groups[id % groups.length];

function pick(choice: PhotoName[], name: string) {
  const sum = [...name].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return choice[sum % choice.length];
}
