// Client journey: Lead -> Engaged -> Customer -> Returning client.
// A person's stage is a tag. Funnels add the first tag, each journey emails the next funnel, and a
// purchase moves them on. Journeys install as DRAFT: review the emails, then switch them on.
const S = "https://instracta.com";
export const STAGES = ["Stage 1: Lead", "Stage 2: Engaged", "Stage 3: Customer", "Stage 4: Returning client"];

// Which stage tag each starter funnel applies when someone signs up through it.
export const FUNNEL_STAGE = {
  "free-checklist": 0, "evidence-newsletter": 0, "sponsor-pack": 1,
  "author-free": 1, "discovery-call": 1, "course-audit": 1, "moodle-setup": 1, "workshop": 1, "funder-briefing": 1, "partner-with-us": 1,
};

const uid = (() => { let n = 0; return () => `j${Date.now().toString(36)}${(n++).toString(36)}`; })();
const em = (subject, preheader, blocks) => ({ id: uid(), type: "email", subject, preheader, mode: "blocks", blocks, html: "" });
const wait = (days) => ({ id: uid(), type: "wait", days, hours: 0, minutes: 0 });
const tag = (i) => ({ id: uid(), type: "tag", tagStage: i });
const cond = (stage, yes, no) => ({ id: uid(), type: "condition", kind: "has_tag", tagStage: stage, yes, no });
const end = () => ({ id: uid(), type: "end" });
const hi = { type: "text", text: "Hi {{first_name|there}}," };
const sign = { type: "text", text: "Michael Ouru\nFounder, Instracta" };
const btn = (label, path) => ({ type: "button", label, url: `${S}${path}` });
const p = (text) => ({ type: "text", text });

// trigger: { type, stage?: index of the stage tag it listens for }
export const STARTER_JOURNEYS = [
  { name: "Journey 1: Lead to Engaged", trigger_type: "tag_added", stage: 0, re_entry: false, steps: [
    em("Your next step, {{first_name|friend}}", "Try the free edition of Instracta Author.", [hi, p("Thanks for joining us. The quickest way to see what we do is to try Instracta Author. The free edition never expires, and you can build your first interactive course today."), btn("Get the free edition", "/f/author-free"), sign]),
    wait(3),
    cond(1, -1, 3),
    em("A free 20-minute call?", "Tell us what you want learners to achieve.", [hi, p("If you would rather talk it through, we offer a free 20-minute call to scope your project and suggest a clear next step."), btn("Book a free call", "/f/discovery-call"), sign]),
    wait(4),
    cond(1, -1, 6),
    em("Is your course as good as you think?", "A free health check, with a short list of fixes.", [hi, p("Send us a course and we will review its structure, accessibility and assessment, then give you a short, prioritised list of fixes. No charge."), btn("Request a free health check", "/f/course-audit"), sign]),
  ] },
  { name: "Journey 2: Engaged to Customer", trigger_type: "tag_added", stage: 1, re_entry: false, steps: [
    em("Ready to build your first course?", "Instracta Author Pro, with a one-year update plan.", [hi, p("You have taken the first step. When you are ready to build and publish, Instracta Author Pro gives you everything: quizzes, drag and drop, narration, captions and publishing to SCORM, xAPI and HTML5."), btn("See Instracta Author Pro", "/f/author-buy"), sign]),
    wait(3),
    cond(2, -1, 3),
    em("Want to talk before you decide?", "A short call, no pressure.", [hi, p("Choosing a tool is easier with someone who has built courses. Book a free call and we will tell you honestly whether Author, our Moodle theme or our services fit your goals."), btn("Book a free call", "/f/discovery-call"), sign]),
    wait(5),
    cond(2, -1, 6),
    em("Need Moodle set up properly?", "Branding, layouts and training, done with you.", [hi, p("If your challenge is the platform rather than the courses, we can set up Moodle with the Instracta theme, course templates and a short training for your team."), btn("Get a setup quote", "/f/moodle-setup"), sign]),
  ] },
  { name: "Journey 3: Customer to Returning client", trigger_type: "tag_added", stage: 2, re_entry: false, steps: [
    wait(2),
    em("Your first win with Instracta", "A quick tip to get the most from your purchase.", [hi, p("A tip to get started fast: import a PowerPoint, add one quiz and publish to SCORM. That is a real course in under an hour. If you get stuck, reply and a real person will help."), sign]),
    wait(14),
    em("One quick question", "How is it going?", [hi, p("How is everything going so far? Reply with one line: what is working, and what is not. Your answer goes straight to the people who build it."), sign]),
    wait(14),
    em("Ready for your next step?", "Setup help, training and more.", [hi, p("Many of our clients come back for a Moodle setup, a course audit or team training once their first project is done. If that is useful, here is where to start. And if a colleague would benefit, forward this email."), btn("Get a setup quote", "/f/moodle-setup"), sign]),
  ] },
  { name: "Journey 4: Purchase moves them on", trigger_type: "order_paid", stage: null, re_entry: true, steps: [
    cond(2, 1, 4),
    tag(3),
    em("Welcome back, {{first_name|friend}}", "Thank you for choosing us again.", [hi, p("Thank you for coming back. Repeat clients are the best sign that our work is useful. If there is anything you want us to do differently, reply and tell me."), sign]),
    end(),
    tag(2),
    em("Welcome, and thank you", "Your order is confirmed.", [hi, p("Thank you for your order. Your receipt and any licence keys are in a separate email. If anything is missing, reply and we will sort it out."), sign]),
  ] },
  { name: "Journey 5: Pre-order makes a Customer", trigger_type: "preorder_placed", stage: null, re_entry: true, steps: [tag(2)] },
];

// Sign-up forms (hosted at /subscribe/<slug>). Newsletter signups enter the journey as Stage 1: Lead.
const F = (slug, name, headline, description, button, success) => ({ slug, name, headline, description, button_label: button, success_message: success,
  fields: [{ key: "first_name", label: "First name", required: false }], double_opt_in: true, status: "active", stage: 0 });
export const STARTER_FORMS = [
  F("evidence-updates", "Evidence updates (footer and newsletter)", "Evidence, once a month", "Results, lessons and one free tool. Short, honest and useful.", "Subscribe", "Thanks. Please check your inbox to confirm."),
  F("sponsor-updates", "Sponsor and funder updates", "Updates for sponsors and funders", "Impact updates and briefing invitations, a few times a year.", "Keep me updated", "Thanks. Please check your inbox to confirm."),
  F("product-news", "Product news", "Be first to hear about new tools", "Instracta Author, the Moodle theme and new releases. No spam.", "Notify me", "Thanks. Please check your inbox to confirm."),
];
export const STARTER_OFFER_SLUGS = ["author-pro-launch", "author-team-launch", "author-pro", "author-setup-session", "author-quick-start-guide"];
