"use client";

import Link from "next/link";
import { FileText, ChevronDown } from "lucide-react";
import { useUser } from "./UserContext";

export function TopNav() {
  const { users, currentUser, setCurrentUserId } = useUser();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-slate-900 hover:opacity-85">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
            <FileText className="h-4 w-4" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold leading-none tracking-tight">Ajaia Docs</span>
            <span className="mt-0.5 text-[11px] text-slate-500 leading-none">
              Collaborative Workspace
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2.5">
          <span className="hidden text-xs font-medium text-slate-500 sm:inline">
            Acting as:
          </span>
          <div className="relative flex items-center">
            <span
              className="pointer-events-none absolute left-2.5 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
              style={{ backgroundColor: currentUser.avatarColor }}
            >
              {currentUser.name.charAt(0)}
            </span>
            <select
              aria-label="Switch active demo user"
              value={currentUser.id}
              onChange={(e) => setCurrentUserId(e.target.value)}
              className="h-9 cursor-pointer appearance-none rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-xs font-medium text-slate-800 transition hover:border-slate-300 hover:bg-white focus:border-blue-500 focus:outline-none"
            >
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name} ({user.roleLabel})
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-400" />
          </div>
        </div>
      </div>
    </header>
  );
}
