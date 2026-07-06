"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getMe, logout } from "@/lib/api";
import { toast } from "sonner";
import { useSession, signOut } from "next-auth/react";

interface User {
  _id: string;
  fullName: string;
  email: string;
}

export default function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { data: session, status } = useSession();

  useEffect(() => {
    const fetchUser = async () => {
      // If NextAuth session exists (Google Sign-In), use that data
      if (status === "authenticated" && session?.user) {
        setUser({
          _id: session.user.email || "",
          fullName: session.user.name || "User",
          email: session.user.email || "",
        });
        setIsLoading(false);
        return;
      }

      // Otherwise, fetch from JWT API (for email/password login)
      if (status !== "loading") {
        try {
          const userData = await getMe();
          setUser(userData);
        } catch (error) {
          console.error("Failed to fetch user:", error);
        } finally {
          setIsLoading(false);
        }
      }
    };

    fetchUser();
  }, [status, session]);

  const handleLogout = async () => {
    try {
      // If using NextAuth (Google Sign-In), sign out with NextAuth
      if (status === "authenticated") {
        await signOut({ callbackUrl: "/login" });
      } else {
        // Otherwise, remove JWT token (email/password login)
        logout()
        toast.success("Successfully logged out!", {
          description: "You have been signed out.",
        });
        router.push("/login");
      }
    } catch (error) {
      toast.error("Logout failed", {
        description: "Please try again later.",
      });
    }
  };

  if (isLoading) {
    return (
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="text-xl font-bold text-gray-900">Dashboard</div>
            <div className="text-sm text-gray-500">Loading...</div>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo/Title */}
          <div className="text-xl font-bold text-gray-900">
            Dashboard
          </div>

          {/* User Info and Logout */}
          {user && (
            <div className="flex items-center gap-4">
              {/* User Info */}
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">
                    {user.fullName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {user.email}
                  </p>
                </div>
              </div>

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors duration-200"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}