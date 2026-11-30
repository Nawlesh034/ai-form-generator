import "./globals.css";
import Header from "./_components/Header";
// import { ClerkProvider } from "@clerk/nextjs/dist/types/components.server";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "@/components/ui/sonner"
export const metadata = {
  title: "AI Form Builder",
  description: "Create, publish, and manage forms with AI.",
};  //SEO purpose

export default function RootLayout({ children }) {
  const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);
  const app = (
    <html lang="en" data-theme='light'>
      <body>
        <Header clerkConfigured={clerkConfigured}/>
        <Toaster  richColors  />
        {children}</body>
    </html>
  );

  return clerkConfigured ? <ClerkProvider>{app}</ClerkProvider> : app;
}
