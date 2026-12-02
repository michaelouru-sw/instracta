// 30 starter email templates for the portal. Short, one clear action each, written in plain language.
// Editable placeholders are in [square brackets]. Merge fields: {{first_name|there}}.
const S = "https://instracta.com";
const h = (text, size = "l") => ({ type: "heading", text, size });
const t = (text) => ({ type: "text", text });
const b = (label, url) => ({ type: "button", label, url });
const c = (code, note) => ({ type: "coupon", code, note });
const hi = t("Hi {{first_name|there}},");
const sign = t("Michael Ouru\nFounder, Instracta");
const T = (name, subject, preheader, blocks) => ({ name, subject, preheader, mode: "blocks", blocks });

export const STARTER_TEMPLATES = [
  // ---- Welcome (3)
  T("Welcome 1: Say hello", "Welcome to Instracta, {{first_name|friend}}", "Quality education, for every learner.",
    [h("Welcome, {{first_name|friend}}."), t("We help people build learning that shows its results, with tools, research and services made in Nairobi.\n\nThree good places to start:"), b("See our products", `${S}/products`), t("Or read the evidence behind our work, including where we fell short."), b("Read our research", `${S}/research`), sign]),
  T("Welcome 2: What to expect", "What you will get from us", "Short, useful, and never more than weekly.",
    [hi, t("Here is the deal. You will hear from us about once a week with:\n\n• Evidence from our programmes, good and bad\n• Free tools and templates you can use the same day\n• Early access to new products\n\nNo filler. Unsubscribe any time with one click."), b("Browse free resources", `${S}/research`), sign]),
  T("Welcome 3: Tell us your goal", "What are you trying to build?", "One reply helps us send you the right things.",
    [hi, t("A quick question. What is the one learning problem you most want to solve this year?\n\nJust hit reply with a line or two. I read every answer, and I will point you to the most useful tool, paper or service we have."), sign]),

  // ---- Theme (3)
  T("Theme 1: Install help", "Installing your Instracta theme in 5 minutes", "Upload, activate, done.",
    [hi, t("Thanks for downloading Instracta Theme for Moodle. To install:\n\n1. Site administration, Plugins, Install plugins\n2. Upload the zip and finish the upgrade\n3. Appearance, Themes, choose Instracta\n\nStuck? Reply and I will help."), b("Get the theme again", `${S}/theme`), sign]),
  T("Theme 2: Home page tip", "Build your Moodle home page without code", "The drag and drop builder most people miss.",
    [hi, t("Most people install the theme and stop there. The best part is the home page builder.\n\nOpen Appearance, Themes, Instracta, then Home page builder. Drag in a hero, a course grid and a call to action, preview on phone and tablet, then publish."), t("It takes about ten minutes and your site stops looking like a default install."), b("See what the theme does", `${S}/theme`), sign]),
  T("Theme 3: Setup help offer", "Want us to set it up for you?", "Branding, layouts and training, done with you.",
    [hi, t("If you would rather not spend your weekend on Moodle, we can do it with you: branding, course layouts, home page and a short training for your team."), t("Tell us about your site and we will reply with a clear scope and price."), b("Ask about setup", `${S}/contact?topic=services`), sign]),

  // ---- Instracta Author (4)
  T("Author 1: Launch", "Build interactive courses as easily as slides", "Instracta Author for Mac and Windows.",
    [hi, h("Meet Instracta Author.", "m"), t("Build interactive eLearning in a PowerPoint-style ribbon. Quizzes, drag and drop, layers and narration, then publish to SCORM, xAPI, cmi5 or HTML5."), b("See Instracta Author", `${S}/author`), t("The free edition never expires, so you can try it before you decide."), sign]),
  T("Author 2: Free edition nudge", "You have not tried Author yet", "The free edition never expires.",
    [hi, t("A short reminder: Instracta Author has a free edition that never expires. Open courses, edit text, check spelling and preview them, with no card needed."), t("When you are ready to build and publish, plans start with Pro."), b("Download Author", `${S}/author`), sign]),
  T("Author 3: New customer welcome", "Welcome to Author, here is your first win", "Your first course in under an hour.",
    [hi, t("Thank you for choosing Instracta Author. Your licence key is in your receipt. Enter it under Help, Activate licence.\n\nYour first win: import a PowerPoint, add one quiz and publish to SCORM. That is a real course in under an hour."), b("Open the getting started guide", `${S}/author`), t("Reply any time. A real person answers."), sign]),
  T("Author 4: Getting started tip", "One feature that saves hours", "Question banks with random draw.",
    [hi, t("A tip from the Author team. Use question banks with random draw so every learner gets a different quiz from the same pool. It makes cheating harder and takes two minutes to set up.\n\nFind it under Quiz, Question bank."), b("Learn more about Author", `${S}/author`), sign]),

  // ---- Funders and sponsors (5)
  T("Funder 1: Introduction", "A way to fund learning that reports its results", "Evidence, costs per learner and honest lessons.",
    [hi, t("We build free, sponsor-funded learning programmes that measure who we reach, who finishes and what changes for them. We publish an annual impact report, including where we fall short."), t("If you fund education or skills, I would value 20 minutes to show you how a sponsorship would work and what you would receive."), b("Book a conversation", `${S}/contact?topic=funding`), sign]),
  T("Funder 2: Impact update", "What your support achieved this quarter", "Results, costs and lessons in plain language.",
    [hi, h("Impact update, [Quarter]", "m"), t("Reach: [number] learners\nCompletion: [percent]\nCost per learner: [amount]\nWhat worked: [one line]\nWhat did not, and what we changed: [one line]"), t("The full numbers and methods are in our report."), b("Read the full report", `${S}/research`), sign]),
  T("Funder 3: Sponsor briefing invite", "Join our sponsor briefing, [Date]", "An hour on results, plans and how to get involved.",
    [hi, t("We are hosting a sponsor briefing on [Date] at [Time] (EAT). You will see our latest results, what is planned next and how sponsors shape programmes."), t("Seats are limited so we can keep it a conversation."), b("Reserve your seat", `${S}/contact?topic=funding`), sign]),
  T("Funder 4: Thank you", "Thank you, {{first_name|friend}}", "A short note on what happens next.",
    [hi, t("Thank you for supporting our work. Here is what happens next:\n\n1. We confirm the programme goals and measures with you\n2. You receive an update at the agreed points\n3. At close, you receive a plain account of how the money was spent and what it achieved"), t("If you have questions at any point, reply to this email."), sign]),
  T("Funder 5: Report published", "Our impact report is out", "Including the parts that did not go to plan.",
    [hi, t("Our impact report is published. It covers who we reached, completion, cost per learner and what we learned, including where we fell short."), b("Read the report", `${S}/research`), t("I would welcome your questions and challenge."), sign]),

  // ---- Services (3)
  T("Services 1: Consultancy intro", "Learning design that works in the real world", "Instructional design, LMS setup and evaluation.",
    [hi, t("We help universities, NGOs and companies design courses people finish, set up Moodle properly and measure whether learning works."), t("Tell us what you are trying to achieve and we will reply within 2 working days with a clear next step."), b("Talk to us", `${S}/contact?topic=services`), sign]),
  T("Services 2: Course audit offer", "Is your course as good as you think?", "A quality audit with a clear action list.",
    [hi, t("Our course audit reviews structure, accessibility, assessment and engagement, then gives you a short, prioritised list of fixes."), t("Most teams find three or four quick wins in the first review."), b("Ask about an audit", `${S}/contact?topic=services`), sign]),
  T("Services 3: Case study", "How we turned [topic] into a course that works", "A short case study.",
    [hi, h("The problem", "m"), t("[Client or context] needed [goal] but [obstacle]."), h("What we did", "m"), t("[Two or three sentences on the approach.]"), h("The result", "m"), t("[One measurable outcome.]"), b("Read the case study", `${S}/work`), sign]),

  // ---- Events (3)
  T("Event 1: Invitation", "You are invited: [Event name], [Date]", "Free, live, and practical.",
    [hi, t("Join us for [Event name] on [Date] at [Time] (EAT). In 45 minutes you will learn [outcome one] and [outcome two], and leave with a template you can use straight away."), b("Save my seat", `${S}/contact`), t("Cannot make it? Register anyway and we will send the recording."), sign]),
  T("Event 2: 24-hour reminder", "Tomorrow: [Event name]", "Here is your link.",
    [hi, t("A reminder that [Event name] is tomorrow at [Time] (EAT). Bring one question and we will answer as many as we can."), b("Join the session", "[Event link]"), sign]),
  T("Event 3: After the event", "Thank you for joining, slides and recording", "Plus one thing to do next.",
    [hi, t("Thank you for joining [Event name]. Here are the slides and recording."), b("Watch the recording", "[Recording link]"), t("One thing to do next: [single next step]. Reply if you would like help with it."), sign]),

  // ---- Re-engagement (3)
  T("Re-engage 1: We miss you", "Still interested, {{first_name|friend}}?", "A quick check-in.",
    [hi, t("It has been a while. We have shipped a few things you might like, including the free Moodle theme and Instracta Author."), b("See what is new", `${S}/products`), t("If it is no longer useful, no hard feelings. You can unsubscribe at the bottom."), sign]),
  T("Re-engage 2: Last chance", "Should we keep sending you emails?", "Click once to stay on the list.",
    [hi, t("We only want to email people who find it useful. If you would like to stay, click below. If we do not hear from you, we will stop sending."), b("Yes, keep me on the list", S), sign]),
  T("Re-engage 3: Goodbye", "We have removed you from our list", "You can come back any time.",
    [hi, t("Since we have not heard from you, we have stopped your emails so we do not clutter your inbox. If that was a mistake, or you would like to return, you are always welcome."), b("Rejoin Instracta", S), sign]),

  // ---- Commerce (3)
  T("Order 1: Pre-order confirmed", "You are on the list, {{first_name|friend}}", "Your pre-order is confirmed.",
    [hi, t("Thank you. Your pre-order is confirmed, and we will email you the moment it is ready. If you have questions in the meantime, just reply."), b("See what you ordered", `${S}/products`), sign]),
  T("Order 2: Thank you for your order", "Thank you for your order", "Here is what happens next.",
    [hi, t("Thank you for your order. Your receipt and any licence keys are in a separate email. If you have not received them within 10 minutes, check your spam folder or reply to this message."), b("Get started", `${S}/author`), sign]),
  T("Order 3: Discount code", "A thank-you gift: [amount] off", "Valid for [number] days.",
    [hi, t("As a thank you for being with us, here is a discount on your next purchase."), c("THANKS10", "Use this code at checkout"), b("Use my code", `${S}/products`), t("The code expires on [Date].")]),

  // ---- Feedback and referral (2)
  T("Feedback: One question", "One quick question about [product]", "Takes 30 seconds.",
    [hi, t("How is [product] working for you so far? Reply with one line: what is working, and what is not. Your answer goes straight to the people who build it."), sign]),
  T("Referral: Share with a colleague", "Know someone who would find this useful?", "Forward this email.",
    [hi, t("If Instracta has helped you, the best thanks is to pass it on. Forward this email to one colleague who builds or runs learning, or share this link:"), b("Share Instracta", S), t("Thank you for helping more learners get quality education."), sign]),

  // ---- Newsletter (1)
  T("Newsletter: Evidence", "Evidence: [headline finding]", "Results, lessons and one free tool.",
    [h("Evidence, [Month]", "m"), t("This month's finding: [one sentence in plain language].\n\nWhat it means: [one sentence].\n\nWhat we are changing: [one sentence]."), h("Free tool of the month", "m"), t("[Name and one line on why it is useful.]"), b("Read more", `${S}/research`), sign]),
];
