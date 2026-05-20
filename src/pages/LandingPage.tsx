import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, CreditCard, Palette, Trophy, Upload, User, Users } from "lucide-react";
import { Link } from "react-router-dom";

export function LandingPage() {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const bgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      setMousePos({ x, y });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <div className="relative min-h-[100dvh] overflow-hidden">
      {/* Parallax Background */}
      <div
        ref={bgRef}
        className="absolute inset-0 scale-105"
        style={{
          backgroundImage: "url(/bg/lobby.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          transform: `translate(${mousePos.x * -8}px, ${mousePos.y * -8}px) scale(1.05)`,
          transition: "transform 0.15s ease-out",
        }}
      />
      <div className="absolute inset-0 bg-[#0B1120]/70" />

      {/* Floating top-right links */}
      <div className="absolute right-4 top-4 z-20 flex items-center gap-3 sm:right-6 sm:top-6">
        <Link
          to="/leaderboard"
          className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-[#94A3B8] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F1F5F9]"
        >
          <Trophy className="size-4" />
          <span className="hidden lg:inline">Leaderboard</span>
        </Link>
        <Link
          to="/profile"
          className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-[#94A3B8] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F1F5F9]"
        >
          <User className="size-4" />
          <span className="hidden lg:inline">Profile</span>
        </Link>
        <Link
          to="/billing"
          className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-[#94A3B8] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F1F5F9]"
        >
          <CreditCard className="size-4" />
          <span className="hidden lg:inline">Billing</span>
        </Link>
        <Link
          to="/uploads"
          className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-[#94A3B8] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F1F5F9]"
        >
          <Upload className="size-4" />
          <span className="hidden lg:inline">Uploads</span>
        </Link>
        <Link
          to="/cosmetics"
          className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-[#94A3B8] transition-colors hover:border-[#3B82F6]/50 hover:text-[#F1F5F9]"
        >
          <Palette className="size-4" />
          <span className="hidden sm:inline">Cosmetics</span>
        </Link>
      </div>

      {/* Content */}
      <div className="relative z-10 flex min-h-[100dvh] flex-col">
        <div className="flex flex-1 items-center justify-center px-4 pb-24 pt-20">
          <div className="w-full max-w-[600px] text-center">
            {/* Title */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
            >
              <h1 className="text-4xl font-black uppercase tracking-[3px] text-[#F1F5F9] sm:text-5xl sm:tracking-[6px] lg:text-6xl">
                Chess Royale
              </h1>
              <div className="mx-auto mt-4 h-0.5 w-16 bg-[#F59E0B]" />
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="mt-4 text-base text-[#94A3B8] sm:text-lg"
            >
              Auto-Battle Chess Arena
            </motion.p>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.6 }}
              className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#64748B]"
            >
              Host a playoff room, invite guests with a code, draft a hidden
              roster, and watch AI play your matches until one champion remains.
            </motion.p>

            {/* Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="mt-10 flex flex-col items-center gap-3 sm:mt-12 sm:gap-4"
            >
              <Link
                to="/create"
                className="flex w-full max-w-[320px] items-center justify-center gap-2 rounded-lg border-2 border-[#3B82F6] bg-[#3B82F6] py-4 text-lg font-bold tracking-wide text-[#F1F5F9] transition-all duration-150 hover:border-[#2563EB] hover:bg-[#2563EB] active:scale-[0.97] sm:py-5 sm:text-xl"
              >
                Create Room
                <ArrowRight className="size-5" />
              </Link>

              <Link
                to="/join"
                className="flex w-full max-w-[320px] items-center justify-center gap-2 rounded-lg border-2 border-[#1E293B] bg-transparent py-3.5 text-base font-bold text-[#94A3B8] transition-all duration-150 hover:border-[#3B82F6] hover:text-[#F1F5F9] active:scale-[0.97] sm:py-4"
              >
                Join Room
                <Users className="size-5" />
              </Link>
            </motion.div>
          </div>
        </div>

      </div>
    </div>
  );
}
