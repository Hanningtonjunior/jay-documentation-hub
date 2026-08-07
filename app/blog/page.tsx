import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { JsonLd } from "@/components/json-ld";
import { SectionHeading } from "@/components/section-heading";
import { blogPosts } from "@/lib/data";
import { siteUrl } from "@/lib/utils";

export const metadata = {
  title: "Blog"
};

export default function BlogPage() {
  return (
    <section className="bg-muted px-4 py-20 sm:px-6 lg:px-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "Jay Documentation Hub Blog",
          url: siteUrl("/blog"),
          blogPost: blogPosts.map((post) => ({
            "@type": "BlogPosting",
            headline: post.title,
            datePublished: post.date,
            url: siteUrl(`/blog#${post.slug}`),
            description: post.excerpt
          }))
        }}
      />
      <SectionHeading
        eyebrow="Blog"
        title="Travel guides, visa guides and regional updates"
        description="The MVP ships with sample articles and Supabase-ready CMS tables for publishing live posts."
      />
      <div className="mx-auto mt-12 grid max-w-7xl gap-6 md:grid-cols-3">
        {blogPosts.map((post) => (
          <Card key={post.slug}>
            <CardHeader>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">{post.category}</p>
              <CardTitle>{post.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-6 text-slate-600">{post.excerpt}</p>
              <Link href={`/blog#${post.slug}`} className="mt-5 inline-block text-sm font-semibold text-primary">
                Read guide
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
