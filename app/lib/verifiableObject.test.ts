import { describe, expect, it } from 'vitest';
import { extractCredentialsFrom, type VerifiableObject } from './verifiableObject';

const credential = { type: ['VerifiableCredential'], id: 'urn:example:1' };
const presentation = (fields: object) => ({ type: ['VerifiablePresentation'], ...fields }) as unknown as VerifiableObject;

describe('extractCredentialsFrom', () => {
  it('returns a credential on its own as a list of one', () => {
    expect(extractCredentialsFrom(credential as unknown as VerifiableObject)).toEqual([credential]);
  });

  it('returns the credentials in a presentation, whether it holds one or a list', () => {
    expect(extractCredentialsFrom(presentation({ verifiableCredential: credential }))).toEqual([credential]);
    expect(extractCredentialsFrom(presentation({ verifiableCredential: [credential, credential] }))).toEqual([credential, credential]);
  });

  it('returns an empty list for a presentation with no credential', () => {
    expect(extractCredentialsFrom(presentation({}))).toEqual([]);
    expect(extractCredentialsFrom(presentation({ verifiableCredential: null }))).toEqual([]);
    expect(extractCredentialsFrom(presentation({ verifiableCredential: [] }))).toEqual([]);
  });
});
