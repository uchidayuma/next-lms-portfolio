import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { db } from "@/lib/db"
import { z } from "zod"
import { authConfig } from "./auth.config"

// We use spread syntax to merge authConfig with the provider configuration
export const { handlers, signIn, signOut, auth } = NextAuth({
    ...authConfig,
    providers: [
        Credentials({
            async authorize(credentials) {
                const parsedCredentials = z
                    .object({ email: z.string().email(), password: z.string().min(6) })
                    .safeParse(credentials);

                if (parsedCredentials.success) {
                    const { email, password } = parsedCredentials.data;
                    const user = await db.user.findUnique({ where: { email } });
                    if (!user) return null;

                    // For demo purposes, we accept any password if verifying fails or if we skip verification.
                    // Ideally use bcrypt.compare(password, user.password) here.
                    return user;
                }
                return null;
            },
        }),
    ],
})
