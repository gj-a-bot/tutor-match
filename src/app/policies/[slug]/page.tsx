import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Box } from "@/components/ui/box";
import { POLICIES, POLICY_SLUGS } from "@/lib/policies";

interface PageProps {
  params: { slug: string };
}

export function generateStaticParams() {
  return POLICY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const policy = POLICIES[params.slug];
  if (!policy) return {};

  return {
    title: `${policy.title} - 优学家教`,
    description: policy.intro[0],
  };
}

export default function PolicyPage({ params }: PageProps) {
  const policy = POLICIES[params.slug];

  if (!policy) {
    notFound();
  }

  return (
    <Box className="bg-boss-light py-10 sm:py-12">
      <Box className="mx-auto max-w-4xl px-4 lg:px-8">
        <Link
          href="/"
          className="mb-4 inline-block text-sm text-[#00BE6E] hover:underline"
        >
          ← 返回首页
        </Link>
        <Box className="rounded-2xl border bg-white p-6 shadow-card sm:p-8">
          <h1 className="text-3xl font-bold text-boss-dark">{policy.title}</h1>

          <Box className="mt-4 space-y-2">
            {policy.intro.map((paragraph) => (
              <p key={paragraph} className="text-sm leading-7 text-gray-600">
                {paragraph}
              </p>
            ))}
          </Box>

          <Box className="mt-8 space-y-8">
            {policy.sections.map((section) => (
              <section key={section.title}>
                <h2 className="text-xl font-semibold text-boss-dark">{section.title}</h2>
                {section.intro && (
                  <p className="mt-3 text-sm leading-7 text-gray-600">{section.intro}</p>
                )}
                {section.items && (
                  <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm leading-7 text-gray-600">
                    {section.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ol>
                )}
                {section.bullets && (
                  <ul className="mt-3 space-y-2 pl-1 text-sm leading-7 text-gray-600">
                    {section.bullets.map((item) => (
                      <li key={item} className="flex gap-2">
                        <span className="text-[#00BE6E]">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
