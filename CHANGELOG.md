# Changelog

## Unreleased

### Added

- Notice builder, "Locked out, or landlord shut off utilities", first in the problem menu. It shows who to call before anything else: 911, 311, and two free tenant groups. Then it asks what happened and writes the notice. The follow-up opens the next day, not after three days.
- Notice builder, "Security deposit not returned". The resident enters a move-out date and sees the last day for the list of charges (30 days) and for the deposit (45 days). The follow-up opens after the 45 days.
- Neither one is saved to the building's record. Each is about one household, so a record could show neighbors who it is about.
- Steward tools, "Add several buildings": paste up to 20 street addresses, one on each line, and get a key and resident link for each new building at once. A building that already has a key keeps its key. "Copy all keys and resident links" copies them in one step. Keys are shown only once.
- Steward tools: a "Public menu" column. A steward can hide a building from the building menu on the notice builder home page, or show it again. The key does not change. A hidden building still shows for a device whose key opens it. Buildings added with "Add several buildings" are hidden unless the steward ticks "Show these buildings in the public building menu now".
- Steward tools, "Compare buildings" (`/steward/compare`): one private page with counts for every building. Open problems, new in 30 days, oldest open, times asked, open with a 311 request, "Me too" on open problems, and fixed in 90 days. It lists problem types open in more than one building. Counts only: no record text, zones, ticket numbers, or photos. It does not say who owns or manages a building. Print or save as PDF.

- Record page, "Add a dated fact": three new facts. "Residents met with management" and "Management gave a credit or refund" are under "Management follow-up". "A late fee or new charge was added" is under "Changes after a repair request", so it is kept out of summaries that go to management or an inspector. Dates only, no text.
- When a resident picks the late fee fact, the form shows the Chicago late fee limit (RLTO 5-12-140(h)): at most $10 a month for the first $500 of rent, plus 5% of the rent above $500.
- The rules guide (`/rights`) and the help for "Paid parking I cannot use" and building-wide problems show the same late fee limit, with a worked example. A Spanish draft is in the catalog. It is not shown until a reviewer checks it.

- Each open problem now shows how many times residents asked management about it: "Asked 3 times". The saved notice counts, plus each follow-up, final reminder, and the new fact "Asked management again, not fixed yet". It shows on the building list rows, and on the record page with the date of the last ask.
- Record page, "Add a dated fact": "Asked management again, not fixed yet" is a one-tap choice. Use it when you asked again by portal, text, phone, or in person. "How you asked" is optional.
- Meeting report: a "Times asked" column in "Open problems, longest first", and a count of all asks about open problems.

- After each release, the main pages are opened once. If one is broken, the last version goes back up. Saved records and photos are not touched.
- Once a week, the site checks that its help links and the City's rule pages still open, and whether a rule page changed. Only the maintainer gets an email. The check never edits a rule.

- City records (`/city-records`): type any Chicago address and get the violations, 311 building complaints, hearings, and permits the City has on file, on a page to print or save. No key needed. It names no owner and leaves out inspectors' notes, because they can name an apartment. The browser asks the City's open data site directly, so the address never reaches Tenant Tools.
- City records joins the addresses the City files for one building, using its property number and building outlines. When the City does not join them, as with some corner buildings, the page lists nearby addresses that have violations and asks the resident which ones are the same building.
- City records: three corner buildings that the City files under two streets now show all their records from any of their addresses. The page says why the addresses are together and links the building permit. Records from before the present building was permitted are in their own list and are not in its count of open violations.

- Notice builder: an optional "Apartment" box. The apartment goes into the notice, as in "I live at 2400 W Wabansia, Apt 3B.", so management knows which door. It stays in the browser: it isn't in the saved record, the summary, the calendar reminder, or the email subject. Whole-building messages don't ask for it. The standard follow-ups and "No repair date shared" gave no address before, so with an apartment filled in they now start with "I live at".

### Changed

- Buttons say what a tap does. "Text it" and "Email it" are "Open as text" and "Open as email". On the building page, "Send a follow-up" is "Open the follow-up", and "Report a problem" is "Write a notice". "Share on WhatsApp" is "Open in WhatsApp". "Add my 311 number" is "Add my 311 request number".
- Notice builder: the box that also saves the notice for neighbors is above Text, Email, and Copy, because each of them saves the record while it is checked. Before, it was below them.
- Joint letter: the page says it sends nothing, "Send copies to" is now "List who gets copies", and "Log this letter" says the words aren't saved. The "Letter copied" message shows next to the button.
- Record page: after "Add to timeline", the page says the update was saved.
- Notice builder: the Language list shows only when a notice has a translation that a reviewer checked. Before, it offered Spanish, Hindi, and Polish, and each one gave the English notice. "Español" on the rules guide (`/rights`) did not change.
- City records: the page suggests addresses while a resident types, so "1435 alb" is enough. It reads the City's street list once and matches it in the browser, so no half-typed address is sent. "Albion 1435", "Apt 2, 1435 W Albion" and a one-letter mistake work too.
- City records: the answer is the first thing on the page: how many violations are open, how recent they are, and what they are about (heat, fire safety, pests and so on). Older violations, 311 complaints, inspections, and hearings open with a tap. Everything still prints.
- City records: record numbers are off the screen until a resident asks for them. They are always on the printed page.
- City records: on a phone, each violation takes the full width, and the date is above it.
- Spanish drafts for reviewers: notices for the 12 problems in the menu follow today's English line by line, and doors, trash, parking, City work, and damage have a draft for the first time. The rules guide drafts use the words in the City's Spanish RLTO summary. Residents still see English until a fluent reviewer checks a line (AGENTS.md §14).
- Wording on the home page, building page, canvass page, maps, status messages, and link preview images sounds more natural. Lines name the person who acts instead of the page or the record. The copy checklist says how.
- Wording across the site is plainer: the home page, the notice builder, the group kit, the building and record pages, help text, and error messages. Lines that only described the page, repeated a point, or sounded like advertising are gone or rewritten.
- Notices are written in full sentences. Before, the Standard English notices used form labels, such as "Condition today: heat still not working." Now they say "The heat is still not working." The dates, requests, and next steps are the same. The lockout notice and all rules text did not change.
- Wording in the notice builder, group kit, record page, letters page, steward tools, and share messages sounds more natural, and names the person who acts. "Add a dated fact" is now "Add an update". The rules text and the lockout notice did not change.
- Very simple English notices say "This started on" and "I first messaged you about this on" instead of the labels "Start date:" and "First message:".
- English notices and the 311 call script write dates as "Dec 23, 2026". Before, they said "2026-12-23".
- The lockout notice says what happened in the resident's own words, or from quick answers. Before, it used the form label "Statement received: [LOCK ME OUT / SHUT OFF UTILITIES]". The deposit notices ask for the deposit, the list of charges, and a date. They do not say the deposit is late.
- The lockout and deposit rules say which small buildings they cover (Municipal Code 5-12-020).
- A notice is ready only when nothing is missing from it. Before, "Notice ready to send" could show while the text still said "[DATE]" or "[LOCATION]", and it could be copied or sent like that. Now step 1 asks for what the notice needs, and Copy, Email, and Text wait for the answers. A resident who does not know the exact date can say so, and the notice leaves the date out. The 311 script and the inspector summary have no leftover blanks either.
- "Also saved with the record" lists only what is saved for the chosen problem. Before, every problem showed "Time you checked the temperature", and details typed for one problem stayed on the list after switching to another.
- A heat record saves the time only when a temperature was entered. Before, it always saved the time the form was opened as "Time you checked the temperature". Records saved earlier do not change.
- The key badge says "Key accepted" or "Key needed". Before, it said "Verified access" or "Access key needed".
- Every key-protected page (the building list, its 311, letter, meeting, export, canvass and contacts pages, the record page, steward tools and "Compare buildings") now uses one shared layout and one key check. Pages look and work the same. A new key-protected page gets the key panel, the "no search engines" tag and the key check from the layout, so it cannot show records by mistake.
- Chicago's 311 links, 311 request names, ward lookup link and Spanish RLTO summary link now come from one city pack (`src/cities/chicago`). Before, they were written into seven pages and helpers. The site looks and works the same. A test checks that no City web address is left outside the pack and the law data.
- Each problem type (heat, leaks, pests and the rest) now sets its short label, form fields, rent warning and canvass counter in its own file. Before, these were in four other lists. The site looks and works the same. A test checks that every problem type has its icon and color.
- Home page: the problem list is on the first phone screen. Before, a resident scrolled past an introduction and a settings box to reach it. Links to the building page, rights guide, City records, and group kit are under the list.
- Notice builder: one page in place of four steps. A tap on a problem shows the questions it needs, the notice itself, and Text, Email, and Copy. Dates, facts, a lease quote, saving, and what happens next are optional parts a resident can open. The phone's Back button goes from a part to the notice, and every answer stays.
- Notice builder: while an answer is missing, one button names the next question and goes to it. Before, the send buttons were greyed out.
- Notice builder: "Another address in Chicago" writes a notice for a building that is not in the menu. The address goes in the notice and is not saved.
- Notice builder: "Another day" picks any start date. Before, a day more than a week ago was in step 2.
- Notice builder: after a resident sends or copies the notice, the page says to take a screenshot and gives the day to follow up. If a browser blocks copying, the page selects the notice text.
- Notice builder: a language button shows only when that notice has a reviewed translation. The full language list is under "Already wrote to them?".
- Notice builder: lightweight mode and the note about shared phones are under "Slow connection or shared phone?" on the notice page. Both work as before.
- The app code no longer names any building or management company. The building the notice builder picks first, and the building the home page links to for a device with no key, now come from a new deploy setting, `DEFAULT_BUILDINGS`. Without it, the notice builder picks the first building in the menu. The main management company id is now `main`. Records saved with the old id still show "Main management company".

### Fixed

- Notice builder, step 4: long lines in the notice text now wrap. Before, they pushed the page past the edge of a phone screen.
- The group kit said to check "Needs follow-up" on the dashboard. That list is in the meeting report, so the kit now points there.
- The 311 call info, the Group 311 day page and its group chat message now give the City's own 311 request names. Leaks and common area problems: "Building Violation". Pests: "Building Violation", or "Rodent Baiting/Rat Complaint" for rats outside. Heat: a heat request, not Building Violation. Landlord entry has no 311 request type yet, so the page says so. Before, the names ("Water leak", "Pest issue", "Common area problem") did not match any request on 311. The label now says "311 request" instead of "311 category".
- The building list shows every open problem. Before, a building with more than 60 saved records showed only the 60 newest, so its oldest open problems could drop off the list. Now only older resolved and archived records are left out, and the note says how many.
- A problem saved without a start date counts its days from the report date on the building list, the same as on its record page. Before, the list showed "0 days" and put it last. Its row now says "Reported" and the date. The group 311 day and the joint letter also order these problems by their report date.
- The "Nothing to send today" line and the "Duplicate of" menu show the problem name and date in the same form as the rest of the page.

### Security

- Ask counts count asks, not people, so they are not hidden under 3. They show only to residents with the building key, and they hold no names, units, or text.
- "Compare buildings" opens only with the steward key. A resident key is not enough. "Me too" counts under 3 show as <3. The page is not indexed by search engines.
- A building can stay out of the public menu, so its address is not shown to everyone who opens the site.

## 1.14.0 - 2026-12-08

### Added

- Record page, "Tell your neighbors": a "Share on WhatsApp" button. It opens WhatsApp with a message filled in: the problem, the start date, the "Me too" count, and the record link. The resident picks the chat and taps Send. It works after the same three privacy checks as the other share buttons.
- Record page: after you tap "Me too", a link to "Ask your neighbors in the group chat" appears, and the share message shows the new count.
- Building page, Group tools: "Share the building list", with "Share on WhatsApp" and "Share another way". The message gives the number of open problems and the link.

### Changed

- "Share in group chat" on a record is now "Share another way". It opens the phone's share sheet, or copies the message.
- The link-preview title and text for a record and a building page now ask neighbors to open the link and tap Me too. The preview still shows no problem type, count, or details, because anyone with the link can see a preview.

### Security

- A share message never includes the key, names, units, or details residents typed. "Me too" counts under 3 are left out of the message. Shared links are the page address only, with no key, query, or tracking tags.

## 1.13.4 - 2026-12-02

### Changed

- Every "not legal advice" note now uses the same sentence: "This is for information only and is not legal advice." Before, the rights guide, the help list, the group kit, the notice builder, the joint letter, the meeting report, and the entry-notice check on a record each used different words. "General information" did not describe a building's own meeting report or joint letter.
- Notice builder: the note under "Building basics" says "Fill in this section first." Before, it repeated the line above it.
- Record page: a date that is counted from a rule says "This date is counted from the rule. It is not an event a resident reported." Before, "was not reported" could read as "no one reported this problem".
- Record page, "Add a dated fact": the note says "Give dates only, and do not write names." Before, it did not say "dates only".
- The link-preview card for a building page says "It unlocks on its date."

### Added

- The home page has a small data block for search engines (schema.org `WebSite`). It holds only the site's name and address.

### Fixed

- `robots.txt` exists and gives the sitemap's address. Before, the site had no `robots.txt` of its own.
- The sitemap no longer lists the steward page. That page tells search engines not to index it.
- Page addresses have one form, with no slash at the end (`/rights`). Before, the sitemap listed `/rights/`, the page itself named `/rights`, and both opened. Now `/rights/` goes to `/rights`.

## 1.13.3 - 2026-12-02

### Changed

- The home heading is "Report building problems together". "Report" is the word the building dashboard uses for adding a problem and for "Me too". The heading fits in three lines on a phone. The browser tab and the link-preview card use the same words.
- The rights guide's browser tab says "Chicago tenant rules: short guide", the same as its heading. Before, it said "Know your rights".
- The steward page's heading is "Steward tools", the same as the link to it. "Building keys" is now the heading of the first part, next to "Export data" and "Emergency wipe".
- The group 311 day page's heading names 311: "Ask 311 for inspections together".
- The printable summary's browser tab says "Building issue summary", the same as its heading.
- The meeting report's first part is "Counts". Before, it was "Overview".
- In the notice builder, the notice text is under "Your notice". Before, it was "Generated notice".

## 1.13.2 - 2026-12-02

### Changed

- Short clipped lines are now plain sentences. This covers the home heading ("Put building problems in writing together"), the home intro, the rights guide intro, the group kit flyer and checklist, the notice builder's section notes, the record page, the locked-page notes, the group tool notes, and three help-list entries. Every line keeps its meaning, and every "not legal advice" note still says so.
- The link-preview cards for the home page, a building page, and a record use the same plain sentences.

## 1.13.1 - 2026-12-02

### Fixed

- On phones, the top bar with page links is 88px tall, not 98px. On a 320px screen it stays two rows: the line under the name shortens, and Quick exit no longer drops to a third row.
- "Write a notice" on a phone stops below the top bar. Before, the top of the builder was hidden under the page links.
- A page link in the top bar shows its bar when you reach it with the Tab key.

## 1.13.0 - 2026-12-02

### Added

- A "Page not found" page for addresses that do not exist. It keeps the top bar and Quick exit, and links to the notice builder, the rights guide, and the group kit. The address still returns status 404. Before, these addresses showed a blank page with no links and no Quick exit.
- The top bar on the home page, the rights guide, the group kit, and the steward page links to all three public pages: Notice builder, Your rights, and Start a group. The page you are on is marked, for screen readers too. On phones the links are on a second row under Quick exit. Before, the rights guide and the kit were reachable only from links on the home page.

### Fixed

- The steward page has a page title (h1) before you enter the steward key.

## 1.12.2 - 2026-10-28

### Changed

- Building dashboard: "Me too on a problem" now goes straight to the list of open problems. Before, it stopped above the filters and the line map, and the first problem was at the bottom edge of a phone screen.
- Building dashboard: a problem that is on the line map no longer repeats its small step line in the list.
- Help lists (record page, rights guide, starter kit): each phone number is a large "call" button you can tap. Before, numbers were small text links next to the name.
- Bigger tap areas on phones: the back arrow in the top bar (44px), problem names on the dashboard, help links, the one-tap facts on a record ("Management replied" and the others), and "Forget key on this device".

## 1.12.1 - 2026-10-27

### Changed

- Tapping a step on the line map, a problem type, or "Show all problems" now opens the page at the map or the list, not at the top of the page.
- Each line on the line map is one link to its record, name and dots together. Pointing at a step, or tabbing to it, shades its column so you can see which problems it will list.
- On the time map, each problem type's name links to the list of that type.
- On the area map, pointing at an area in the list shades the same area in the drawing.
- Record page: "Add a dated fact" right under "Steps and facts".
- Pages cross-fade in 160ms when you move around the site, and the top bar stays still. It is off when your device asks for less motion, and browsers without this feature change pages as before.

### Fixed

- Jumping to a part of a page (for example "Add a dated fact" or "Add a photo") no longer hides its heading under the top bar.

## 1.12.0 - 2026-10-27

### Added

- Record page: "Steps and facts". Each dated fact sits on the problem's line, between the steps, in date order. The steps still to come are at the end. This replaces the separate "What happened" list, so you do not have to match dates between two lists. A step shows the fact it stands for once, for example "Follow-up notice sent (by text)".
- Building dashboard: "Where each problem is". Every open problem's steps on one map, with the same step columns for all of them. Tap a step, for example "Final", to list the problems that can take that step now. The map shows up to 8 problems. The rest stay in the list.
- Building dashboard: "Where in the building". Open problems by area: inside units (all units counted together), hallways and stairs, entry or lobby, and common areas. It shows no floors and no units. Counts are reports with "Me too", counts under 3 show as <3, and there are no area totals. It shows only when at least 3 open records list an area, and it is left out when the page is printed.

- "Send it to" in the notice builder: the owner, the property manager, the portal, and the address for written notices that a steward saved, right under Copy, Email, and Text. It shows only on a device with the building key.
- A row of group tool links near the top of the building dashboard on phones. Before, Group tools were below every problem, about 2 screens down (3 screens for stewards). Stewards also see Canvass, Who to send notices to, and Steward tools in the row.
- "Your rights" (the short printable guide) is in Group tools, and each record page links to it.
- Record page: "Add a photo", "Tell your neighbors", and "Print" on the first screen go straight to those parts of the page. "Upload photo" was almost 3 screens down.
- The steward page links each building's "Who to send notices to" and "Canvass tally". The "Steward" badge in the header opens the steward page.
- Joint letter: "See the letter" goes straight to the letter.
- "Who to send notices to": a steward notes the owner, the property manager, the rent or repair portal, and the address for written notices (RLTO 5-12-090). Residents with the building key see it on the dashboard and on the joint letter page. Business names and mailing addresses only: email addresses and phone numbers are rejected. It is in the steward export and is removed by the emergency wipe.
- Dated facts for notices from management: "Notice of entry from management received" and "Notice from management received". Each can say how the notice came (email, rent portal, mail, a note on the door, and so on).
- "Did the notice give 2 days?" on the record page, for entry notices. Add when the notice arrived and when they plan to enter, and it compares them with RLTO 5-12-050 (48 hours, entry between 8 AM and 8 PM). It runs in the browser only. Nothing in it is saved.
- "Follow-up notice sent" and "Final reminder sent" can say how you sent them, for example "Follow-up notice sent (by certified mail)".
- Joint letter: "Each household sends its own copy of the same letter". The letter is written as "I", ends with [YOUR NAME] and [YOUR UNIT] for each resident to fill in their own email, and the page says not to add other residents' names or copy the whole group. Then each household has sent its own written notice, and no list of names and units goes to management in one message.
- "Your lease" in the notice builder: copy a section number and its exact words. The notice adds "My lease, section 7, says: "…"" only after you check that both come from the same part of the lease. A wrong section number lets the other side dismiss a whole notice. The quote stays in the notice and is never saved to the shared record.
- For lost services (parking, City work, trash, common areas), the builder says: paying less rent can lead to an eviction case; talk to a tenant group or legal aid first.
- Five problem types: "City work blocks part of the building", "Paid parking I cannot use", "Trash or recycling changed or not working", "Doors, fobs, or locks not working", and "Damage from building work". Each has a first notice, a follow-up, and a final reminder, in Standard and Very simple English. The notices ask for a written answer or a credit; they never say rent will be held back.
- City work goes to the ward office first. The ward office runs or tracks these projects, so a City-work record's first next step is "Ask the ward office for help", and its stop line has a "Ward" stop in place of 311.
- A dated fact, "Ward office asked for help". Once it is logged, the ward office is not suggested again.

### Changed

- Building dashboard: "Records started each month" is now "When problems start", shown on the page instead of folded away. Each month is painted in the problem's colour and still shows its count. A heat season band shows when a heat problem is listed. Lines such as "Water leak: started in 5 of the last 6 months." name problems that come back. The Total and Open now columns are gone, so a total cannot show what a "<3" hides.
- Notice builder: after you tap a problem, the building and the problem fold to one line with "Change". The start date, Copy, Email, and Text are then on the same screen. A choice made with the keyboard does not fold the list, because arrow keys change the choice. "Done" folds it.
- Notice builder: the notice language (Simple English, Standard English, Español, Polski) comes before Copy, Email, and Text, so the notice is in the right language when you copy it.
- Notice builder: "I sent it" (from a record) and "When you send, also save it" come right after the send buttons. From a record, "I sent it" is on the first screen.
- Group 311 day: the group chat message and its Copy button come first. What to say to 311 comes after.
- Joint letter: Copy, Print, and Save come before the letter text.
- Notice builder on phones: the preview, save, and record panels show on step 4 only. Step 1 went from about 8,000 to 3,400 pixels tall. Step 1 can show the notice text ("See the notice"), and step 4 shows it once, not twice.
- The builder says that Tenant Tools sends nothing. Email and Text open your own app, and nothing goes out until you press send there.
- Before you save, the timeline says "Notice sent, if you send it today", not "Notice sent".
- Saving is called "Save to your building's record (optional)". It says who can see the record, that management is not contacted, and that you can send the notice without a key. "Resident key" is now "Building key".
- The notice summary shows building, problem, notice, and start date only. Portfolio, zone, export status, and the other internal fields are gone. Sharing a summary with an inspector or legal aid is folded away as an optional step.
- Next steps say "You can do this now" or "Opens on Oct 24, 2026, in 3 days". Calendar reminders are offered only for steps that open later.
- "Me too" says "You are counted. No one can see who tapped." On the record page, the count at the top changes when you tap.
- The footer says nothing is public. It used to mention "public views", which do not exist.
- The 311 step on records says how to file: call 311 or use 311.chicago.gov, then add the number.
- Starter kit: a "Before you start" card (your building needs to be on Tenant Tools, and how to get it added), an "Organizing is protected" card from RLTO 5-12-150, and a flyer with a "Tenant meeting" band, write-in lines, and what to expect ("You do not have to speak or sign anything"). The checklist gives words to use if management asks about the group.
- The site moved to tenants.kanav.net. The old address, galina.kanav.net, sends every page and link there, including resident links with a key. The old address named a person, which this tool should never do.

### Fixed

- Next-step dates in the notice builder showed the day before (a start date of Oct 21 showed a reminder on Oct 20), and Google Calendar reminders were set a day early.

### Security

- The offline copy of the home page is saved without cookies, so it never holds a resident's building or the notice contacts. Offline copies saved by the old version are deleted.

## 1.11.0 - 2026-10-21

### Added

- The ward office as a later step. Two weeks after a 311 request, if the final reminder went out and no repair is logged, the record's next step is "Ask the ward office for a meeting". It opens the joint letter page with the meeting request to the Office of the Alderperson already chosen. The office is named, never a person.

### Fixed

- After a final reminder was sent, a passed RLTO date still offered "Send the final reminder" again, ahead of 311. It no longer does.

## 1.10.0 - 2026-10-21

### Changed

- Building addresses look like Chicago street signs: a green blade with the street name, and the block number ("2400 W") on its own plate.
- Each problem's steps are drawn as a train line with stops: started, notice, follow-up, final reminder, 311, fixed. Stops you reached are filled in the problem's colour. Stops you can do now have a heavy ring. The record page names every stop; each row on the building page shows the dots and "N of 6 steps".
- A line drawing of a Chicago block (two-flat, greystone, courtyard building, worker's cottage, corner store) at the foot of the home and building pages.
- The big heading on the home and record pages has a painted drop shade, like a sign painter's lettering.
- No City of Chicago or CTA marks are used.

## 1.9.0 - 2026-10-21

### Changed

- New name: Tenant Tools. "Building Ledger" named only the record. The tool also helps neighbors act together: "Me too", meetings, letters, and 311 days. New app icon and link previews.
- New look: block letters (Big Shoulders, a Chicago sign typeface, served from this site), flat colours on a white wall, and one colour for each problem type, the same on every page. Night mode uses the same colours on a dark board.
- Building page: one yellow sign at the top shows the one step you can take now, with its button. Each open problem shows how many days it has been open, its "Me too" count, and its next step, or the date that step unlocks. The oldest problem is first. Group tools (meeting report, joint letter, 311 day, printable summary) have their own list.
- Building page: removed the second "Report a problem" button, the filter form (the type buttons do the same job), the overview boxes, and the empty "Archived" section.
- Record page: the problem's name and days open come first, then the next notice, "Me too", and "Add a dated fact". The eight small boxes at the top moved to "Details saved" at the bottom.
- Home: a shorter start. One heading ("Put it in writing. Act together."), one line, "Write a notice", and a button for your own building when this device has its key.
- Notice builder: one progress line instead of three, and problem types as coloured tiles with simple drawn icons. "Back" shows from step 2.
- Bigger buttons, inputs, and checkboxes for phones.

## 1.8.1 - 2026-10-20

### Changed

- The next notice step for a saved record counts only notices sent on time: a follow-up from day 3, and a final reminder from day 6 and at least 3 days after a follow-up. A fact dated earlier stays on the timeline, but it does not unlock the next step.
- The server works out the next step and sends it with the record. The "Send a follow-up" link no longer has the step in it, so an old or edited link cannot open a step that is still locked.
- In a follow-up, "I sent it" shows only for a step that is unlocked. Otherwise the builder shows the unlock date.

## 1.8.0 - 2026-10-20

### Added

- "Send a follow-up" on the record page. It opens the notice with the record's start date and first notice date filled in, and the next step chosen. After you send it, one tap ("I sent it") adds "Follow-up notice sent" or "Final reminder sent" to the same record. Copying the notice or opening the email or text app does not add it. Before, the start date reset to today and saving made a second record for the same problem.
- The next step follows the unlock rules: a follow-up from day 3, a final reminder from day 6 and at least 3 days after the follow-up. The record page shows the unlock date when the step is still locked.
- One-tap buttons for common facts on the record page: "Management replied", "Repair date promised", "Repair completed", and "311 request filed".
- Each "Needs follow-up" item on the dashboard has one action: "Log a reply", "Log the repair", "Send a follow-up", or "Add my 311 number".

### Changed

- For a new problem, Copy, Email, and Text also save the notice to the building ledger. A checkbox right under the buttons turns this off. Before, residents had to go to step 4 and select "Save record". If you change the notice after it was saved, the builder says the ledger keeps the first version.
- The dashboard's first screen has "Report a problem", "Me too on a problem", and the group tools (311 day, meeting report, joint letter, printable summary; for stewards, canvass and steward tools). Records come before the counts. The follow-up list shows 5 items and links to the meeting report for the rest.
- The date for a new fact starts as today. "Reply requested by" starts 14 days out.
- After you choose a problem, the notice builder moves to the start date. A follow-up opens at the notice that is ready to send.

### Fixed

- On phones, the notice builder page was wider than the screen after you chose a problem. The step bar made the page about 620 pixels wide. Now only the step bar scrolls sideways.

## 1.7.1 - 2026-10-14

### Fixed

- The notice builder no longer shows the Spanish, Hindi, or Polish notice text. A fluent reviewer has not checked it (AGENTS.md §14). A resident who chooses one of these languages gets the English notice, in Very simple English when that option is on. A note says that a reviewed translation is not available yet. The note is in English until its own translation is reviewed.
- The draft translations stay in the issue files and in the translation export, so reviewers can check them. See `docs/translations.md`.

## 1.7.0 - 2026-10-13

### Added

- Automatic deploys. The `deploy` job in `.github/workflows/ci.yml` deploys `main` to Cloudflare after the checks pass. It needs two repository secrets (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) and the `SITE_URL` variable. Without the secrets, it skips and says so. `docs/self-hosting.md` has the steps.

### Changed

- Rate limits use Cloudflare's Rate Limiting binding, one binding per limit in `wrangler.jsonc`. Limits are the same. They no longer use KV writes, which saves free-plan KV writes. The 10-minute evidence upload limit still uses KV.
- Workers Logs: request logs are off. The app writes one line for a failed request with the route pattern, status, and a short error. No URLs, addresses, or keys.
- `docs/self-hosting.md`: `SITE_URL` is set at build time, not in the Cloudflare dashboard. Added free-plan KV write limits, the no-domain setup, and the GitHub deploy steps.

### Fixed

- Two quick write requests from one person could fail with an error. KV allows one write per second to the same key, and the rate limit counter wrote to the same key each time. Rate limits with a binding no longer write to KV. The evidence upload limit still uses KV: a refused counter write now returns "try again" (429) instead of an error.
- `keep_vars` is on, so a deploy no longer deletes variables set in the Cloudflare dashboard, such as `BUILDING_KEYS_JSON`.

### Security

- Every page and API response has security headers: HSTS, `nosniff`, no framing by other sites (protects the steward key and wipe buttons from clickjacking), `Referrer-Policy: same-origin`, and no camera, microphone, or location access.
- The Worker is served only at its custom domain. `workers_dev` and `preview_urls` are off, so there is no second public address and old versions are not served.
- Request URLs, which can hold a building key or the steward key, are no longer kept in Cloudflare logs.

## 1.6.1 - 2026-10-07

### Changed

- The steward page shows a check code for each issued key. After a new key, reload the page after 5 minutes and compare the code. A different code means another steward changed keys at the same time. The check can miss a change.
- `docs/self-hosting.md`: only one steward should issue keys at a time. This is the main protection.

## 1.6.0 - 2026-10-07

### Added

- A union can run its own copy. `docs/self-hosting.md` gives the Cloudflare steps. The steward page (`/steward`) lists buildings, issues a new resident key, and adds a building without editing deploy settings.
- Key rotation. "Issue new key" on `/steward` replaces the building key. The old key stops working within about a minute. The new key is shown once.
- Building data export from `/steward` as CSV or JSON. It has records and dated facts. It has no names, keys, "me too" markers, or evidence files.
- Emergency wipe on `/steward`. It deletes a building's records, facts, evidence files, and canvass counts. The steward must type the building name to confirm.
- "Needs follow-up" on the building dashboard: no reply by the requested date, a promised repair date passed, the RLTO period passed, or the problem qualifies for a 311 request.
- "Wins logged" on the dashboard. New dated facts: "Repair completed", "Fixed after our letter", "Fixed after a 311 request", and "311 request filed" (with an optional 311 number).
- Meeting report (`/buildings/:id/meeting`): open problems, follow-ups, wins, and the latest canvass, ready to print.
- Canvass tally for stewards (`/buildings/:id/canvass`): households reached and how many have each problem. Only counts are saved. The joint letter can use the count when it is 3 or more.
- Group 311 day (`/buildings/:id/311`): the problems that qualify for a 311 request, what to say, and a message to share with neighbors. The message has no address and no key.
- Meeting request letter to the alderperson, on the joint letter page.
- Starter kit (`/kit`): a flyer with a QR code to `/rights`, a first-meeting checklist, and where to get help. The QR code never holds a building key.
- Translation review workflow: `bun run translations export|import|check`. See `docs/translations.md`. Only reviewed translations are shown to residents.
- `/rights?lang=es`. Spanish text is a draft and is not shown until a reviewer marks it reviewed. Until then, the page links to the City's Spanish RLTO summary.

### Changed

- The building dashboard reads open and resolved records, so it can show wins.
- Rule dates and times can print in other languages. English output is the same.

### Security

- Steward-issued keys are stored only as a SHA-256 hash in KV (`config:building-keys`). A key issued here always replaces the deploy-settings key for that building. Requests are checked against a per-request copy of the settings. The shared settings are never changed. If the key list cannot be read, no resident key works for that request, so a replaced key cannot come back.
- New steward-only paths, all rate limited and audited: `POST` and `DELETE /api/steward/keys`, `GET /api/steward/export`, `POST /api/steward/wipe`, `POST` and `DELETE /api/buildings/canvass`.
- Export CSV cells that start with `=`, `+`, `-`, or `@` get a leading quote, so spreadsheets do not run them.
- Canvass counts are whole numbers from 0 to 999. A count cannot be higher than households reached. There is no free text.
- New dependency: `qrcode-generator` (MIT, no dependencies). QR codes are made on the server. The QR helper refuses any URL with a key.

## 1.5.0 - 2026-10-07

### Added

- Joint repair-plan letter (`/buildings/:id/letter`). It lists open problems, shows how many households signed (not names), asks for a written plan by a date, and can list copies to the alderperson, CHA, or HUD. Counts under 3 are left out. It has a Very simple English version. Saving it adds a record with the reply date.
- "Add a dated fact" on the record page. Choose from a list: reply requested by, management replied, repair date promised, missed repair visit, portal request marked complete but not fixed (with work order number), entry offered, city inspection, and changes after a repair request (rent increase notice, non-renewal notice, service reduced, eviction or termination notice). Facts show on the timeline. Stewards can remove a fact added by mistake.
- Fair Notice check on the record page for rent increase and non-renewal notices (30, 60, or 120 days). It runs in the browser. Nothing is saved.
- Patterns on the building dashboard: records started each month by issue type, last 6 months. Counts under 3 show as <3.
- The printable building summary has a "Follow-up facts" column, such as "Marked complete, not fixed: 2; Entry offered: 1".
- "Where to get help": tenant hotlines, legal aid, tenant unions, and City lookups (311 request status, building inspection records, ward lookup).
- Printable short guide to Chicago tenant rules at `/rights`.
- "Quick exit" in the header. It forgets the key on this device and leaves the site.

### Changed

- The retaliation rule card explains that Illinois law presumes retaliation within one year after a good-faith complaint.

### Security

- New write path `POST /api/submissions/:id/events`: resident key for the record's building, rate limit (8 per minute), audit log, fixed list of fact types, no free text. `DELETE` is steward-only.
- Each fact is stored under its own key, so a "me too" tap or another fact cannot overwrite it.

## 1.4.0 - 2026-10-07

### Added

- "Local rules (information only)" now shows each rule in plain words, with its code section, sources, and the date it was last checked. Before, it showed only links.
- New cited RLTO rules: where to send a written notice, the 14-day repair request period, the 24-hour rule for no heat or water, landlord entry notice, retaliation, deposit return, and lockouts.
- The issue timeline shows the RLTO date counted from the first written notice. Example: "14 days after first written notice (RLTO 5-12-110)". The legal aid, inspector, and personal summaries include the first notice date and this RLTO date. The management summary does not.
- Rule data now has versions with start and end dates. Pending city bills, such as the Protecting Renters Ordinance (PRO), are tracked but never shown to residents. A passed change shows as "Starting <date>" until it starts. See `docs/pro-readiness-2026-10.md`.

### Changed

- The heat note uses the rule data. It says whether it is heat season on the builder date. Before, it always said the heat rule was active.
- The heat rule card lists the City's exceptions for buildings with one heat-and-cooling system and for units with their own heater.
- The first next step now says to send the notice to the owner or manager address the landlord gave you.

### Fixed

- The RLTO summary link pointed to a 2011 scan. It now points to the City's current summary (revised December 2023), in English and Spanish.

## 1.3.2 - 2026-09-29

### Added

- Spanish, Hindi, and Polish final reminders for "No repair date shared", "Building-wide message", and "Lockout / utility shutoff risk". Before, these showed the English final reminder.

## 1.3.1 - 2026-09-29

### Fixed

- "No repair date shared", "Building-wide message", and "Lockout / utility shutoff risk" now have a Standard English final reminder. Before, the final reminder showed the first notice.
- Other languages still use English for these final reminders until reviewed translations are added.

## 1.3.0 - 2026-09-29

### Added

- Very simple English now has a follow-up and a final reminder for every issue. Before, these stages showed the first-notice text.

### Changed

- Stages are now "First notice", "Follow-up", and "Final reminder".
- Next steps use plain names: "Send the first notice", "Send a follow-up", "Send a final reminder".
- The resolved status shows as "Resolved" instead of "Verified restored". Records are not verified.
- Issue labels no longer start with emoji. Older records show without the emoji.
- The notice tag says "Very simple English" only when that text is used.

### Fixed

- Timeline dates showed one day early for residents west of UTC, such as in Chicago.
- Dropdowns show the option name, not the stored value, after a choice.
- Pressing Enter in a builder field no longer reloads the page and loses the draft.
- After a record is saved, the save button stays off, so one tap cannot save a second copy.

## 1.2.0 - 2026-09-23

### Added

- Residents can add private evidence photos to a record. Photos are JPEG or PNG, up to 5 MB, 10 per record.
- Stewards can remove unsafe photos.
- Stewards can merge a duplicate record into the main record. Reports move to the main record.
- Added a printable building summary for inspectors and legal aid (`/buildings/:id/export`).
- Record pages have a "Print or save as PDF" button and print styles.
- `bun run typecheck` now also checks `.astro` files.

### Changed

- The dashboard reads a per-building index. The first view after this update copies older records into the index.
- "Me too" counts are rebuilt from one marker per tap, so taps at the same moment are no longer lost.
- The notice builder is split into smaller, tested parts.

### Fixed

- The export summary in the builder now updates when detail fields change.

### Security

- Photo location and camera details are removed in the browser and again on the server.
- Photo links expire after 5 minutes and also need the resident key.
- Photos are stored under random keys in a private bucket. Keys never include the building.
- Access keys are compared in constant time.
- Removed an old copy of the rules data (`building-ledger-rules-pack.zip`).

## 1.1.0 - 2026-09-23

### Added

- Added "Me too" on the record page, so residents who open a link from the group chat can add a report with one tap.
- Added "Share in group chat" on the record page. The message has the issue type, start date, and link only. It never has the key.
- Added "Forget key on this device" on private pages and in the builder.
- Added quick facts for door fobs, entry door locks, and window cleaning.
- Added an audit and phased plan: `docs/audit-and-plan-2026-09.md`.
- Added `tsconfig.json`, a `typecheck` script, and a CI workflow (type check, tests, build).

### Changed

- Residents who open a key link can save records without typing the key again.
- The resident key cookie now lasts 14 days instead of 30 minutes.
- The dashboard reads record summaries from KV list metadata. It no longer reads every record for every building.
- The "Portfolio" option no longer shows names of management staff.
- The name warning no longer fires on common building words such as "Front Door" or "Water Leak".

### Fixed

- The building dashboard no longer crashes for residents with a valid key.
- "Start over" in the builder no longer throws an error.

### Security

- Phone numbers written as "(773)555-0100" or "7735550100" are now rejected in details.
- "Me too" counts once per browser session per record. Only a one-way hash of the session id is stored, and it cannot link one resident across records.
- Removed the unused `/api/submissions/similar` endpoint, which scanned all records.
- `.dev.vars` and `.env` are now ignored by git.

## 1.0.103 - 2026-03-15

### Changed

- Added a single primary action button in the home intro panel so residents can start the builder flow with one clear click target.
- Increased helper and metadata text contrast in builder step UI so small instructional text is easier to read.
- Added a visual QA checklist section to the PR template for CTA clarity, interaction-state checks, and mobile readability.
- Updated the implementation status document to mark the P0 UX clarity items as complete.

### Security

- Kept resident-key gating, private evidence defaults, and anti-doxxing safeguards unchanged while improving visual clarity and process checks.

## 1.0.102 - 2026-03-09

### Added

- Added an internal competitor battlecard with segment, buyer, strongest claim, weakest point, and approved copy-angle guidance.
- Added an external homepage copy-angle reference with short, neutral lines for public messaging.

### Changed

- Updated the home hero headline and helper text to align with the privacy-first positioning and shared-timeline framing.

### Security

- Kept private-evidence defaults and resident-only access expectations unchanged while clarifying public messaging boundaries.

## 1.0.101 - 2026-03-07

### Fixed

- Prevented disabled buttons from receiving hover lift/color styles so locked actions no longer look clickable.
- Kept disabled button contrast improvements while making interaction state clearer on gated actions such as “Copy this record link”.

### Security

- Reduced confusion around intentionally locked actions without changing access controls or evidence visibility behavior.

## 1.0.99 - 2026-03-07

### Changed

- Simplified the home intro so the primary action is immediately focused on selecting building and issue in the builder below.
- Shortened builder step titles to "1. Basics", "2. Dates", "3. Details", and "4. Save" for faster scanning.
- Reduced duplicate access-gate instructions on the building dashboard and converted the sidebar into a concise privacy explainer.
- Clarified submission access-gate helper copy to explain that a valid key can still fail if the link is incorrect or expired.
- Increased contrast for disabled and secondary button states to improve readability and action-state clarity.

### Security

- Kept resident-key gating and private evidence defaults unchanged while improving clarity around private-access behavior.

## 1.0.98 - 2026-03-04

### Changed

- Stopped propagating resident and steward keys through URL helpers and internal dashboard/submission links.
- Added middleware that migrates legacy `?key=` and `?stewardKey=` links into short-lived HttpOnly cookies, then redirects to clean URLs.
- Expanded write-endpoint rate limiting to enforce both IP and session/key dimensions in the shared API guard.
- Tightened date validation so impossible calendar dates are rejected instead of rolling over.
- Added soft safety warnings for likely names and accusation terms in optional free-text fields, while keeping hard blocks for contact info and unit hints.

### Security

- Reduced key leakage risk from copied links, referrers, and browser history by moving access credentials out of query strings.
- Improved abuse resistance by enforcing per-IP and per-session/key throttling on write endpoints.

## 1.0.97 - 2026-02-19

### Changed

- Simplified issue labels for lockout and missing-repair-date flows to reduce reading load for ESL users.
- Reworded selected English notice templates to reduce legal-heavy phrasing and keep “next normal step” language calm.
- Clarified builder step guidance by replacing internal jargon with plain-language wording.

### Security

- Kept private-evidence defaults and resident-key access behavior unchanged while improving copy clarity.

## 1.0.96 - 2026-02-19

### Changed

- Improved save-state guidance in the builder so residents see whether saving is blocked by missing basics or missing resident key.
- Added live helper feedback for locked copy-link action in the builder to make next steps clearer.
- Improved saved-record share block with a static privacy reminder and more consistent copy-button wording.
- Updated saved-record copy button success text to "Link copied" for clearer confirmation.

### Security

- Kept private access and evidence defaults unchanged while improving share-time safety prompts.

## 1.0.95 - 2026-02-19

### Changed

- Improved share-flow clarity by adding a visible helper when the copy-link button is locked until checklist checks are complete.
- Refined mobile step-navigation hint text to match the current layout.
- Tightened checklist instructions and default status copy on the saved-record page to reduce uncertainty before sharing.
- Added stable keys for 311 ticket rows on the saved-record details list.

### Security

- Kept resident-key access and private evidence behavior unchanged while improving link-sharing safeguards.

## 1.0.94 - 2026-02-19

### Changed

- Updated step-navigation helper copy on mobile and added explicit sharing-result microcopy in export selection to make outcomes clearer before sharing.
- Improved copy-link button feedback with disabled-state guidance and consistent checklist wording in both builder and saved-record views.
- Added stable list keys for timeline and detail rows on the saved-record page to prevent UI reconciliation glitches.

### Security

- Kept resident-key gating and private evidence defaults unchanged while reinforcing checklist prompts before link sharing.

## 1.0.93 - 2026-02-18

### Changed

- Fixed responsive issue-card layout conflicts so issue choices now render in two columns on tablet widths and one column on narrow phones for cleaner scanning.
- Simplified mobile step controls by removing sticky bottom behavior and keeping action buttons in normal flow to reduce jumpy placement.
- Added softer panel and issue-card elevation cues for clearer section boundaries on desktop and mobile without adding visual noise.

### Security

- Kept privacy defaults, resident-key gating, and evidence visibility behavior unchanged.

## 1.0.92 - 2026-02-18

### Changed

- Increased desktop content width and adjusted two-column notice-builder proportions so the primary workflow has more room while keeping preview context visible.
- Improved responsive spacing with larger desktop rhythm and token-driven gutters for a more balanced layout across screen sizes.
- Improved issue selection cards on small screens with two-column tablet behavior and tighter horizontal card layout for faster scanning.

### Security

- Kept privacy, key-gating, and evidence handling behavior unchanged while refining presentation-only styles.

## 1.0.91 - 2026-02-18

### Changed

- Refactored shared layout width tokens so page gutters, max content width, and responsive grid minimums are controlled from a single root variable set.
- Normalized responsive grid width thresholds across builder and dashboard sections to keep cards and controls consistent at each breakpoint.
- Removed duplicate page padding overrides from control styles so layout width behavior is defined in one place.

### Security

- Kept private-mode gating and data handling unchanged while reducing CSS duplication that could cause inconsistent UI states across screens.

## 1.0.90 - 2026-02-18

### Changed

- Reduced visual chrome across core screens by removing decorative page glows, flattening gradients, and lowering elevation effects on panels and cards.
- Shifted interactive cards to calmer border-and-background state changes instead of lift animations for a cleaner and steadier interface.

### Security

- Kept privacy and access behavior unchanged while simplifying visual styling, avoiding any new data collection or public exposure paths.

## 1.0.89 - 2026-02-17

### Changed

- Sunset two lower-value builder features from active resident workflow: disabled-only coming-soon building entries and notice issue types for security-deposit and lockout disputes.
- Kept notice flow focused on core maintenance issue categories used in MVP safety guidance.

### Security

- Reduced chance of residents selecting non-actionable paths by removing low-utility options that did not support the primary repair-notice workflow.

## 1.0.88 - 2026-02-17

### Changed

- Sunset the resident waitlist flow by removing the waitlist panel and `/api/waitlist` write path so the app stays focused on core issue logging and notice workflows.
- Removed docs MCP prototype server and maintenance MCP tool code from this repository to reduce non-resident feature surface.

### Fixed

- Updated audit-event tests and environment/docs references to align with the reduced feature set.

### Security

- Reduced write-endpoint exposure by removing the waitlist endpoint while preserving existing submission access control and rate-limit protections.

## 1.0.87 - 2026-02-16

### Changed

- Replaced page-level ad hoc URL assembly with shared navigation helpers for dashboard and submission links so resident/steward key propagation stays consistent across pages.

### Fixed

- Removed brittle source-string regression checks and replaced them with URL-behavior tests that verify key propagation outputs directly.

### Security

- Reduced risk of broken private-route access links by centralizing access-key query construction in one reusable helper path.

## 1.0.86 - 2026-02-16

### Changed

- Moved the preview privacy status strip next to save and copy-link actions so residents see privacy checks at the sharing moment.
- Reduced duplicate helper copy in the building dashboard records header to keep the instruction block shorter and easier to scan.

### Added

- Expanded waitlist route tests for malformed JSON payload handling and IP-header precedence behavior in rate limiting.

### Security

- Reinforced write-endpoint abuse protections by testing that `CF-Connecting-IP` remains authoritative and alternate headers do not bypass request limits.

## 1.0.85 - 2026-02-16

### Changed

- Collapsed the preview area until step 1 is complete so first-time residents can focus on one required action before seeing copy/save tools.
- Added an explicit step-1 completion button and gated “Next” guidance so forward prompts appear only after basics are selected.
- Refined waitlist focus behavior with a dedicated focused-flow cue and simplified confirmation copy.
- Updated the no-timeline issue label for clearer punctuation and scan readability.

### Security

- Reduced accidental sharing risk by delaying visibility of copy and save actions until the required building and issue selections are complete.

## 1.0.84 - 2026-02-16

### Changed

- Refreshed the home intro layout with soft gradient accents, clearer feature cards, and stronger visual grouping for the first screen.
- Improved intro card styling and spacing so key actions are easier to scan on desktop while keeping compact mobile behavior.

### Security

- Kept privacy-first onboarding reminders explicit and unchanged while improving readability and visual hierarchy.

## 1.0.83 - 2026-02-16

### Changed

- Increased contrast for secondary action buttons to improve readability and click clarity in the builder and dashboard flows.
- Added a clear lock note on disabled step tabs so residents can see that later steps unlock after step 1 is complete.

### Security

- Kept resident-safe defaults unchanged while improving clarity around locked progression states and private workflow boundaries.

## 1.0.82 - 2026-02-15

### Changed

- Simplified builder step-1 helper copy by removing duplicate resident-key guidance and keeping one concise save-time reminder.
- Updated waitlist toggle and confirmation language to use clearer, action-based labels for first-time users.
- Corrected punctuation in the no-timeline issue option label for cleaner scan readability.

### Security

- Kept privacy-first wording explicit in onboarding and waitlist flows without introducing any new personal-data fields or public evidence behavior.

## 1.0.81 - 2026-02-14

### Added

- Extended the shared request guard to include centralized audit behavior for write endpoints, including rejected requests from failed auth, validation, or rate-limit checks.
- Added regression coverage that verifies blocked write attempts produce rejected audit entries.

### Changed

- Updated write routes to use guard-provided audit success logging so route handlers do not duplicate audit plumbing.
- Completed the modernization-plan transition by moving active roadmap references to `docs/priority-feature-roadmap-2026-02.md`.

### Fixed

- Ensured audit logging is part of the single request-guard layer rather than partially implemented in route handlers.

### Security

- Improved observability consistency for abuse and access-denied write attempts without storing direct personal identifiers.

## 1.0.80 - 2026-02-14

### Added

- Added a shared API request guard that centralizes auth scope checks, request validation, and rate-limit enforcement for submission and waitlist endpoints.
- Added privacy-preserving audit event storage for all write operations (submission create, status update, report increment, waitlist create).
- Added route-level audit regression coverage to verify every write path records an audit event.

### Changed

- Refactored submission and waitlist write handlers to call domain-layer record builders instead of embedding creation/update logic in route files.
- Updated read endpoints to use the same request guard flow for resident key checks and building-scope enforcement.

### Security

- Reduced risk of handlers accidentally skipping core access and abuse checks by routing API protection through one guard entry point.
- Expanded consistent audit traces for mutable operations while avoiding direct personal identifier fields in event payloads.

## 1.0.79 - 2026-02-13

### Changed

- Access key forms on building and record gate screens now use password-style fields with autocomplete disabled.
- Builder save confirmation now tells residents to open the link and then enter a building key.
- Cleaned gate-screen markup spacing after copy updates for clearer maintenance and review.

### Security

- Reduced shoulder-surfing and accidental key capture risk by masking key entry on gate forms.

## 1.0.78 - 2026-02-13

### Changed

- Submission creation now returns a permalink without embedding the resident key in the URL query string.
- Builder step 1 now explains early that a resident key is needed later only when saving a shared record.
- Access gate screens now direct residents to paste keys in the form instead of showing query-string key examples.

### Security

- Reduced accidental key leakage risk from copied permalinks and example URLs shown on gate screens.

## 1.0.77 - 2026-02-12

### Changed

- Updated core runtime dependencies to current patch/minor releases for Astro, Wrangler, Base UI, and React type support.
- Refreshed lockfile metadata to match the updated dependency graph used for local and CI installs.

### Security

- Keeps framework and tooling components on currently supported versions to reduce exposure to known issues fixed in newer releases.

## 1.0.76 - 2026-02-12

### Added

- Added shared navigation query helpers and tests to keep resident/steward key propagation consistent across dashboard links.
- Added regression tests for public-readonly small-count suppression formatting behavior.
- Added evidence warning copy tests to enforce required metadata safety terms.

### Changed

- Building dashboard now uses shared query helper utilities for link suffix and filter URL construction.
- Marked near-term TODO engineering and safety UX items complete now that related tests and helpers are in place.

### Security

- Reinforced anti-deanonymization safeguards with explicit regression checks for suppressed small counts.
- Reinforced evidence safety warning consistency with required-term assertions in tests.

## 1.0.75 - 2026-02-12

### Added

- Added a docs-only MCP prototype server with read-only `resources/list` and `resources/read` methods for allowlisted policy and skills files.
- Added maintenance MCP tool functions for `run_access_audit` and `validate_notice_copy` with deny-by-default behavior and warning-code outputs.
- Added tests for docs allowlist resource access and maintenance tool behavior.
- Added `npm run check:mcp-allowlist` to verify that the docs MCP allowlist stays in approved repo paths and points to existing files.
- Added documentation for running and validating the MCP prototype server.

### Security

- MCP docs access is now constrained to a fixed allowlist and rejects non-allowlisted resources.
- Maintenance audit helpers now return aggregate findings only and avoid raw private content output.

## 1.0.74 - 2026-02-12

### Added

- Added a copy-lint helper for very simple English notice text and tests that check simple templates for blocked idioms or pushy phrases.
- Added waitlist route and waitlist validation test coverage for payload errors, rate limits, and unit-hint rejection.
- Added request-key propagation tests for query and header key paths used across dashboard and submission flows.

### Changed

- Submission record page now buckets report counts using privacy-safe formatting and gates link copying behind completed share checks.
- Notice builder facts step now shows a unified evidence safety warning sentence before evidence notes.
- Evidence safety checklist wording now uses explicit "ID documents" language.

### Security

- Share flow now requires checklist confirmation before copy-link actions on the submission page.
- Small report counts on submission summaries now follow the same suppression pattern used elsewhere.

## 1.0.73 - 2026-02-11

### Changed

- Increased default text sizing, line spacing, and layout width constraints to make screens easier to read.
- Reworded key builder labels and helper copy so steps read like plain instructions instead of shorthand.
- Updated issue, summary, and notice preview typography to prioritize human readability over code-like presentation.

### Security

- Privacy reminders remain explicit while improving readability so residents can understand sharing cautions faster.

## 1.0.72 - 2026-02-11

### Added

- Preview now shows a privacy status strip to flag contact details and unit hints before sharing.
- Submission record page now includes a local “Before you share” checklist for names, unit numbers, and contact details.

### Changed

- Step 1 now keeps required choices first and moves location/stage into an optional setup section.
- Notice builder now shows explicit mobile Previous/Next step controls in addition to swipe.
- Dashboard copy now uses “records” language and explains that small counts are hidden for privacy.
- Stage and export audience cards now include helper descriptions for easier decisions.
- Reset action is now a tertiary clear action with confirmation to reduce accidental data loss.

### Security

- Early resident-key reminders now appear before save actions to reduce accidental unsaved private workflows.
- Privacy safety messaging is more consistent at preview and sharing points.

## 1.0.71 - 2026-02-10

### Changed

- Build config now accepts inferred deploy URLs (`CF_PAGES_URL`, `DEPLOY_PRIME_URL`, or `URL`) when `SITE_URL` is not set.

### Fixed

- Production builds no longer fail immediately when `SITE_URL` is missing in CI environments.

### Security

- Canonical and sitemap host warnings remain explicit when no site URL is available.

## 1.0.70 - 2026-02-10

### Added

- Notice builder now shows an **Open waitlist** jump link.
- Mobile step navigation now includes a hint to swipe and view all steps.

### Changed

- Access-gated building and submission pages now include an inline building key form.
- Residents can continue from gate screens without manually editing URL query text.

### Security

- Key gate screens keep the warning not to share resident keys in public channels.

## 1.0.69 - 2026-02-10

### Added

- Integration test coverage for steward status updates using header-based key auth.

### Changed

- Building dashboard no longer injects the steward key into inline page configuration.
- Steward controls now include a reminder to set issue status only after residents confirm the fix.

### Security

- Steward status updates now send `STEWARD_KEY` in the `x-steward-key` header instead of a URL query parameter.

## 1.0.68 - 2026-02-10

### Added

- Save-to-ledger now includes an inline building key field so residents can save without editing the URL manually.

### Changed

- Resident dashboard report counts now bucket values below 3 as `<3` to reduce small-count identity leakage.
- Waitlist invite downloads now use a neutral filename that does not include the building address.

## 1.0.67 - 2026-02-09

### Changed

- Combined the home intro and quick steps into one compact panel so the notice builder appears earlier on phones.
- Above-the-fold mobile content now uses short step chips to reduce vertical scrolling before the first form action.

## 1.0.66 - 2026-02-09

### Changed

- Phone layouts now use one-column issue and summary grids at small widths for easier reading and tapping.

### Fixed

- Removed forced text-size adjustment so mobile browsers can render readable default text sizing.

## 1.0.65 - 2026-02-09

### Added

- Viewport metadata now enables edge-to-edge rendering on mobile browsers.

### Changed

- Added safe-area support and dynamic viewport height handling to improve layout stability on iOS and Android.
- Sticky mobile step controls now clear bottom system bars by using safe-area bottom spacing.

## 1.0.64 - 2026-02-09

### Fixed

- Astro config no longer defaults `site` to `https://example.com`, preventing wrong canonical and OG origins when `SITE_URL` is unset.

### Security

- Production startup now fails fast if `SITE_URL` is missing so deployments cannot publish foreign canonical domains.

## 1.0.63 - 2026-02-09

### Added

- Shared SEO head component with canonical and social metadata support for page templates.
- Sitemap integration with filtering that excludes private resident routes.

### Changed

- Home page now includes static crawlable overview content before the interactive builder.

### Security

- Private building and submission pages now return noindex robots directives.

## 1.0.62 - 2026-02-07

### Changed

- Removed the extra intro panel to reduce repeated guidance text.
- Shortened quick-start, guided-action, and helper copy across the notice flow.
- Simplified top hero labels to keep focus on core actions.

## 1.0.61 - 2026-02-07

### Added

- One-click "Finish setup fast" action to jump from basics to preview with safe defaults.
- Basics checklist in step 1 so users can see required progress at a glance.

### Changed

- Very simple English now starts enabled by default to reduce setup decisions.
- Step 1 guidance now groups actions to reduce scan time.

## 1.0.60 - 2026-02-07

### Added

- Quick-start presets for first notice, follow-up, and final reminder to reduce setup effort.
- Guided "Next easiest step" action in step 1 to keep users moving through the flow.

### Changed

- Step 1 now includes clearer quick-start helper text and card styling for faster scanning.

## 1.0.59 - 2026-02-06

### Changed

- Upgraded core stack versions to Astro 5, Cloudflare adapter 12, React 19, TypeScript 5.9, and Wrangler 4.
- Updated React type packages to 19.x to match the runtime upgrade.

## 1.0.58 - 2026-02-04

### Changed

- Notice builder flow now confirms dates before optional facts and moves record/next steps into a dedicated section.

## 1.0.57 - 2026-02-04

### Changed

- Mobile layout now uses full-width actions, larger inputs, and clearer card spacing.

## 1.0.56 - 2026-02-04

### Changed

- Notice builder now locks later steps until basics are complete for a clearer flow.

## 1.0.55 - 2026-02-04

### Changed

- Simplified notice builder and waitlist copy to be shorter and more direct.

## 1.0.54 - 2026-02-04

### Changed

- Home page now highlights the quick steps, adds clear start actions, and stacks panels on mobile.

## 1.0.53 - 2026-02-04

### Changed

- Mobile view uses lighter panels, a scrollable step row, and a two-column issue grid to reduce scrolling.

## 1.0.52 - 2026-02-04

### Changed

- Mobile layouts now stack action buttons, widen tap targets, and tighten card spacing for easier phone use.

## 1.0.51 - 2026-02-04

### Changed

- Dashboard sidebar panels now use card styling for clearer filters and notes.

## 1.0.50 - 2026-02-04

### Changed

- Notice builder step header now shows a shorter privacy reminder and removes the quick-start cards to reduce visual clutter.

## 1.0.49 - 2026-02-04

### Changed

- Notice stage selection now uses clear card choices with a default-first hint.

## 1.0.48 - 2026-02-04

### Changed

- Notice builder removes organizer setup, similar issue prompts, 311 call details, plan goal prompts, and the Continuum contact panel to keep the flow focused.

## 1.0.47 - 2026-02-04

### Changed

- Notice builder steps are grouped into smaller sections to reduce overload.

## 1.0.46 - 2026-02-04

### Changed

- Waitlist steps are broken into a short sequence to reduce overload.

## 1.0.45 - 2026-02-04

### Changed

- Waitlist signup now uses progressive disclosure and only shows the invite text after saving.

## 1.0.44 - 2026-02-04

### Changed

- Waitlist signup no longer asks for a city to keep the form minimal.

## 1.0.43 - 2026-02-04

### Changed

- Notice builder steps now label required vs optional and add plain guidance for each step.

## 1.0.42 - 2026-02-04

### Changed

- Notice builder header no longer includes the tool-fit helper line to reduce clutter.

## 1.0.41 - 2026-02-04

### Changed

- Notice builder header now includes a compact tool-fit line to reduce quick-guide clutter.

## 1.0.40 - 2026-02-04

### Changed

- Tablet layout now stacks the main panels and tightens grid sizing for easier scanning.

## 1.0.39 - 2026-02-04

### Added

- Clearer privacy helper styling inside the disclosure card.

### Changed

- Privacy basics now use progressive disclosure to reduce early clutter.
- Mobile view hides extra hero tags and stacks progress details more cleanly.

## 1.0.38 - 2026-02-04

### Added

- Visual quick-guide icons and a progress pill in the notice builder header.

### Changed

- Organizer setup now uses progressive disclosure to reduce early load.
- Mobile layout stacks quick-guide cards and step metadata more cleanly.

## 1.0.37 - 2026-02-04

### Added

- Progress percent and “now/next” labels in the notice builder header.

### Changed

- Quick guide cards now group privacy basics and setup tasks more clearly.
- Hero tags remind users to share only with neighbors.

## 1.0.36 - 2026-02-04

### Added

- Step progress bar in the notice builder header.

### Changed

- Quick guide now uses a scannable card layout with clearer privacy notes.
- Hero tag row highlights private evidence handling.
- Calendar action label now reads as a reminder.

## 1.0.35 - 2026-02-02

### Added

- Inline notice stage helper text for first-time clarity.

### Changed

- Timeline and export panels now unlock after step 1 to reduce early overload.
- Sharing checklist now labels organizer-only setup tasks more clearly.
- Ledger save panel clarifies how to get a building key.
- Contact panel shows only for Continuum buildings.

## 1.0.34 - 2026-02-01

### Added

- Quick fact tags for common issue details to keep entries short.

### Changed

- Quick guide now includes a short “before sharing” checklist.
- Evidence safety checklist now reminds residents to remove location data when possible.
- Timeline steps now explain why a step is unlocked.

## 1.0.33 - 2026-01-30

### Changed

- Notice builder step labels now use action wording and add clearer plan/export helper copy.
- Access-gated pages add a more scannable key checklist and a reminder to verify links.
- Submission summary view reinforces the privacy review reminder.

## 1.0.32 - 2026-01-24

### Changed

- Notice builder emphasis now improves contrast and surfaces privacy reminders more clearly.
- Timeline, waitlist, and contact panels add clearer spacing and optional-field styling for readability.
- Footer safety reminder now has stronger contrast.

## 1.0.31 - 2026-01-24

### Changed

- Issue detail helpers now remind residents to keep short factual notes and avoid names or unit numbers.
- Evidence notes now restate that uploads are private by default.

## 1.0.30 - 2026-01-24

### Added

- Share readiness checklist and setup status callout before sharing with neighbors.

## 1.0.29 - 2026-01-24

### Added

- Waitlist inputs now enforce length limits and accessibility hints.

### Changed

- Notice builder inputs align with character limits and use simpler helper copy.
- 311 guidance and dashboard/submission copy now use shorter, clearer sentences.
- Home page metadata now matches Building Ledger branding.

## 1.0.28 - 2026-01-24

### Added

- Character limit guidance for issue detail fields to keep entries short.
- Export summary formatting snapshot coverage.

### Changed

- Export summary assembly now runs through a shared helper.

## 1.0.27 - 2026-01-24

### Changed

- Notice builder intro copy now emphasizes the first steps and shorter safety guidance.
- Access-gated pages add shorter instructions, example key placement, and a key-sharing warning.

## 1.0.26 - 2026-01-24

### Changed

- Notice builder now shows a privacy reminder near the step header.
- Access-gated pages add clearer next-step guidance and privacy context.

## 1.0.25 - 2026-01-24

### Changed

- Notice builder now highlights readiness status, clarifies the quick-start checklist, and aligns header copy with Building Ledger branding.
- Dashboard and submission access states now show step-by-step key instructions and clearer privacy notes.

## 1.0.24 - 2026-01-24

### Changed

- Submission summary warning now asks residents to review for names or unit numbers.

## 1.0.23 - 2026-01-24

### Changed

- Notice builder quick start now highlights the first step and adds a safety reminder.
- Building dashboard clarifies filter behavior and makes “Me too” the primary action.
- Submission details use a clearer list layout and restate the privacy reminder.

## 1.0.22 - 2026-01-24

### Added

- Skip-to-content links and a return link to the building dashboard for quicker navigation.

### Changed

- Step flow shows progress, disables forward actions until basics are set, and surfaces live status messages.

### Fixed

- Dashboard and similar-issue links now keep access keys, filters can be cleared, and empty dates show as “Not listed”.

## 1.0.21 - 2026-01-24

### Added

- Base UI primitives re-exported from `src/components/ui`.

### Changed

- Components now import Base UI primitives from shared UI index.

## 1.0.20 - 2026-01-24

### Added

- Evidence safety checklist before the evidence note field.
- Validation helper unit tests and sensitive-content coverage for evidence notes.

### Changed

- Building options now derive from configured building keys when available.
- Export summary now includes an issue status selector (open/resolved/archived).

### Fixed

- Management exports no longer list evidence notes when evidence is excluded.

### Security

- Evidence warnings now appear immediately before evidence notes.

## 1.0.19 - 2026-01-24

### Added

- Per-building access keys via `BUILDING_KEYS_JSON`.

### Changed

- Resident routes now require a valid building key for viewing and report-count updates.
- Notice templates no longer include unit or personal-name placeholders.

### Fixed

- Validation now blocks phone numbers, emails, and unit hints in saved fields.

### Security

- Submission permalinks now include the building key when saved from a keyed session.
