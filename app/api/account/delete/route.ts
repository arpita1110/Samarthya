import { NextResponse } from "next/server";
import { createServerSupabase, createServiceSupabase } from "@/lib/supabase/server";
import { checkRateLimit, getEndpointLimit } from "@/lib/rate-limit";

// Account deletion — the privacy policy promises it, this route delivers it.
// Security model:
//  - The caller must present a valid session (getUser() validates the JWT
//    server-side); the route deletes ONLY that user's own account.
//  - auth.admin.deleteUser needs the service role, so deletion happens via the
//    service client; profiles and logging rows cascade via ON DELETE CASCADE.
//  - A tight rate limit prevents scripted self-deletion abuse.
export async function DELETE() {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rateCheck = await checkRateLimit(
      user.id,
      "account-delete",
      getEndpointLimit("account-delete")
    );
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: rateCheck.message },
        {
          status: 429,
          headers: { "Retry-After": String(Math.ceil(rateCheck.retryAfterMs / 1000)) },
        }
      );
    }

    const service = await createServiceSupabase();
    const { error } = await service.auth.admin.deleteUser(user.id);
    if (error) {
      console.error("Account deletion failed:", error.message);
      return NextResponse.json(
        { error: "Could not delete your account. Please try again." },
        { status: 500 }
      );
    }

    // The user's auth row is gone; explicitly sign out to clear the session
    // cookies in this response as well.
    await supabase.auth.signOut();

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Account deletion error:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: "Could not delete your account. Please try again." },
      { status: 500 }
    );
  }
}
