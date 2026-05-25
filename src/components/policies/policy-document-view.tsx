import { Box } from "@/components/ui/box";
import type { PolicyDocument } from "@/lib/policies/types";

export function PolicyDocumentView({ document }: { document: PolicyDocument }) {
  return (
    <Box className="space-y-6 text-sm leading-7 text-gray-600">
      <Box className="space-y-2">
        {document.intro.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </Box>

      {document.sections.map((section) => (
        <section key={section.title}>
          <h2 className="text-base font-semibold text-boss-dark">{section.title}</h2>
          {section.intro && <p className="mt-2">{section.intro}</p>}
          {section.items && (
            <ol className="mt-2 list-decimal space-y-2 pl-5">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          )}
          {section.bullets && (
            <ul className="mt-2 space-y-1.5">
              {section.bullets.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="shrink-0 text-[#00BE6E]">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </Box>
  );
}
