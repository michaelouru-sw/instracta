import { useSearchParams } from "react-router-dom";
import { Page, PageHead } from "@/components/site/parts";
import ContactForm, { TOPICS, TOPIC_BY_KEY } from "@/components/site/ContactForm";
import { CONTACT_EMAIL, CONTACT_PHONE } from "@/lib/site";

export default function Contact() {
  const [params] = useSearchParams();
  const topic = TOPIC_BY_KEY[params.get("topic")] || TOPICS[0];
  return (
    <Page>
      <PageHead tag="Contact" title="Tell us what you are working on." />
      <p className="mt-4 text-[#6e6e73]">Eagle House, Ndemi Road, Kilimani, Nairobi · P.O. Box 55888-00100<br />{CONTACT_EMAIL} · {CONTACT_PHONE}</p>
      <div className="mt-10 max-w-xl"><ContactForm key={topic} defaultTopic={topic} /></div>
    </Page>
  );
}
