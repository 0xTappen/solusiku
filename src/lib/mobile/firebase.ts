import { createRemoteJWKSet, jwtVerify } from "jose";

const jwks = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);

export async function provisionFirebaseUser(email: string, password: string) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const apiKey = process.env.FIREBASE_WEB_API_KEY;
  if (!projectId || !apiKey) {
    throw new Error("Firebase Auth configuration is incomplete.");
  }

  const payload = { email, password, returnSecureToken: true };
  const signIn = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    },
  );
  if (signIn.ok) {
    const result = (await signIn.json()) as { localId?: string };
    if (result.localId) return result.localId;
    throw new Error("Firebase Auth returned no user ID.");
  }

  const signInError = (await signIn.json().catch(() => ({}))) as {
    error?: { message?: string };
  };

  // Identity Toolkit may mask unknown users and incorrect passwords with the
  // same response. The caller has already validated the password against the
  // canonical Solusiku account. Provision a matching Firebase identity if
  // possible; never implicitly overwrite an existing Firebase account.
  if (
    signInError.error?.message !== "EMAIL_NOT_FOUND" &&
    signInError.error?.message !== "INVALID_PASSWORD" &&
    signInError.error?.message !== "INVALID_LOGIN_CREDENTIALS"
  ) {
    throw new Error("Firebase Auth sign-in request failed.");
  }

  const signUp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    },
  );
  const result = (await signUp.json().catch(() => ({}))) as {
    localId?: string;
    error?: { message?: string };
  };
  if (signUp.ok && result.localId) return result.localId;
  if (result.error?.message === "EMAIL_EXISTS") {
    throw new Error("FIREBASE_ACCOUNT_LINK_REQUIRED");
  }
  throw new Error("Firebase Auth account provisioning failed.");
}

export async function verifyFirebaseIdToken(token: string) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error("FIREBASE_PROJECT_ID is not configured.");
  const { payload } = await jwtVerify(token, jwks, {
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
  });
  if (typeof payload.sub !== "string" || !payload.sub) {
    throw new Error("Firebase ID token has no user ID.");
  }
  return { ...payload, uid: payload.sub };
}
