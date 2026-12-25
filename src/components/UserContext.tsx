"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { DEFAULT_USER_ID, SEED_USERS } from "@/lib/seed";
import { User } from "@/lib/types";

const STORAGE_KEY = "ajaia_docs_active_user";

interface UserContextValue {
  users: User[];
  currentUser: User;
  setCurrentUserId: (userId: string) => void;
  apiFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>(SEED_USERS);
  const [currentUserId, setCurrentUserIdState] = useState<string>(DEFAULT_USER_ID);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && SEED_USERS.some((u) => u.id === saved)) {
      setCurrentUserIdState(saved);
    }

    fetch("/api/users")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { users?: User[] } | null) => {
        if (data?.users && data.users.length > 0) {
          setUsers(data.users);
        }
      })
      .catch(() => {
        // Keep seeded fallback list if offline
      });
  }, []);

  const setCurrentUserId = useCallback((userId: string) => {
    setCurrentUserIdState(userId);
    window.localStorage.setItem(STORAGE_KEY, userId);
  }, []);

  const currentUser = users.find((u) => u.id === currentUserId) ?? users[0] ?? SEED_USERS[0];

  const apiFetch = useCallback(
    (input: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      headers.set("x-user-id", currentUser.id);
      return fetch(input, { ...init, headers });
    },
    [currentUser.id]
  );

  return (
    <UserContext.Provider value={{ users, currentUser, setCurrentUserId, apiFetch }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser(): UserContextValue {
  const ctx = useContext(UserContext);
  if (!ctx) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return ctx;
}
