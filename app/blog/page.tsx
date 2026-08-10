import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { JsonLd } from "@/components/json-ld";
import { SectionHeading } from "@/components/section-heading";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { siteUrl } from "@/lib/utils";

export const metadata = { title: "Blog" };
export const dynamic = "force-dynamic";

type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  published_at: string | null;
  created_at: string;
};

async function getPublishedPosts(): Promise<BlogPost[]> {
  try {
    const { data, error } = await createSupabaseAdminClient()
      .from("blog_posts")
      .select("slug, title, excerpt, content, category, published_at, created_at")
      .eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false });
    return error ? [] : data || [];
  } catch {
    return [];
  }
}

export default async function BlogPage() {
  const posts = await getPublishedPosts();
  return (
    <section className="bg-muted px-4 py-20 sm:px-6 lg:px-8">
      {posts.length ? <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "Blog",
        name: "Jay Documentation Hub Blog",
        url: siteUrl("/blog"),
        blogPost: posts.map((post) => ({
          "@type": "BlogPosting",
          headline: post.title,
          datePublished: post.published_at || post.created_at,
          url: siteUrl(`/blog#${post.slug}`),
          description: post.excerpt,
        })),
      }} /> : null}
      <SectionHeading
        eyebrow="Blog"
        title="Travel guides, visa guides and regional updates"
        description="Published guidance and updates from Jay Documentation Hub."
      />
      <div className="mx-auto mt-12 grid max-w-7xl gap-6 md:grid-cols-3">
        {posts.map((post) => (
          <Card key={post.slug} id={post.slug} className="scroll-mt-24">
            <CardHeader>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">{post.category}</p>
              <CardTitle>{post.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-6 text-slate-600">{post.excerpt}</p>
              <details className="mt-5 text-sm leading-6 text-slate-700">
                <summary className="cursor-pointer font-semibold text-primary">Read guide</summary>
                <div className="mt-3 whitespace-pre-wrap">{post.content}</div>
              </details>
            </CardContent>
          </Card>
        ))}
        {!posts.length ? <p className="md:col-span-3 rounded-lg border bg-white p-6 text-center text-sm text-slate-600">No published guides are available yet.</p> : null}
      </div>
    </section>
  );
}
