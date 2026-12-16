# Helping Student Wellness Source 🌿

Thank you for wanting to help! Student Wellness Source is a free, private, faith-rooted space for students to breathe, reflect, and find encouragement.

**For most people, the most valuable thing you can give is your honest opinion.** You don't need to know how to code. If you're a student, your experience with the site is exactly what we need.

## How you can help

| You are… | You can… |
|---|---|
| 🧪 **A student** | Use the site for a week and tell us what helped, what confused you, and what's missing. |
| ✍️ **Someone with ideas** | Suggest journal prompts, verses, tips, or features you wish the site had. |
| 🏫 **Connected to a campus or ministry** | Tell us about counseling services or student resources at your school that would be good to include. |
| 🩺 **A counselor, chaplain, or pastor** | Become an advisor and review the wellness and crisis content. See [Advisors](#advisors). |
| 💻 **A developer** | Apply for one of two coding contributor spots. See [Coding contributors](#coding-contributors-2-spots). |

## How to share feedback

**The easiest way:** fill out the [feedback form](https://docs.google.com/forms/d/e/1FAIpQLSf8siu7ZU8ewd1QFOzWRR7V7w_CsBPpKk49DJHUonmQxcGfYg/viewform). It takes about 2 minutes, needs no account, and no name is required.

**Prefer GitHub?** You can also open an issue:

1. Go to the [Issues tab](https://github.com/scottynice12/Student-Wellness-Website/issues) and click **New issue**. (You'll need a free GitHub account.)
2. Give it a short title, like "Breathing timer was hard to find" or "Idea: prayer request page."
3. Write what you think in plain words. Screenshots are welcome, especially from your phone.

### Helpful things to tell us

- Which page you were on (Home, Be Still, Thoughts, Join in, Time Capsule, or Get help)
- Whether you were on a phone or a computer
- What you were trying to do, and what happened
- How the site made you feel. Was it calming? Confusing? Encouraging?

## Coding contributors (2 spots)

The code is maintained by a small team: **the project maintainer plus up to two coding contributors.** These spots are filled by the maintainer's choice, not first come, first served.

### Interested?

Fill out the **[coding contributor application](https://docs.google.com/forms/d/e/1FAIpQLSeKjDDUx20bnH7cxKzLpBpMGtecDjDMYkow91BlvAz9xx9hyw/viewform)**. It asks for your school, what you've built before (a GitHub or project link), why this project matters to you, and how many hours a week you could give.

The maintainer will reach out if it's a good fit. Please don't be discouraged if you're not chosen. Feedback is always welcome!

> **Pull requests from people who aren't on the team will be closed without review.** If you have an idea, share it as an issue instead.

### For team members: running the site locally

No build tools, no installs. It's plain HTML, CSS, and JavaScript.

1. Clone the repository (team members are added as collaborators):
   ```bash
   git clone https://github.com/scottynice12/Student-Wellness-Website.git
   cd Student-Wellness-Website
   ```
2. Open `index.html` in your browser. That's it. (Optional: the VS Code **Live Server** extension reloads as you edit.)

| File | What it does |
|---|---|
| `index.html` | Home: verse of the day, mood check-ins, "Your week" |
| `be-still.html` | Be Still: Breathing Buddy, 5-4-3-2-1 grounding, and the verse library |
| `verses-data.js` | The verse list |
| `relax.html` / `verses.html` / `self-love.html` / `help.html` | Redirects only, so old links still work. Don't add content here. |
| `thoughts.html` | Thoughts: Self-Love Journal (`#journal`) and Get help, crisis and GCU support resources (`#help`) |
| `get-involved.html` | Feedback and team application links |
| `time-capsule.html` / `time-capsule.js` | Memory Time Capsule page; saves memories and photos in the browser (IndexedDB) |
| `time_capsule.py` | Optional Time Capsule API (Python/FastAPI + SQLite). Not used by the live site; see the README. |
| `app.js` | Shared helpers, moods, navigation, light/dark theme, and footer for every page |
| `styles.css` | Shared styles |

### For team members: making a change

1. Create a branch from `main` (for example `git checkout -b add-dark-mode`). You can't push to `main` directly.
2. Keep each pull request focused on one thing.
3. Test on a desktop browser **and** at phone size (dev tools → device toolbar), in **both light and dark mode**.
4. If you change `app.js`, `verses-data.js`, or `styles.css`, update the `?v=` version on their links in all five page files (`index`, `be-still`, `thoughts`, `get-involved`, `time-capsule`) so browsers load the new files.
5. Open a pull request to `main` with a short description and a screenshot for anything visual.
6. **The maintainer reviews and approves every pull request before it goes live.**

### Project principles

- **🔒 Privacy first.** No accounts, tracking, cookies, or servers. Everything users write stays in their browser (`localStorage`, and IndexedDB for Time Capsule photos).
- **🆘 Crisis content is handled carefully.** Never remove the crisis links from the footer. Changes to the Get help section of `thoughts.html` or any crisis number need extra care. GCU numbers must come from an official gcu.edu page.
- **🩺 We are not therapy.** No diagnosing, medical advice, or presenting the site as a replacement for professional care.
- **📖 Scripture accuracy.** Quote verses accurately, with the reference.
- **🧱 Keep it simple.** Plain HTML/CSS/JS with no frameworks or build steps.
- **♿ Accessible to everyone.** Semantic HTML, labeled buttons, good contrast, and respect for `prefers-reduced-motion`.
- **🧹 Clean code.** 2-space indents, clear names, reuse the helpers in `app.js` (`readStore`, `writeStore`, `toast`, `escapeHtml`), and always escape user text.

## Advisors

Licensed counselors, chaplains, pastors, and campus ministry leaders can help by reviewing the site's wellness tips, crisis resources, and use of Scripture. Advisors share recommendations; the maintainer decides what changes. If you'd like to advise, fill out the **[advisor interest form](https://docs.google.com/forms/d/e/1FAIpQLSfUC5ZT9pIaWggBP1bjmI-qj3cqegLiHa0SIJuNRFJ5TACKEA/viewform)**.

## Please keep in mind

- **🔒 Don't share private information** in issues. Issues are public. Never post your journal entries, personal struggles, or anyone's contact details.
- **🆘 This is not a place to ask for help in a crisis.** If you are struggling or thinking about suicide, call or text **988** (US), text **HOME to 741741**, or call **911** if you are in immediate danger. More resources are on the [Get Help page](https://studentwellness.devs.li/thoughts.html#help).
- **💛 Be kind.** Honest feedback is welcome. Disrespect is not.

## Who decides what changes

All feedback, advice, and code is reviewed by the project maintainer, who decides what gets added to the site. Not every suggestion can be used, but every one is appreciated and helps shape what comes next.

Thank you for helping make this a gentle corner of the internet for students. 💛

*"Carry each other's burdens, and in this way you will fulfill the law of Christ." (Galatians 6:2, NIV)*
