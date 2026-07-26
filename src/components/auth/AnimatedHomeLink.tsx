import { ArrowLeft, House } from "lucide-react";
import { Link } from "react-router-dom";

export function AnimatedHomeLink() {
  return (
    <Link
      to="/"
      aria-label="Go to home page"
      className="group inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-white px-3 py-2 text-sm font-semibold text-slate-800 shadow-[0_8px_24px_-12px_rgba(5,150,105,0.55)] transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 hover:shadow-[0_12px_28px_-12px_rgba(5,150,105,0.7)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-100"
    >
      <span className="relative grid h-8 w-8 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-105">
        <House className="h-4 w-4 transition-all duration-300 group-hover:scale-0 group-hover:opacity-0" />
        <ArrowLeft className="absolute h-4 w-4 translate-x-4 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
      </span>
      <span className="pr-1">Home</span>
    </Link>
  );
}
