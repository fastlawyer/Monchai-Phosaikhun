import { initializeApp, getApp, getApps } from "firebase/app";
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from "firebase/auth";
import firebaseConfig from "../../firebase-applet-config.json";

// Initialize Firebase lazily to prevent crashing if config is missing
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

const provider = new GoogleAuthProvider();
provider.addScope("https://www.googleapis.com/auth/spreadsheets");

let cachedAccessToken: string | null = null;
let isSigningIn = false;

// Load cached token from session memory if available (sessionStorage is okay for persistent sessions if required, but guideline says: "Do NOT store in localStorage or sessionStorage. Use in-memory caching.")
// We will strictly follow the in-memory cache guideline.

export const initGoogleAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Failed to get access token from Google Auth");
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error("Sign in error:", error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const setAccessToken = (token: string | null) => {
  cachedAccessToken = token;
};

export const logoutGoogle = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

/**
 * Append client details to the Google Sheet
 */
export const appendClientToSheet = async (
  spreadsheetId: string,
  clientData: { name: string; phone: string; personaName?: string }
): Promise<{ success: boolean; message: string }> => {
  const token = getAccessToken();
  if (!token) {
    return { success: false, message: "กรุณาเชื่อมต่อบัญชี Google ของสำนักงานก่อน" };
  }

  const timestamp = new Date().toLocaleString("th-TH", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "Asia/Bangkok",
  });

  const values = [
    [timestamp, clientData.name, clientData.phone, clientData.personaName || "ทนายมนต์ชัย", "สนทนาเริ่มต้นผ่านเว็บแอป"]
  ];

  // Try appending to "Sheet1" or fallback to first available range. 
  // Standard sheet naming usually starts with Sheet1 or แผ่น1.
  // We try Sheet1!A:E.
  const range = "Sheet1!A:E";
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ values }),
    });

    if (!res.ok) {
      const errorData = await res.json();
      console.error("Google Sheets API error details:", errorData);
      
      // If Sheet1 doesn't exist, try appending to the sheet without explicit tab name (just A:E or the first sheet)
      if (res.status === 400) {
        const fallbackRange = "A:E";
        const fallbackUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(fallbackRange)}:append?valueInputOption=USER_ENTERED`;
        const fallbackRes = await fetch(fallbackUrl, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ values }),
        });
        
        if (fallbackRes.ok) {
          return { success: true, message: "บันทึกข้อมูลเรียบร้อยแล้ว (อ้างอิงแผ่นงานหลัก)" };
        }
      }
      
      throw new Error(`Sheets API error: ${res.statusText}`);
    }

    return { success: true, message: "บันทึกข้อมูลลง Google Sheets สำเร็จเรียบร้อยแล้ว!" };
  } catch (error: any) {
    console.error("Failed to append to Google Sheets:", error);
    return { success: false, message: `บันทึกข้อมูลล้มเหลว: ${error.message || error}` };
  }
};
