import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

export const { handlers, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider !== "google") return true;

      try {
        console.log("[LOG] Verifying Google token")
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/auth/google`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              id_token: account.id_token,
            }),
          },
        );

        if (!response.ok) return false;
        const data = await response.json();
        user.backendToken = data.token;
        console.log("[LOG] Token Verified (Success)")
        return true;
      } catch {
        console.log("[LOG] Token Verified (Failure)")
        return false;
      }
    },
    async jwt({ token, user }) {
      if (user?.backendToken) {
        console.log("[LOG] Setting Backend Token")
        token.backendToken = user.backendToken;
      }

      return token;
    },
    async session({ session, token }) {
      console.log("[LOG] --- Setting session as Backend token")
      session.user.backendToken = token.backendToken;

      return session;
    },
  },
  events: {
    async signIn({ user, account }) {
      if (account?.provider === "google" && user.backendToken) {
      }
    },
  },
});

export const { GET, POST } = handlers;
