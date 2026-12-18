import { VerifiableCredential } from '@/types/credential';
import { extractCredentialsFrom } from '@/lib/verifiableObject';
import { LoadingError } from '@/components/LoadingError/LoadingError';
import { CredentialVerification } from '@/components/CredentialVerification/CredentialVerification'
import { getSharedCredential } from '@/lib/credentials';

export default async function Page({
  params,
}: {
  params: Promise<{ publicCredentialId: string }>
}) {
  let credentials : VerifiableCredential[]
  try {
    const { publicCredentialId } = await params
    const credentialVP = await getSharedCredential(publicCredentialId);
    credentials = extractCredentialsFrom(credentialVP.vp) || []
  } catch (error) {
    console.log(error)
    return (<LoadingError />)
  }

  // A stored share with no credential in it gets the same message as one that isn't there.
  if (credentials.length === 0) {
    return (<LoadingError />)
  }

  return (
    <div>
      {credentials.map((credential, index) => (
        <CredentialVerification credential={credential} key={index} />
      ))}
    </div>
  )
}