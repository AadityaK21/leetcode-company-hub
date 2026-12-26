import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import lake from "@/assets/lake.jpg";
import { Logo } from "@/components/logo";
import { AuthCard } from "@/components/auth/auth-card";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="grid grid-cols-1 min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-clip bg-[#0c1412] text-[#f5f2e9] lg:block">
        <Image src={lake} alt="" fill priority sizes="50vw" placeholder="blur" className="settle object-cover object-[30%_50%]" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/20 to-black/40" />
        <div className="relative flex h-full flex-col justify-between p-10">
          <p className="headline max-w-lg text-6xl xl:text-7xl">Pick up where you left off.</p>
          <p className="max-w-sm text-sm font-medium text-white/85">
            Your solved questions, notes and revision dates are saved to your account.
          </p>
        </div>
      </div>
      <div className="flex items-center justify-center p-5 sm:p-10">
        <div className="page-enter w-full max-w-sm">
          <Link href="/" className="mb-10 inline-flex" aria-label="CompanyHub home">
            <Logo size={34} />
          </Link>
          <h1 className="sr-only">Sign in to CompanyHub</h1>
          <Suspense>
            <AuthCard />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
