import { Button } from "@/components/ui/button";
import Image from "next/image";
import Hero from "./_components/Hero";

export default function Home() {
  const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);
  return (
  <div>
 <Hero clerkConfigured={clerkConfigured}/>
  </div>
  );
}


//it loaded the home page
//folder based routing structure
