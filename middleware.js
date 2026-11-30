import { NextResponse } from "next/server";
import { clerkMiddleware,createRouteMatcher } from "@clerk/nextjs/server";


const isProtectedRoute = createRouteMatcher([
   '/dashboard'  // protected route
   
  ]);

  
const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);

export default clerkConfigured
  ? clerkMiddleware((auth, req) => {
      if (isProtectedRoute(req)) auth().protect();
    })
  : (req) => isProtectedRoute(req)
    ? NextResponse.redirect(new URL("/?setup=auth", req.url))
    : NextResponse.next();
export const config = {
   matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
