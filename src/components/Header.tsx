import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/supabase/user";
import { AccountMenu } from "./AccountMenu";
import { NavLinks, NavLinksStatic } from "./NavLinks";

export function Header() {
  return (
    <header className="border-b border-slate-200 bg-white print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 px-6 py-2">
        <Link href="/" className="shrink-0 py-3">
          {/*
            width/height are the file's real size (982×160); Next.js uses them to keep the shape
            and reserve the space. The CSS height (h-8 / h-9) sets the size it's actually shown at.
            alt="RailSetu" is what screen readers announce, since the name is part of the image.
          */}
          <Image
            src="/images/railsetu-logo.png"
            alt="RailSetu"
            width={982}
            height={160}
            loading="eager"
            className="h-8 w-auto sm:h-9"
          />
        </Link>

        {/*
          NavLinks reads the current URL to underline the active link. With this project's
          `cacheComponents` setting, anything that reads the URL must sit inside <Suspense>.
          The fallback is the same links without an underline, so nothing jumps around.
        */}
        <Suspense fallback={<NavLinksStatic />}>
          <NavLinks />
        </Suspense>

        {/*
          Who's logged in comes from this visitor's cookie, so it's worked out per visit inside
          <Suspense>. Until it arrives, the plain "Log in" button shows.
        */}
        <Suspense fallback={<LoginButton />}>
          <Account />
        </Suspense>
      </div>
    </header>
  );
}

async function Account() {
  const user = await getCurrentUser();
  return user ? <AccountMenu name={user.name} email={user.email} /> : <LoginButton />;
}

function LoginButton() {
  return (
    <Link
      href="/login"
      className="rounded-lg bg-navy-900 px-6 py-3 text-sm font-medium text-white hover:bg-navy-800"
    >
      Log in
    </Link>
  );
}
