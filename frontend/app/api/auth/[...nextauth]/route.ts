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
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        try {
          const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/google`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              email: user.email,
              fullName: user.name,
              image: user.image,
            }),
          });

          const data = await response.json();
          
          if (data.token) {
            user.backendToken = data.token;
          }
        } catch (error) {
          console.error('Error syncing with backend:', error);
        }
      }
      return true;
    },
    async jwt({ token, user, account }) {
      if (user && user.backendToken) {
        token.backendToken = user.backendToken;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.backendToken && session.user) {
        session.user.backendToken = token.backendToken;
      }
      return session;
    },
  },
});

export const { GET, POST } = handlers;
