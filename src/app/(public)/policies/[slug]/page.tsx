import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Box } from "@/components/ui/box";
import { PolicyDocumentView } from "@/components/policies/policy-document-view";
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

          <Box className="mt-6">
            <PolicyDocumentView document={policy} />
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
