"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { ArrowRight, Clock, Tag } from "lucide-react";

const POSTS = [
  {
    id: 1,
    slug: "top-10-bali-hidden-gems-2026",
    title: "10 Hidden Gems in Bali That Most Tourists Miss in 2026",
    excerpt: "Beyond the rice terraces and temple crowds lie secret waterfalls, black-sand beaches, and jungle villages that will redefine your Bali experience.",
    image: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=900&q=85&auto=format&fit=crop",
    category: "Destination Guide",
    categoryColor: "bg-blue-100 text-blue-700",
    author: "Chloe Bennett",
    authorInitials: "CB",
    authorBg: "from-blue-500 to-blue-700",
    readTime: "6 min read",
    date: "June 18, 2026",
  },
  {
    id: 2,
    slug: "business-class-upgrade-secrets",
    title: "How to Upgrade to Business Class Without Spending a Fortune",
    excerpt: "Airline loyalty programmes, bid upgrades, and strategic timing — our senior flight advisor shares the inside secrets that work in 2026.",
    image: "https://images.unsplash.com/photo-1530789253388-582c481c54b0?w=700&q=85&auto=format&fit=crop",
    category: "Travel Hacks",
    categoryColor: "bg-purple-100 text-purple-700",
    author: "Marcus Webb",
    authorInitials: "MW",
    authorBg: "from-purple-500 to-purple-700",
    readTime: "8 min read",
    date: "June 10, 2026",
  },
  {
    id: 3,
    slug: "schengen-visa-first-timer-guide",
    title: "The Complete First-Timer's Guide to the Schengen Visa",
    excerpt: "A step-by-step walkthrough of every document you need, common mistakes to avoid, and how to get approved on your first application.",
    image: "https://images.unsplash.com/photo-1501854140801-50d01698950b?w=700&q=85&auto=format&fit=crop",
    category: "Visa Guides",
    categoryColor: "bg-teal-100 text-teal-700",
    author: "Nadia Kowalski",
    authorInitials: "NK",
    authorBg: "from-teal-500 to-teal-700",
    readTime: "10 min read",
    date: "June 3, 2026",
  },
];

function FeaturedCard({ post }: { post: typeof POSTS[0] }) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <motion.article
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="group relative overflow-hidden rounded-2xl h-full min-h-[460px] cursor-pointer"
    >
      {/* Full-bleed image */}
      <img src={post.image} alt={post.title}
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
      {/* Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />

      {/* Content at bottom */}
      <div className="absolute bottom-0 left-0 right-0 p-7">
        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold mb-3 ${post.categoryColor}`}>
          <Tag className="w-3 h-3" />{post.category}
        </span>
        <h3 className="text-xl sm:text-2xl font-extrabold text-white leading-snug mb-3 group-hover:text-blue-200 transition-colors duration-200">
          {post.title}
        </h3>
        <p className="text-white/70 text-sm leading-relaxed mb-5 line-clamp-2">{post.excerpt}</p>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`w-7 h-7 rounded-full bg-gradient-to-br ${post.authorBg} flex items-center justify-center text-white text-xs font-bold`}>
              {post.authorInitials}
            </div>
            <div>
              <p className="text-white text-xs font-semibold">{post.author}</p>
              <p className="text-white/50 text-xs">{post.date}</p>
            </div>
          </div>
          <motion.a
            href={`/blog/${post.slug}`}
            whileHover={{ x: 4 }}
            className="flex items-center gap-1.5 text-blue-300 text-xs font-bold hover:text-blue-200 transition-colors"
          >
            Read Article <ArrowRight className="w-3.5 h-3.5" />
          </motion.a>
        </div>
      </div>
    </motion.article>
  );
}

function SideCard({ post, index }: { post: typeof POSTS[0]; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });

  return (
    <motion.article
      ref={ref}
      initial={{ opacity: 0, x: 20 }}
      animate={isInView ? { opacity: 1, x: 0 } : {}}
      transition={{ duration: 0.55, delay: index * 0.1 }}
      className="group flex gap-4 bg-white rounded-2xl p-4 border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-100 transition-all duration-300 cursor-pointer"
    >
      {/* Thumbnail */}
      <div className="relative w-24 h-24 rounded-xl overflow-hidden shrink-0">
        <img src={post.image} alt={post.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
      </div>

      {/* Text */}
      <div className="flex flex-col justify-between min-w-0 flex-1 py-0.5">
        <div>
          <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold mb-2 ${post.categoryColor}`}>{post.category}</span>
          <h3 className="text-sm font-bold text-slate-900 leading-snug group-hover:text-blue-600 transition-colors duration-200 line-clamp-2">
            {post.title}
          </h3>
        </div>
        <div className="flex items-center gap-2 mt-2 text-xs text-slate-400">
          <Clock className="w-3 h-3" />
          <span>{post.readTime}</span>
          <span>·</span>
          <span>{post.date}</span>
        </div>
      </div>
    </motion.article>
  );
}

export function LatestBlog() {
  const titleRef = useRef<HTMLDivElement>(null);
  const isTitleInView = useInView(titleRef, { once: true });

  return (
    <section className="py-24 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div ref={titleRef} className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <div>
            <motion.span initial={{ opacity: 0 }} animate={isTitleInView ? { opacity: 1 } : {}} transition={{ duration: 0.5 }}
              className="inline-block text-xs font-bold text-blue-600 uppercase tracking-[0.22em] mb-3">
              Travel Journal
            </motion.span>
            <motion.h2 initial={{ opacity: 0, y: 16 }} animate={isTitleInView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.55, delay: 0.1 }}
              className="text-3xl sm:text-4xl font-extrabold text-slate-900">
              Latest from the <span className="text-blue-600">Blog</span>
            </motion.h2>
          </div>
          <motion.a href="/blog" initial={{ opacity: 0 }} animate={isTitleInView ? { opacity: 1 } : {}} transition={{ duration: 0.5, delay: 0.2 }}
            className="flex items-center gap-2 text-blue-600 font-semibold text-sm hover:gap-3 transition-all duration-200 shrink-0">
            View all articles <ArrowRight className="w-4 h-4" />
          </motion.a>
        </div>

        {/* Editorial layout: featured left (60%) + 2 stacked right (40%) */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Featured */}
          <div className="lg:col-span-3">
            <FeaturedCard post={POSTS[0]} />
          </div>

          {/* 2 sidebar posts */}
          <div className="lg:col-span-2 flex flex-col gap-4 justify-between">
            {POSTS.slice(1).map((post, i) => (
              <SideCard key={post.id} post={post} index={i} />
            ))}

            {/* Browse more link */}
            <motion.a href="/blog"
              whileHover={{ x: 4 }}
              className="flex items-center gap-2 text-blue-600 font-semibold text-sm self-start mt-2">
              Browse all articles <ArrowRight className="w-4 h-4" />
            </motion.a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default LatestBlog;
