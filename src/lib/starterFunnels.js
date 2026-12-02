// 12 ready-made funnels for Instracta scenarios. They install as drafts: review the wording,
// attach an offer to checkout and upsell steps, then set the funnel live. [Square brackets] are for you to fill in.
const L = (headline, sub, bullets, cta, slug = "start", title = "Landing page") => ({ kind: "landing", slug, title, content: { headline, sub, bullets, cta } });
const O = (headline, sub, cta, slug = "join", title = "Sign-up") => ({ kind: "optin", slug, title, content: { headline, sub, cta } });
const K = (headline, sub, slug = "thanks", title = "Thank you") => ({ kind: "thanks", slug, title, content: { headline, sub } });
const C = (headline, sub) => ({ kind: "checkout", slug: "checkout", title: "Checkout", content: { headline, sub } });
const U = (headline, sub, cta, decline, slug = "offer", title = "Add-on offer", kind = "upsell") => ({ kind, slug, title, content: { headline, sub, cta, decline_label: decline } });

export const STARTER_FUNNELS = [
  { name: "Lead magnet: free learning checklist", slug: "free-checklist", goal: "leads", steps: [
    L("A free checklist for courses people finish", "The 12 checks we use before any course goes live.", ["Structure that keeps learners moving", "Accessibility basics", "Assessment that proves learning"], "Send me the checklist"),
    O("Where should we send it?", "Enter your email for instant access.", "Email me the checklist"),
    K("Check your inbox", "Your checklist is on its way. Look in spam if it does not arrive in a few minutes.")] },
  { name: "Sponsor pack request", slug: "sponsor-pack", goal: "leads", steps: [
    L("Fund learning that reports its results", "See how a sponsorship works, what it costs per learner and what you receive.", ["Clear goals and measures for every programme", "An annual impact report, including shortfalls", "Plain accounting of how funds were spent"], "Get the sponsor pack"),
    O("Request the sponsor pack", "We will send it today and follow up to answer questions.", "Send me the pack", "request", "Request"),
    K("Thank you", "We have your request and will be in touch within 2 working days.")] },
  { name: "Funder briefing webinar", slug: "funder-briefing", goal: "webinar", steps: [
    L("Join our sponsor briefing", "[Date] at [Time] (EAT). One hour on results, plans and how sponsors shape programmes.", ["Latest results, good and bad", "What is planned next", "Live Q&A with the founder"], "Reserve my seat", "start", "Briefing page"),
    O("Reserve your seat", "We will email your link and a reminder.", "Register", "register", "Register"),
    K("You are registered", "Confirm your email so the reminder reaches you. We will send the link before the session.")] },
  { name: "Free discovery call", slug: "discovery-call", goal: "leads", steps: [
    L("Tell us what you want learners to achieve", "A free 20-minute call to scope your project and suggest a clear next step.", ["Instructional design and course builds", "Moodle setup and branding", "Evaluation and impact reporting"], "Book a free call"),
    O("Book your call", "Share your email and we will send times that work.", "Request a time", "book", "Book"),
    K("Request received", "We will email you within 2 working days with available times.")] },
  { name: "Free course health check", slug: "course-audit", goal: "leads", steps: [
    L("Is your course as good as you think?", "Get a short, prioritised list of fixes from a quality audit.", ["Structure and engagement", "Accessibility and mobile", "Assessment quality"], "Request a free health check"),
    O("Where should we send your report?", "Add the link to your course in the next email we send you.", "Start my health check", "request", "Request"),
    K("Thank you", "We will reply with what we need to begin. Most reviews take about a week.")] },
  { name: "Instracta Author: get the free edition", slug: "author-free", goal: "leads", steps: [
    L("Build interactive courses as easily as slides", "Instracta Author for Mac and Windows. The free edition never expires.", ["PowerPoint-style ribbon", "Publish to SCORM, xAPI, cmi5 or HTML5", "Accessibility checker built in"], "Get the free edition"),
    O("Where should we send the download?", "Enter your email and we will send the link.", "Send me the download"),
    K("Check your inbox", "Your download link is on its way, with a short getting-started guide.")] },
  { name: "Instracta Author: launch pre-order", slug: "author-preorder", goal: "preorder", steps: [
    L("Pre-order Instracta Author at the launch price", "Limited launch spots for early supporters.", ["Launch price for early supporters", "Updates included", "Direct line to the team"], "Reserve my spot"),
    C("Reserve your spot", "Choose a quantity and enter your details."),
    U("Add the Team pack for less", "Seats for a small team, one-time offer on this page.", "Yes, add it", "No thanks"),
    K("You are on the list", "We emailed your reservation. We will write the moment Author is ready.")] },
  { name: "Instracta Author: sales funnel", slug: "author-buy", goal: "sales", steps: [
    L("Make courses that learners finish", "Everything you need to build, check and publish interactive eLearning.", ["Quizzes, drag and drop and layers", "Narration and captions", "Works in any SCORM or xAPI LMS"], "Buy Instracta Author"),
    C("Choose your plan", "Pro, Team or Institution. Pay securely."),
    U("Add priority setup help", "A one-hour session to get your first course live.", "Yes, add it", "No thanks"),
    U("Maybe just the quick-start guide?", "A short guide to your first course, at a lower price.", "Yes, add the guide", "No thanks", "guide", "Downsell", "downsell"),
    K("Thank you for your order", "Your receipt and licence key are in your inbox.")] },
  { name: "Moodle setup service", slug: "moodle-setup", goal: "leads", steps: [
    L("A Moodle site that looks and works the way you want", "Branding, course layouts, home page and team training, set up with you.", ["Instracta Theme installed and styled", "Course templates your lecturers will use", "A short training for your team"], "Get a setup quote"),
    O("Tell us about your site", "Enter your email and we will reply with scope and price.", "Request a quote", "quote", "Quote"),
    K("Thank you", "We will reply within 2 working days with a clear scope and price.")] },
  { name: "Training workshop registration", slug: "workshop", goal: "webinar", steps: [
    L("[Workshop name]: a practical session for learning teams", "[Date] at [Time] (EAT). Leave with a template you can use the same day.", ["Hands-on exercises", "Templates to take away", "Live Q&A"], "Save my seat"),
    O("Register for the workshop", "We will send the link and a reminder.", "Register", "register", "Register"),
    K("You are in", "Check your email to confirm. We will send the joining link before the workshop.")] },
  { name: "Programme partner enquiry", slug: "partner-with-us", goal: "leads", steps: [
    L("Partner with us to reach learners who are usually left out", "NGOs, universities and employers: let us design a programme with you.", ["Free for learners, sponsor-funded", "Targets for young women, learners with disabilities and displaced youth", "Results shared openly"], "Start a conversation"),
    O("Tell us about your organisation", "Share your email and one line about your goals.", "Get in touch", "enquire", "Enquire"),
    K("Thank you", "We will reply within 2 working days.")] },
  { name: "Newsletter: Evidence", slug: "evidence-newsletter", goal: "leads", steps: [
    L("Evidence: what works in learning, and what does not", "A short monthly email with results, lessons and one free tool.", ["Real results from our programmes", "Honest lessons, including shortfalls", "One free tool each month"], "Subscribe"),
    O("Join the list", "One email a month. Unsubscribe any time.", "Subscribe", "subscribe", "Subscribe"),
    K("You are subscribed", "Please confirm your email. Your first issue is coming.")] },
];
