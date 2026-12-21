![Show Your Work logo](docs/logo.png)

# Show Your Work

Practice finding what a student got wrong, and what to say about it, before you have a real class.

**[Try it here](https://show-your-work-app.vercel.app).** Click "Try one, no account" to meet a student right away. You need a free account to save a score report.

![A recording of the app. Jordan's calculus has one wrong line, then Lucia gets a biology question wrong and fixes it after a good question from the teacher.](docs/demo.gif)

An AI student turns in homework with one wrong line in it. You find the line, name the mix-up, and write back like you would to a real kid. Then the student answers you. If you asked a good question, they figure it out. If you just said "wrong," they stay stuck.

Most AI tools for school give students answers. Here the AI plays the student and you do the teaching.

## Why we need this

New teachers usually see a common mistake for the first time while standing in front of a class. They have a few seconds to work out what the kid was thinking and say something useful. There aren't many places to practice that.

It matters too. A 2013 study looked at 181 middle school science teachers and 9,556 students. On questions with a popular wrong answer, students learned a lot more when their teacher knew what that wrong answer was. [The authors explain it here](https://www.aft.org/node/11050). The study didn't test this app. It's the reason the app exists.

## How a round goes

You pick a course and a unit. There are 48 courses, from third grade math up to all 42 AP classes.

A student shows up with their work. You click the line where it goes wrong, or say there's no mistake, because some students get everything right. Then you pick the misconception from a list or type it in your own words, and write your message.

You get coaching on the message and the student writes back. You can fix your message up to two times, and the score can only go up. You can also keep chatting, up to six more messages.

Then skip ahead a week. The student tries a new question on the same idea. If you gave them the answer, the mistake comes back.

After five students you get a report.

![The practice screen, with a student's handwritten calculus next to a list of possible mix-ups](docs/practice.png)

## Everything in the app

**The front page.** Drag the slider to find Jordan's mistake. Pick a reply or type your own and see what happens a week later. There's a small class game, a sample notebook, and a pile of real wrong ideas you can throw around or crumple.

**Help while you work.** Get a hint. Turn the handwriting into clear print. Have the work read out loud. Say your message into the mic, or start from a ready opening line. If a question looks wrong, report it.

**Today's student.** Every teacher gets the same one each day. After you answer, you see which lines other teachers picked. It shows counts and never names.

**Whole class.** Five students answer one question. You find the ones who share a wrong idea and write one message for all of them, and each student reacts. There are 68 classes ready to go, and AI can write more.

**My lesson.** Paste a question you're about to teach. AI answers it like a student who has it wrong, so you see the mistake before your class makes it.

**Weak spots.** The mistakes you miss come back. AI also writes new questions for your lowest units.

**Live round.** Put one student on the big screen. Everyone joins on their phone with a QR code or a short code and taps the line they think is wrong. It works well for a staff meeting.

**Warm-up.** Read a wrong line and pick the idea behind it. Do as many as you can in 60 seconds, or do 10 with no clock.

**Score report.** It shows your average, your streak, your best and worst units, your attendance, your badges and how you give feedback. It also compares your first students with your latest ones. You can print it, save it as a PDF or email it to yourself.

**Grand score report.** Share a code and put more than one teacher's scores in one report. It shows names and scores and never what anyone wrote. Either person can end it.

**Notebook.** Every wrong idea you meet gets a page with the student's line, what's right, and the best thing you said.

**Worksheet.** Print the students you've helped as a "find the mistake" sheet for your real class. The answer key prints on its own page.

**Mistakes to expect.** Look up what kids usually get wrong in a unit before you teach it.

**Send a student.** Copy a link so a coworker can help the same student. They don't need an account.

**Your account.** Confirm your email with a code, reset your password, or delete the account and everything in it. Guests can use all the starter questions, and their practice comes along if they sign up later.

**Small touches.** You can mark papers in red, purple or green from the account menu, since some teachers skip red pen. Press a line's number or a choice's letter instead of clicking. Your message shows up on the student's paper signed with your initials, and a gold star sticks on when it meets every goal. The week-later quiz is a scratch-off card. A small pile of papers shows how far along you are in a set. Math and physics students hand in graph paper, and the other sciences use green engineering paper. When you pick a unit, each AP unit shows its share of the exam. Your session score gets circled in red pen, your practice log is a page from a grade book, and the daily students hang on a clothesline.

![A live round, with results on the big screen and one person's phone next to it](docs/live.png)

![A score report with units to work on and mix-ups to review](docs/report.png)

![Whole class mode, where five students answer the same question](docs/class.png)

![The notebook, open to one wrong idea](docs/notebook.png)

## How scoring works

You can get 100 points on each student.

| Part | Points | Who scores it |
|---|---|---|
| The wrong line | 35 | The answer key |
| The misconception | 35 | The answer key. If you use your own words, AI checks that they mean the same thing. |
| Your message | 30 | AI, with four yes or no goals |

The answer key is saved before you see the question. The AI part only looks at your message. The four goals are letting the student do the thinking, pointing to the right step, asking a guiding question and being kind about it.

A hint doesn't lower your score, but your report says you used one.

## Can you trust the questions?

AI makes mistakes too. So when it writes a question, a second AI call solves it without seeing the key. If the two don't agree on the line and the misconception, the question gets thrown out.

![One question that passes the check](docs/check.png)

The 284 starter questions were written with AI ahead of time. Each one gets a quick check the first time someone opens it. That takes about a third of a second and never more than two. If the check disagrees, a second model looks too, and the question is dropped only if both say the key is wrong.

If three teachers with accounts report the same question, nobody sees it again.

## How it picks your next student

Units and misconceptions you miss come back more often, with some review mixed in. The mistakes get harder to see as you get better. Later on, some students have the right answer for the wrong reason, and some have no mistake at all. The code for this is in [`src/lib/adaptive.ts`](src/lib/adaptive.ts).

## When the AI is busy

The app still works. A small set of rules checks the same four goals, the student still answers, and the page tells you this happened. If your internet drops or you refresh by accident, the message you were writing is still there.

## Who can use it

The main pages work with only a keyboard, on screens as small as 320 pixels, and in Windows high contrast mode. Animations turn off if your computer asks for less motion. The mic and the student's voice come from your browser. Chrome uses Google's service to turn speech into text, and only the text reaches this app. Firefox can't do speech to text, so the button is hidden there.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.9 or newer. You don't need any accounts or keys to start.

```bash
git clone https://github.com/APullela/show-your-work.git   # or your fork
cd show-your-work
npm install
npm run dev
```

Open http://localhost:3000. It uses a local database and the starter questions, so every course works right away.

To turn on coaching, student replies and new questions, make a settings file.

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

## If you fork it

Click Fork on GitHub and clone your copy with the steps above. Make a branch with `git switch -c my-change`. Before you push, run `npm test` and `npm run lint`. Use your own keys and your own local database, so nobody has to share anything secret.

The courses, misconceptions and starter questions are in `data/`. Every AI prompt is in `src/lib/ai/prompts.ts`. The main flow is in `src/lib/practice.ts`, and the pages are built from `src/components/`.

## Put it online

Import the repo in Vercel and connect a Postgres database, which sets `DATABASE_URL`. Add `BETTER_AUTH_SECRET`, plus `GROQ_API_KEY` or `ANTHROPIC_API_KEY`. The build makes the tables and adds the starter questions. For email codes and password resets, add `EMAIL_USER` and `EMAIL_APP_PASSWORD` too. `.env.example` explains each one.

## Security

Login uses [Better Auth](https://better-auth.com). Passwords are hashed with Argon2, sessions use httpOnly cookies, and login attempts are limited. Answer keys stay on the server until you submit an answer.

You can only see your own work. There are two exceptions. One is scores a teacher chose to share with a code. The other is `/admin`, which lists every account with its scores and progress. It only opens for a confirmed email in `ADMIN_EMAILS` (or `EMAIL_USER` if that's empty), and everyone else gets "page not found." It never loads passwords, feedback or chats.

There are daily caps on AI requests for each person and for the whole site.

## What it's made with

Next.js, React, Tailwind CSS, Motion, Matter.js, Better Auth, Drizzle and Postgres. The AI runs on Groq's free plan with open models, or on the Claude API if you add that key. The code was written with Claude Code.

Course and unit titles come from College Board's public AP course pages. The summaries, misconceptions, questions and students are made up for this app. AP® is a trademark of the College Board, which has nothing to do with this project.

Everyone and everything else is on the [Credits page](https://show-your-work-app.vercel.app/credits) and in [this PDF](public/show-your-work-credits.pdf). If you edit that page, start the app and run `npm run credits:pdf`.
