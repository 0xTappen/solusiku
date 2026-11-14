import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { ExternalAccountClient } from "google-auth-library";
import type { IdentityPoolClientOptions } from "google-auth-library/build/src/auth/identitypoolclient";
import { getVercelOidcToken } from "@vercel/oidc";

function getFirebaseApp() {
  const existing = getApps()[0];
  if (existing) return existing;
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const serviceAccountEmail = process.env.GCP_WIF_SERVICE_ACCOUNT_EMAIL;
  const audience = process.env.GCP_WIF_AUDIENCE;
  const vercelOidcAudience = process.env.VERCEL_OIDC_AUDIENCE;
  const missing = [
    ["FIREBASE_PROJECT_ID", projectId],
    ["GCP_WIF_SERVICE_ACCOUNT_EMAIL", serviceAccountEmail],
    ["GCP_WIF_AUDIENCE", audience],
    ["VERCEL_OIDC_AUDIENCE", vercelOidcAudience],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name);
  if (missing.length)
    throw new Error(
      `Firebase Admin WIF configuration is incomplete; missing: ${missing.join(", ")}`,
    );

  const client = ExternalAccountClient.fromJSON({
    type: "external_account",
    audience,
    subject_token_type: "urn:ietf:params:oauth:token-type:id_token",
    token_url: "https://sts.googleapis.com/v1/token",
    service_account_impersonation_url: `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${serviceAccountEmail}:generateAccessToken`,
    scopes: ["https://www.googleapis.com/auth/cloud-platform"],
    subject_token_supplier: {
      getSubjectToken: async () =>
        getVercelOidcToken({ audience: vercelOidcAudience }),
    },
  } as IdentityPoolClientOptions);
  if (!client)
    throw new Error("Firebase Admin WIF client could not initialize");

  return initializeApp({
    credential: {
      getAccessToken: async () => {
        const result = await client.getAccessToken();
        if (!result.token)
          throw new Error("Firebase Admin WIF access token unavailable");
        const expiresAt =
          (result.res?.data as { expiry_date?: number } | undefined)
            ?.expiry_date ?? Date.now() + 3600_000;
        return {
          access_token: result.token,
          expires_in: Math.max(1, Math.floor((expiresAt - Date.now()) / 1000)),
        };
      },
    },
    projectId,
  });
}

export function getFirebaseAdminApp() {
  return getFirebaseApp();
}

export async function verifyFirebaseIdToken(token: string) {
  return getAuth(getFirebaseApp()).verifyIdToken(token, true);
}
