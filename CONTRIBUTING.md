# Contributing to Student Wellness Source 🌿

Thank you for wanting to help! This project is built by students, for students: a free, private, faith-rooted space to breathe, reflect, and find encouragement. Every kind of help is welcome, whether that's code, design, writing, or honest feedback.

## Ways to help

| You are… | You can… |
|---|---|
| 🧪 **A tester** | Use the site for a week and open an issue with what helped, what confused you, or what's missing. |
| 💻 **A developer** | Pick an issue labeled `good first issue` and open a pull request. |
| 🎨 **A designer** | Suggest layout, color, or accessibility improvements (mockups and screenshots welcome). |
| ✍️ **A writer** | Suggest journal prompts, verses, or tips by opening an issue. No code needed. |
| 🤝 **A ministry or student-life leader** | Open an issue to talk about piloting the site with your group. |

## Running the site locally

No build tools, no installs. It's plain HTML, CSS, and JavaScript.

1. Fork this repository and clone your fork:
   ```bash
   git clone https://github.com/<your-username>/Student-Wellness-Website.git
   cd Student-Wellness-Website
   ```
2. Open `index.html` in your browser. That's it.
   (Optional: use the VS Code **Live Server** extension to reload automatically as you edit.)

### Project layout

| File | What it does |
|---|---|
| `index.html` | Home: verse of the day, mood check-ins, "Your week" |
| `verses.html` / `verses-data.js` | Verse library and the verse list |
| `relax.html` | Breathing Buddy and 5-4-3-2-1 grounding |
| `self-love.html` | Self-Love Journal |
| `help.html` | Crisis and support resources |
| `app.js` | Shared helpers, navigation, and footer for every page |
| `styles.css` | Shared styles |

## Making a change

1. **Find or open an issue first** so we can agree on the idea before you put work into it. Comment "I'd like to take this" to claim one.
2. **Create a branch** from `main` in your fork:
   ```bash
   git checkout -b add-dark-mode
   ```
3. **Make your change.** Keep each pull request focused on one thing.
4. **Test it** in a desktop browser *and* at phone size (browser dev tools → device toolbar). Most visitors are on phones.
5. **Open a pull request** to `main`. Describe what changed and why, and add a screenshot for anything visual.
6. **The maintainer reviews every pull request.** You may be asked for changes. That's normal and not a judgment of you! Nothing goes live until it's approved and merged.

## Project principles (please read)

These keep the site safe and trustworthy for students:

- **🔒 Privacy first.** No accounts, analytics that track individuals, cookies, or servers. Everything a user writes stays in their own browser (`localStorage`). Pull requests that send user data anywhere will not be accepted.
- **🆘 Crisis content is reviewed carefully.** Changes to `help.html`, crisis phone numbers, or anything about suicide, self-harm, or emergencies need the maintainer's review. Never remove the crisis links from the footer.
- **🩺 We are not therapy.** Don't add content that diagnoses, gives medical advice, or presents the site as a replacement for professional care.
- **📖 Scripture accuracy.** Quote verses accurately and include the reference and translation.
- **🧱 Keep it simple.** Plain HTML/CSS/JS with no frameworks or build steps, so anyone can contribute.
- **♿ Accessible to everyone.** Use semantic HTML, alt text, labels on buttons, good color contrast, and respect `prefers-reduced-motion`.

## Code style

- Indent with 2 spaces.
- Use clear, descriptive names (`saveEntry`, not `se`).
- Reuse the shared helpers in `app.js` (`readStore`, `writeStore`, `toast`, `escapeHtml`) instead of rewriting them.
- Always escape user text with `escapeHtml` before putting it into the page.

## Be kind

This project is about care, and that includes how we treat each other. Be patient, respectful, and encouraging, especially with first-time contributors. Harassment or disrespect of any kind won't be tolerated.

## Questions?

Open an issue with the `question` label and the maintainer will get back to you.

Thank you for helping make this a gentle corner of the internet for students. 💛

*"Carry each other's burdens, and in this way you will fulfill the law of Christ." (Galatians 6:2, NIV)*
