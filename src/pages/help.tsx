import { BookOpen, LifeBuoy, Users } from "lucide-react";
import { Accordion, Button } from "@heroui/react";
import { SectionCard } from "../components/widgets";
import { faqs } from "../data/mock";

const resources = [
  {
    title: "Documentation",
    body: "Read the docs, guides, and API reference to get up and running.",
    icon: BookOpen,
  },
  {
    title: "Community",
    body: "Join the community to ask questions, share tips, and connect with other users.",
    icon: Users,
  },
  {
    title: "Contact support",
    body: "Get help from our support team. We reply within one business day.",
    icon: LifeBuoy,
  },
];

export default function HelpPage() {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 md:grid-cols-3">
        {resources.map(({ title, body, icon: Icon }) => (
          <div
            key={title}
            className="card-surface flex flex-col gap-3 rounded-2xl border border-border/70 bg-surface p-4"
          >
            <div className="grid size-9 place-items-center rounded-xl bg-accent-soft text-accent-soft-foreground">
              <Icon className="size-4.5" strokeWidth={1.9} />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-sm font-semibold">{title}</h2>
              <p className="text-xs leading-relaxed text-muted">{body}</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              className="mt-auto self-start"
              onPress={() => {
                const urls: Record<string, string> = {
                  Documentation: "https://dawnform.example.com/docs",
                  Community: "https://dawnform.example.com/community",
                  "Contact support": "mailto:support@example.com",
                };
                const url = urls[title];
                if (url.startsWith("mailto:")) {
                  window.location.href = url;
                } else {
                  window.open(url, "_blank", "noopener");
                }
              }}
            >
              Open
            </Button>
          </div>
        ))}
      </div>

      <SectionCard title="Frequently asked questions">
        <Accordion className="w-full">
          {faqs.map((item, i) => (
            <Accordion.Item key={item.q} id={`faq-${i}`}>
              <Accordion.Heading>
                <Accordion.Trigger>
                  {item.q}
                  <Accordion.Indicator />
                </Accordion.Trigger>
              </Accordion.Heading>
              <Accordion.Panel>
                <Accordion.Body>{item.a}</Accordion.Body>
              </Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion>
      </SectionCard>

      <div className="card-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-surface p-4">
        <div>
          <p className="text-sm font-semibold">Still stuck?</p>
          <p className="text-xs text-muted">
            Email us at{" "}
            <a className="text-accent-text underline underline-offset-2" href="mailto:support@example.com">
              support@example.com
            </a>
          </p>
        </div>
        <Button
          size="sm"
          variant="primary"
          onPress={() => (window.location.href = "mailto:support@example.com")}
        >
          Contact support
        </Button>
      </div>
    </div>
  );
}
