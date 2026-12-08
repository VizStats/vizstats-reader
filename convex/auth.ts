import Google from "@auth/core/providers/google";
import { convexAuth } from "@convex-dev/auth/server";

// Signing in is optional and only for keeping documents in the cloud. Google
// is the one way in. Its account chooser always shows, so someone who signed
// in with the wrong account and signs out is not handed straight back to it.
export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Google({ authorization: { params: { prompt: "select_account" } } }),
  ],
});
