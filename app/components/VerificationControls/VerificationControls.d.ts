import { VerifyResponse } from "types/credential";

export type VerificationControlsProps = {
  verificationResult: VerifyResponse | null;
  verifyCredential: () => Promise<void>;
}