/**
 * Guest-only Google sign-in via Supabase Auth authorization-code PKCE.
 * The owner's separate password session is never read or modified here.
 * This requests identity-only scopes; it does NOT grant Gmail/Drive access.
 */
const GOOGLE_PKCE_KEY="vynix-guest-google-pkce-v1";
const GOOGLE_FLOW_TTL=10*60*1000;
const googleCallback=()=>window.location.origin+window.location.pathname;

export function googleGuestCallbackPresent():boolean {
  const url=new URL(window.location.href);
  return url.searchParams.has("code") ||
    (url.searchParams.has("error") && Boolean(sessionStorage.getItem(GOOGLE_PKCE_KEY)));
}

export async function beginGuestGoogleSignIn():Promise<void>{
  if(!guestAuthReady())throw new Error("Guest authentication is not configured.");
  if(!window.isSecureContext || !window.crypto?.subtle)
    throw new Error("Google sign-in requires HTTPS and a secure browser.");
  const bytes=new Uint8Array(32);
  window.crypto.getRandomValues(bytes);
  const verifier=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
  const digest=await window.crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier));
  const challenge=btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"");
  sessionStorage.setItem(GOOGLE_PKCE_KEY,JSON.stringify({verifier,createdAt:Date.now()}));
  const url=new URL(origin+"/auth/v1/authorize");
  url.searchParams.set("provider","google");
  url.searchParams.set("redirect_to",googleCallback());
  url.searchParams.set("code_challenge",challenge);
  url.searchParams.set("code_challenge_method","s256");
  window.location.assign(url.toString());
}

export async function completeGuestGoogleSignIn():Promise<GuestSession|null>{
  const url=new URL(window.location.href);
  const code=url.searchParams.get("code");
  const error=url.searchParams.get("error");
  if(!code && !error)return null;
  const pending=sessionStorage.getItem(GOOGLE_PKCE_KEY);
  // Clear sensitive callback params before any API/network call.
  url.searchParams.delete("code");
  url.searchParams.delete("error");
  url.searchParams.delete("error_code");
  url.searchParams.delete("error_description");
  window.history.replaceState(window.history.state,"",url.pathname+url.search+url.hash);
  sessionStorage.removeItem(GOOGLE_PKCE_KEY);
  if(!pending)throw new Error("Unexpected authentication callback. Please start Google login again.");
  let data:{verifier:string;createdAt:number};
  try{data=JSON.parse(pending);}catch{throw new Error("Google login session expired. Please try again.");}
  if(typeof data.verifier!=="string" || !/^[0-9a-f]{64}$/.test(data.verifier) ||
     !Number.isFinite(data.createdAt) || Date.now()-data.createdAt>GOOGLE_FLOW_TTL ||
     Date.now()<data.createdAt)
    throw new Error("Google login expired. Please try again.");
  if(error)throw new Error("Google sign-in was cancelled or denied. Please retry.");
  if(!code)throw new Error("Google did not return an authorization code.");
  const result=await authRequest("token?grant_type=pkce",{
    auth_code:code,code_verifier:data.verifier
  });
  if(typeof result.access_token!=="string" || typeof result.user?.id!=="string" ||
     typeof result.refresh_token!=="string")
    throw new Error("Google sign-in did not return a complete user session.");
  storeRefresh(result.refresh_token);
  return {accessToken:result.access_token,email:result.user.email||"",userId:result.user.id};
}
