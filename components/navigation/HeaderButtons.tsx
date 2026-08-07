"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

export default function HeaderButtons() {
  return (
    <div className="hidden items-center gap-3 lg:flex">

      {/* Sign In */}

      <Button
        asChild
        variant="ghost"
        className="
          rounded-xl
          px-5
          font-medium
          text-slate-700
          transition-all
          duration-300
          hover:bg-slate-100
          hover:text-sky-600
        "
      >
        <Link href="/portal/login">
          Sign In
        </Link>
      </Button>

      {/* Get Started */}

      <motion.div
        whileHover={{ y: -2, scale: 1.03 }}
        whileTap={{ scale: 0.98 }}
      >
        <Button
          asChild
          className="
            rounded-xl
            bg-gradient-to-r
            from-sky-600
            to-blue-700
            px-6
            py-6
            font-semibold
            shadow-lg
            shadow-sky-600/20
            transition-all
            duration-300
            hover:shadow-xl
            hover:shadow-sky-600/40
          "
        >
          <Link href="/consultation">
            Get Started
          </Link>
        </Button>
      </motion.div>

    </div>
  );
}