![Show Your Work logo](docs/logo.png)

# Show Your Work

**Practice spotting student misconceptions before you're in front of a class.**

**[Try it live](https://show-your-work-app.vercel.app)** (choose "Try one, no account" to meet a student right away; score reports need a free account)

An AI "student" hands in work with one believable, deliberate mistake. A teacher has to find it, name it, and write back the way they would to a real student. It's a flight simulator for teaching.

Most AI tutors give students answers. This flips it: the AI is the student, and the human is the teacher.

![The front page: a paper school, globe, flask and books standing on paper hills under the headline "This student is wrong on purpose"](docs/home.png)

![Demo: a slider uncovers the mistake in Jordan's calculus. Telling Jordan the answer makes the mistake come back a week later. Asking a guiding question makes the idea stick.](docs/demo.gif)

![The practice screen: a student's handwritten calculus work next to a list of possible misconceptions](docs/practice.png)

![A live round: the results on the big screen, and one person's phone next to it](docs/live.png)

![A score report: how far the teacher has come, the units to work on and the misconceptions to review](docs/report.png)

![How each AI question is checked: AI writes the work and the key, a second check works without the key, and the question is saved only if they agree](docs/check.png)

![Whole-class mode: five students answer the same question, and two are picked as sharing a wrong idea](docs/class.png)

![The notebook, open to a misconception with the right idea and the feedback that worked](docs/notebook.png)

## What makes it different

- **You're the teacher.** Students make believable mistakes and you work out why. Some make no mistake at all.
- **Live round.** One big screen, and everyone answers on their phone. Good for a staff meeting or teacher training.
- **Warm up in 60 seconds.** [Read a wrong line and pick the idea behind it](https://show-your-work-app.vercel.app/warm-up), as many as you can. No account needed.
- **See if it stuck.** Skip ahead one week and the student tries a new question on the same idea. If you only gave them the answer, the mistake comes back.
- **The answer key is checked.** AI writes each question with its key, then a second check solves it without seeing the key. If they don't agree, it's thrown out. [See how it works](https://show-your-work-app.vercel.app/how-it-works).
- **Bring your own lesson.** Paste a question you're about to teach, and a made-up student gets it wrong before your class does.
- **Take it to your real class.** Print the students you've helped as a "find the mistake" worksheet with an answer key.
- **Look up the mistakes to expect.** [Search what students often get wrong](https://show-your-work-app.vercel.app/mistakes) in every unit of 48 courses before you teach one.
- **Easy to read.** One button turns every student's handwriting into clear print.
- **Talk out loud.** Say your feedback into the microphone, and the student answers out loud.
- **Teach a whole class.** Find which of five students share one wrong idea, then see how each one takes your message.
- **One student a day.** Every teacher gets the same one, then sees [what everyone picked](https://show-your-work-app.vercel.app/today).
- **Practice with colleagues.** Send any starter student to another teacher with a link. They can help them without an account.
- **Get it by email.** Send yourself any session report, or the whole score report.
- **See yourself improve.** The score report ([see a sample](https://show-your-work-app.vercel.app/sample-report)) compares your first students with your latest ones.

## The problem

New teachers often meet common misconceptions for the first time while standing in front of a class. Noticing *what* a student misunderstands, and answering without giving it away, takes practice that's hard to get safely.

It matters, too. In a 2013 study of 181 middle school science teachers and 9,556 students, students gained much more on questions with a popular wrong answer when their teacher could name that wrong answer, and not only the right one ([Sadler and Sonnert explain it here](https://www.aft.org/node/11050)). That study didn't test this app. It's the reason the app exists.

## How a round works

1. **Pick a course and unit.** There are 48: math, science, and reading and writing for grades 3 to 8, Algebra 1, and all 42 AP courses.
2. **Find the line** where the student's thinking goes wrong, or say there's no mistake.
3. **Name the misconception**, from a list or in your own words.
4. **Write feedback.** You get coaching, and the student replies in character. Good feedback gets them unstuck, and vague feedback leaves them confused.
5. **Keep talking if you want.** Send the student up to six more messages. This is for practice and doesn't change your score.

**Stuck?** A hint rules out some of the lines that are fine. It doesn't lower your score, but your report notes it. **Question looks wrong?** Report it and you won't see it again. Once three teachers with accounts report the same question, nobody sees it.

After five students you get a printable report. The Score report page tracks your strengths, badges and what to work on next, with one click to practice your weakest unit.

## How scoring works

**Your diagnosis is scored against a known answer key. AI only coaches the feedback.**

| Part | Points | Scored by |
|---|---|---|
| Wrong line | 35 | Answer key |
| Misconception | 35 | Answer key (AI only checks whether your own wording means the same thing) |
| Feedback | 30 | AI, against four fixed yes/no criteria: lets the student do the thinking, points to the right step, asks a guiding question, encouraging tone |

**How new questions are checked:** each question is written together with its answer key. A second AI call then solves it *without seeing the key*. The question is saved only if both agree on the line and the misconception. The starter questions get a check too: just before one is first shown, a fast model rechecks its answer key. This takes about a third of a second and never more than two. If it disagrees, a second model gives its opinion, and the question is dropped only if both say the key is wrong. The result is saved, so each one is rechecked only once.

The 284 starter questions were written with AI ahead of time and cover all 48 courses: 14 to 18 each for AP Calculus AB, Biology, US History and Computer Science A, and 5 for every other course, enough for a full round. After those, AI writes new ones.

**Weak spots:** every missed misconception is kept on a list until the teacher solves a problem with that same idea. "Fix my mistakes" mixes them into one session, using a new problem where it can and the original one if not. "New questions made for you" has AI write three students aimed at the teacher's lowest units.

**Made for every teacher:** all the main pages work with only a keyboard, on screens as narrow as 320 pixels, and in Windows high contrast mode. Students' handwriting can switch to print, and their work can be read out loud. Animations turn off for anyone whose computer asks for less motion. If the internet drops while a teacher is sending a message, or they refresh the page by accident, the message is still there.

**Guests and free accounts:** guests can practice with every starter question, with coaching and student replies. Questions written by AI, and score reports, come with a free account. The limit is in `src/lib/access.ts` and is enforced on the server.

**When the AI is busy:** a small rule-based coach checks the same four goals (does it name the right line, ask a question, sound kind and leave the fix to the student?), and the student still answers. The page says when this happens.

**Improving feedback:** after the coaching, a teacher can rewrite their feedback up to two times. A better version replaces the old one, the student answers it, and the report shows both.

**Whole class:** five students answer the same question. The teacher finds the ones who share a wrong idea, names it and writes one message for all of them. Then each student reacts, including anyone the message missed and anyone who shouldn't have gotten it. Those reactions follow fixed rules and don't use AI. Sorting the students is worth 35 points and is checked against a saved key, with the same 35 for the misconception and 30 for the message. There are 68 ready-made classes covering all 48 courses, and AI can write new ones for any course. A second AI check sorts the students without seeing the key, and the class is saved only if both agree.

**My lesson:** a teacher pastes a question from their own lesson and picks the course and unit. AI answers it as a student with one real misconception, and it goes through the same second check. "Send another student" brings one with a different idea. These questions are only ever shown to the teacher who wrote them, and they're deleted with the account.

**Today's student:** everyone gets the same starter student each day, starting at midnight Eastern. After answering, a teacher sees which lines other teachers picked. It shows counts, never names, and only once three have answered.

**Talking out loud:** the microphone and the student's voice both come from the browser, so they cost nothing. The browser turns speech into text (Chrome uses Google's service for this), and only the text reaches this app. Firefox doesn't have speech to text, so the button is hidden there.

**My notebook:** every misconception a teacher has met gets a page, with the student's line, what's right and the feedback that worked best. It prints as a plain list.

**Class worksheet:** a teacher picks students they've already helped and prints their work as a "find the mistake" sheet for a real class. The answer key prints on its own page.

**Grand score report:** a teacher can share a code so another account can add their scores to one combined report. It shows names and scores, never what anyone wrote. Either side can end it.

**How it adapts:** misconceptions and units you miss are weighted to come back more often, with some review mixed in. Difficulty rises from clear mistakes, to subtle ones, to right answers with wrong reasoning, to work with no mistake at all. The logic is in [`src/lib/adaptive.ts`](src/lib/adaptive.ts).

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.9 or newer. No accounts or keys are required to start.

```bash
git clone https://github.com/APullela/show-your-work.git   # or your fork
cd show-your-work
npm install
npm run dev
```

Open http://localhost:3000. With no settings, the app uses a built-in local database and the starter questions, so every course works right away.

To turn on coaching, student replies and newly written questions for every course:

```bash
cp .env.example .env.local
```

Then add **one** key: `GROQ_API_KEY` from [Groq](https://console.groq.com/keys) (free plan, about 100 requests a day per model) or `ANTHROPIC_API_KEY` from the [Claude Console](https://platform.claude.com) (paid). Never commit `.env.local`. It's already in `.gitignore`.

| Command | What it does |
|---|---|
| `npm run dev` | Start the app |
| `npm test` | Test the scoring, adaptive logic and answer keys |
| `npm run lint` | Check the code |
| `npm run logo` | Put `brand/logo.png` everywhere: the 3D logo, the browser tab, the phone icon and the link preview |
| `npm run build` | Production build (also sets up the database if `DATABASE_URL` is set) |

## Working on a fork

1. Click **Fork** on GitHub, then clone your fork with the steps above.
2. Make a branch: `git switch -c my-change`
3. Run `npm test` and `npm run lint`, then push and open a pull request.

Each person uses their own keys and local database, so nothing secret needs to be shared.

Where things are:

- `data/`: courses, misconception lists, starter questions and whole-class sets
- `src/lib/ai/prompts.ts`: every AI prompt
- `src/lib/practice.ts`: the main flow
- `src/components/`: the interface

## Deploy

Import the repo in Vercel, connect a Postgres database (which sets `DATABASE_URL`), and add `BETTER_AUTH_SECRET` plus `GROQ_API_KEY` or `ANTHROPIC_API_KEY`. Tables and starter questions are created during the build. To turn on confirmation codes and password resets, also add `EMAIL_USER` and `EMAIL_APP_PASSWORD` (see `.env.example`).

## Security

- Login uses [Better Auth](https://better-auth.com), with Argon2 password hashing, httpOnly cookies and rate-limited sign-in.
- Answer keys stay on the server until an answer is submitted.
- Every query for a teacher's work is limited to the signed-in teacher. The two exceptions are the admin page, and scores a teacher chose to share with a code.
- `/admin` lists every registered account with its scores and progress. It opens only for emails in `ADMIN_EMAILS` (or `EMAIL_USER` if that's empty) that have been confirmed with a code. Everyone else gets "page not found". It never loads passwords, feedback or chats.
- Daily caps on AI requests, per person and overall, limit spending.

## Built with

Next.js, React, Tailwind CSS, Motion, Better Auth, Drizzle, Postgres, and either Groq (open models) or the Claude API.

## Data

Course and unit titles come from College Board's public AP course pages. The summaries, misconceptions, questions and students are original and fictional. AP® is a trademark of the College Board, which isn't affiliated with this project.

## Credits

The full list of people, AI models, fonts and software is on the app's Credits page (`/credits`) and in [this PDF](public/show-your-work-credits.pdf). After editing the page, start the app and run `npm run credits:pdf`.
