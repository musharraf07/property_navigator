# Functional coverage map

Functional_Coverage.csv indexes source declarations, controls, events, data access and integrations. Discovery entries do not imply execution. Functional_Test_Cases.csv identifies actual checks. The UI stores user state with Redux Persist and revalidates it through the session endpoint. Express resolves authenticated roles and Mongoose stores users, listings, posts and contacts.

| Area | Controls and outcomes exercised | Evidence |
|---|---|---|
| Guest and navigation | Sign in, sign up, protected dashboard, unknown routes, homepage rental link, header search and navigation, history | T001–T004, T015, T085, T226–T232 |
| Authentication | Duplicate identifiers, trimmed fields, password boundaries, sessions, logout, role denial, throttle | T005–T016, T084–T087, T252–T255 |
| Profile and ownership | Save, avatar through both URLs, password and email change, deletion, owner separation | T024–T028, T077, T081–T086, T224–T225, T253 |
| Home and detail | Offer and rental cards, slider, next and previous, share feedback, missing property, contact link encoding | T004, T017, T022, T074–T076, T083, Home and details rows |
| Create and edit | Name, description, address, type, amenities, rooms, prices, offer toggles, previews, publish, refresh, edit, cancel delete, confirm delete | T029–T083, T221–T223, Listing API rows |
| Storage | Listing creation and edit, profile, dashboard profile, create and edit post. PNG, JPEG, WebP, invalid bytes, 2 MiB boundary, six and seven, preview replacement, simulated service errors | T026–T027, T055–T068, T073–T076, T090–T091, T233–T236 |
| Search | Text case and punctuation, combined checkboxes, sorting by price and date, exact ordered IDs per page, resets, history, no matches and simulated downtime | T018–T021, Search rows from T105, T232 |
| Administration | Users, contacts, posts, listings, profile, sidebar logout, pagination where present, compare rows with records, cancel and confirm each modal | T087–T104, T210, T220, T252 |
| Blogs | Category, formatted content, missing post, author editing, cover replacement, duplicate and blank inputs, non-Latin title, pagination and deletion | T088–T091, T097–T098, Blogs rows through T220 |
| Contact | Enquiry validation, persistence, confirmation, repeated clicks, admin visibility and delete. Landlord contact creates an encoded mail link | T022–T023, T099–T100, T211–T213, Enquiries rows |
| Mobile | Signed out widths, About to property search, page overflow at 375 pixels | T001, T226, T239–T251 |

## Limits

No changes to application behaviour were made. The tested build uses the local Express static server, so Vite proxy behaviour and Render configuration are outside these results. Billing, CDN delivery, email clients, OS clipboard contents, physical touch, native file picker and external image availability were not verified. Share feedback was checked without reading the clipboard. The synthetic Firebase URL was blocked from external access and the rendered fallback was checked.

The suite uses grouped journeys. A pass covers the assertions in run.mjs only. The three layers are checked across journeys, not for each individual input. Row checks reflect visible pages or pagination, not absent statistics widgets. The numeric input matrix checks browser validity separately from database validation. Unexercised permutations include simultaneous different browsers, every Quill toolbar format, every edit-field combination, cancelling account deletion and native offline recovery.
