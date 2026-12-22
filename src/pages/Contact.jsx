import { useSearchParams } from "react-router-dom";
import { MapPin, Mail, Phone } from "lucide-react";
import { Page, PageHead } from "@/components/site/parts";
import Reveal from "@/components/site/Reveal";
import ContactForm, { TOPICS, TOPIC_BY_KEY } from "@/components/site/ContactForm";
import { CONTACT_EMAIL, CONTACT_PHONE } from "@/lib/site";

export default function Contact() {
  const [params] = useSearchParams();
  const topic = TOPIC_BY_KEY[params.get("topic")] || TOPICS[0];
  const plan = ["Pro", "Team", "Institution"].find((p) => p === params.get("plan"));
  const message = plan ? `I would like an Instracta Author ${plan} licence. Please send an invoice.\n\nCountry:\nPay by (M-Pesa or bank transfer):\n` : "";
  const info = [
    [MapPin, "Visit", "Eagle House, Ndemi Road, Kilimani, Nairobi. P.O. Box 55888-00100", null, "navy"],
    [Mail, "Email", CONTACT_EMAIL, `mailto:${CONTACT_EMAIL}`, "teal"],
    [Phone, "Call", CONTACT_PHONE, `tel:${CONTACT_PHONE.replace(/\s/g, "")}`, "tan"],
  ];
  const tones = { navy: "bg-[#1A2B4A] text-white", teal: "bg-gradient-to-br from-[#E8F5F8] to-[#C9E8EE]", tan: "bg-gradient-to-br from-[#FBF1E5] to-[#F1D9BD]" };
  return (
    <Page>
      <PageHead tag="Contact" title="Tell us what you are working on." lead="We reply within five working days." />
      <div className="mt-16 grid lg:grid-cols-[1fr_1.3fr] gap-4 items-start">
        <div className="grid gap-4">
          {info.map(([Icon, h, v, href, tone]) => (
            <Reveal key={h} className={`rounded-[28px] p-7 flex gap-5 items-start ${tones[tone]}`}>
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${tone === "navy" ? "bg-white/10" : "bg-white/70"}`}><Icon className={`w-6 h-6 ${tone === "navy" ? "text-[#D4A574]" : "text-[#1A2B4A]"}`} strokeWidth={1.7} /></div>
              <div><div className={`text-sm font-semibold ${tone === "navy" ? "text-[#D4A574]" : "text-[#7a4d1f]"}`}>{h}</div>{href ? <a href={href} className="text-xl font-semibold tracking-tight hover:underline break-all">{v}</a> : <div className="text-xl font-semibold tracking-tight">{v}</div>}</div>
            </Reveal>
          ))}
          <Reveal><img src="/img/collaboration.jpg" alt="Three colleagues working through a task on a laptop" loading="lazy" className="w-full aspect-[4/3] object-cover rounded-[28px]" /></Reveal>
        </div>
        <Reveal><ContactForm key={topic + (plan || "")} defaultTopic={topic} defaultMessage={message} /></Reveal>
      </div>
    </Page>
  );
}
