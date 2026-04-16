import type { NextAuthConfig } from "next-auth";

// Edge-compatible config — no database imports.
// Used in middleware only.
export const authConfig = {
  session: { strategy: "jwt" },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        token.role = (user as any).role;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        token.stripeOnboarded = (user as any).stripeOnboarded ?? false;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role;
      session.user.stripeOnboarded = token.stripeOnboarded;
      return session;
    },
  },
  pages: {
    signIn: "/auth/signin",
    newUser: "/dashboard",
  },
} satisfies NextAuthConfig;
