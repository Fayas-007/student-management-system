# Logo and photos

## Logo

"Open pages", made by the owner of the project: an N from folded book pages. The N is also the first letter of the name: after it come the letters "exora", so the logo reads "Nexora".

| File | Use |
|---|---|
| `frontend/public/brand/nexora-light.svg` | on light backgrounds |
| `frontend/public/brand/nexora-dark.svg` | on dark backgrounds |
| `frontend/app/icon.svg`, `favicon.ico`, `apple-icon.png` | browser tab and phone icon |
| `frontend/app/opengraph-image.png` | the picture of a shared link |

In the pages, use `Wordmark`, `Logo` or `LogoMark` from `frontend/components/shell/Wordmark.tsx`. They have the same shapes and change colour with the theme (`--logo` in `globals.css`). Do not change the shapes.

## Photos

The photos in `frontend/public/photos/` are from Unsplash, under the [Unsplash License](https://unsplash.com/license): free to use, also commercially, and a credit is not required. They were downloaded on 28 December 2026, cropped, made smaller and a little less colourful.

| File | Used for | Photographer | Page |
|---|---|---|---|
| `lecture.webp` | start page | Vitaly Gariev | https://unsplash.com/photos/students-talking-and-studying-in-a-lecture-hall-wAgfqXpYqug |
| `graduation.webp`, `cap.webp` | start page, shared link, student results | RUT MIIT | https://unsplash.com/photos/person-holding-black-academic-hat-oTglG1D4hRA |
| `university.webp` | sign-in pages | Nathália Arantes | https://unsplash.com/photos/a-large-building-with-a-green-lawn-in-front-of-it-eqk2_-5Tffc |
| `windows.webp` | announcements | Vlad Kutepov | https://unsplash.com/photos/gray-concrete-building-near-trees-qnt0fP8Uphw |
| `writing.webp` | my courses | lilartsy | https://unsplash.com/photos/person-holding-on-red-pen-while-writing-on-book-333oj7zFsdg |
| `shelves.webp` | course catalog | Shunya Koide | https://unsplash.com/photos/brown-wooden-book-shelves-in-library-1emWndlDHs0 |
| `books.webp` | student home, other subjects | Priscilla Du Preez | https://unsplash.com/photos/shallow-focus-photography-of-bookshelfs-ggeZ9oyI-PE |
| `hall.webp` | teacher home | Changbok Ko | https://unsplash.com/photos/empty-university-lecture-hall-desks-F8t2VGnI47I |
| `reading-room.webp` | administrator home | Drahomír Hugo Posteby-Mach | https://unsplash.com/photos/library-interior-with-bookshelves-and-tables-n4y3eiQSIoc |
| `computing.webp` | computing courses | James Harrison | https://unsplash.com/photos/black-laptop-computer-turned-on-on-table-vpOeXr5wmR4 |
| `web.webp` | web and app courses | AltumCode | https://unsplash.com/photos/macbook-pro-on-white-table-FoTs3ntRoIs |
| `data.webp` | data and network courses | Taylor Vick | https://unsplash.com/photos/cable-network-M5tzZtFCOfs |
| `business.webp` | business courses | Jakub Żerdzicki | https://unsplash.com/photos/a-person-sitting-at-a-desk-with-a-calculator-and-a-notebook-LNnmSumlwO4 |
| `engineering.webp` | engineering courses | Nicolas Thomas | https://unsplash.com/photos/electronic-circuit-boards-near-tester-3GZi6OpSDcY |
| `maths.webp` | maths courses | Thomas T | https://unsplash.com/photos/a-blackboard-with-a-lot-of-writing-on-it-OPpCbAAKWv8 |
| `science.webp` | science courses | Hans Reniers | https://unsplash.com/photos/three-clear-beakers-placed-on-tabletop-lQGJCMY5qcM |

- `frontend/lib/photos.ts` has the words in a course name that choose its photo. Show it with `<Photo>`: it fades out under the text.
- Use few photos: start page, sign-in, home pages, courses, and pages to read. Lists and empty pages keep icons and line drawings.
- A new photo needs a free licence, a line in this table, and a small WebP file (about 50 KB, or 200 KB for a large one).
