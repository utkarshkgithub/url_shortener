import { randomBytes } from "crypto"

export function generateSessionCode(): string {
    // const sessionCode = randomBytes(24).toString("base64url");
    const sessionCode = "abcd";
    return sessionCode; 
}