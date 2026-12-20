# Changelog

Each change is one commit, so any of them can be undone without touching the rest (`git log --oneline` shows the commits, `git revert <commit>` undoes one).

- **Whole classes written by AI,** for any of the 42 courses, aimed at weak units. Each one is saved only if a second check sorts the students the same way. They come with a free account.
- **16 more handwritten classes,** 36 in total, so every course with classes has 2 or 3. The page now has one card per course.
- **Floating navbar.** One full-width pill with even spacing. It stays put while pages change, and a tab lights up the moment it's clicked.
- **Even spacing on the front page,** with the 3D paper next to its list.
- **Faster 3D logo.** One turn takes 5 seconds instead of 16.
- **Smoother pages.** The rolling pencil no longer makes the whole page restyle.
- **Faster pencil.** The cursor rolls about twice a second.
- **Cleaner navbar.** One pill holds all the tabs, and Wrong on Purpose is now the tab for the front page.
- **One navbar on every page,** which stays at the top while scrolling.
- **New logo in 3D.** The stack of books turns slowly and can be grabbed and spun. To change it, replace `brand/logo.png` and run `npm run logo`.
- **Glossy yellow buttons** for Start practicing, the slider grip, guest practice and the credits download.
- **Rolling pencil.** The cursor turns slowly around its own length while the lead stays on the same spot.
- **Admin page.** `/admin` shows every registered account and its progress, for the admin's confirmed email only. Resetting a password by code now also logs out every other device.
- **Guests get the starter questions.** The ones AI writes, and "New questions made for you", come with a free account. Checked on the server. Coaching still works for guests.
- **Comeback badge** for fixing 5 mistakes, and the session report says how many were fixed.
- **8 more whole classes,** in physics, environmental science, human geography, world history, government, precalculus, English and Spanish. 20 in total.
- **Fewer AI requests.** When the feedback is good, one request writes both the coaching and the student's reply, so the free AI limit lasts longer.
- **Weak spots.** A new tab with two parts. Fix my mistakes brings back the misconceptions a teacher missed until they solve them. New questions made for you has AI write 3 students aimed at their lowest units.
- **A fully correct student in every course.** 36 new starter questions where nothing is wrong, so teachers don't see errors that aren't there.
- **Smoother front page.** The slider follows the pointer exactly, the 3D paper moved up, and the strip of mistakes is slower and near the bottom.
- **More pop.** Chunky buttons, sticker-style cards, doodles around the front page headline and a moving strip of real student mistakes.
- **Email codes.** A 6-digit code confirms a new account's email, and "Forgot password?" sends a code to choose a new one. Both need `EMAIL_USER` and `EMAIL_APP_PASSWORD`, and stay hidden without them.
- **Grand score report.** One account shares a code, another account adds it, and the scores are combined. Only names and scores are shared, and sharing can be stopped at any time.
- **Improve my message.** Whole-class messages can be rewritten after the coaching too.
- **Reads the room badge,** for sorting three whole classes.
- **Your account page.** Teachers can see what's kept about them and delete their account with everything in it.
- **Confused students stay confused.** A student who still needs help no longer sees the answer key, so they can't give the answer away.
- **Easier to read.** Dimmed lines on the practice page have more contrast, and every page passes an automatic accessibility check.
- **Front page section for whole classes.**
- **Backup coach.** When the AI is busy or out of free requests, simple rules check the same four goals and the student still answers. The page says when this happens.
- **Gentler coaching.** Clearer instructions for the AI coach, so it credits short feedback fairly and stays kind.
- **Whole class.** Five students answer the same question, and the teacher finds the ones who share a misunderstanding. 12 sets across 8 courses, in `data/class-sets.json`.
- **Improve my feedback.** After the coaching, a teacher can rewrite their feedback up to two times. A better version replaces the old one, the student answers it, and the report shows both.
- **Starter questions checked ahead of time.** `npm run check:questions` has AI check every starter question's answer key. Results are in `data/seed-checks.json`.
- **Quick recheck.** Any question that hasn't been checked yet is rechecked before it's shown, in under 2 seconds.
