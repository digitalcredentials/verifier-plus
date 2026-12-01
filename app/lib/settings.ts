/**
 * The app's settings, read from the environment once per process.
 *
 * Reading never throws: a missing or invalid setting becomes a problem that
 * names the variable. The app still starts, routes that need the setting
 * answer 503, and /health/ready reports the problems.
 */

export const credentialStoreNames = ['memory', 'mongodb', 'dynamodb'] as const;
export type CredentialStoreName = (typeof credentialStoreNames)[number];

export const DEFAULT_CREDENTIAL_TTL_DAYS = 365;

export type Env = Record<string, string | undefined>;

export const DEFAULT_DB_NAME = 'verifier-plus';
export const DEFAULT_DB_COLLECTION = 'credentials';

export type MongoSettings = {
  /** Connection string, used as given. Holds the password: never log it. */
  uri: string;
  /** The host part of the URI, without credentials: safe to log. */
  host: string;
  dbName: string;
  collection: string;
};

export type DynamoSettings = {
  table: string;
  region: string;
  /** Only for DynamoDB Local; unset on Lambda. */
  endpoint: string | undefined;
};

export type BuildSettings = {
  /** BUILD_REPO: the repository this build came from. Null when unset. */
  repo: string | null;
  /** BUILD_SHA: the full commit SHA of this build. Null when unset or invalid. */
  sha: string | null;
};

export type SettingValues = {
  /** Which credential store to use. No default: null when unset or invalid. */
  credentialStore: CredentialStoreName | null;
  /** How long a shared credential stays viewable. */
  credentialTtlDays: number;
  /** Read only when CREDENTIAL_STORE is mongodb; null otherwise or when invalid. */
  mongodb: MongoSettings | null;
  /** Read only when CREDENTIAL_STORE is dynamodb; null otherwise or when invalid. */
  dynamodb: DynamoSettings | null;
  // TEMPORARY(transaction-service): remove with the in-app exchange
  /**
   * EXCHANGES: true only when it is on and allowed here. Unset, invalid, or
   * on but refused on Lambda all read as false (with a problem).
   */
  exchanges: boolean;
  // TEMPORARY(transaction-service): remove with the in-app exchange
  /** EXCHANGE_SERVER_URL, without a trailing slash. Read only when exchanges are on; null when unset. */
  exchangeServerUrl: string | null;
  /** Which build is running, for /health/ready. Required on Lambda only. */
  build: BuildSettings;
};

export type Settings = {
  values: SettingValues;
  /** One sentence per problem, each naming the variable to fix. */
  problems: string[];
};

export function readSettings(env: Env): Settings {
  const problems: string[] = [];
  const credentialStore = readCredentialStore(env, problems);
  const exchanges = readExchanges(env, problems);
  return {
    values: {
      credentialStore,
      credentialTtlDays: readCredentialTtlDays(env, problems),
      mongodb: credentialStore === 'mongodb' ? readMongoSettings(env, problems) : null,
      dynamodb: credentialStore === 'dynamodb' ? readDynamoSettings(env, problems) : null,
      exchanges,
      exchangeServerUrl: exchanges ? readExchangeServerUrl(env, problems) : null,
      build: readBuild(env, problems),
    },
    problems,
  };
}

function readCredentialStore(env: Env, problems: string[]): CredentialStoreName | null {
  const value = env.CREDENTIAL_STORE?.trim();
  const choices = 'set it to memory, mongodb or dynamodb';
  if (!value) {
    problems.push(`CREDENTIAL_STORE is not set; ${choices}`);
    return null;
  }
  if (!isCredentialStoreName(value)) {
    problems.push(`CREDENTIAL_STORE is '${value}'; ${choices}`);
    return null;
  }
  return value;
}

function isCredentialStoreName(value: string): value is CredentialStoreName {
  return (credentialStoreNames as readonly string[]).includes(value);
}

function readCredentialTtlDays(env: Env, problems: string[]): number {
  const value = env.CREDENTIAL_TTL_DAYS?.trim();
  if (!value) return DEFAULT_CREDENTIAL_TTL_DAYS;
  if (!/^[1-9][0-9]*$/.test(value)) {
    problems.push(`CREDENTIAL_TTL_DAYS must be a positive whole number of days; it is '${value}'`);
    return DEFAULT_CREDENTIAL_TTL_DAYS;
  }
  return Number(value);
}

function readMongoSettings(env: Env, problems: string[]): MongoSettings | null {
  const uri = env.DB_URI?.trim();
  const host = env.DB_HOST?.trim();
  const dbName = env.DB_NAME?.trim() || DEFAULT_DB_NAME;
  const collection = env.DB_COLLECTION?.trim() || DEFAULT_DB_COLLECTION;

  if (uri && host) {
    problems.push('set DB_URI or DB_HOST, not both');
    return null;
  }
  if (uri) {
    if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
      problems.push('DB_URI must start with mongodb:// or mongodb+srv://');
      return null;
    }
    return { uri, host: mongoHostForLogs(uri), dbName, collection };
  }
  if (host) {
    const missing = (['DB_USER', 'DB_PASS'] as const).filter((name) => !env[name]);
    if (missing.length > 0) {
      problems.push(`DB_HOST is set, so ${missing.join(' and ')} must be set too`);
      return null;
    }
    // The 2.x form, built exactly as 2.x built it (no encoding added), so
    // existing deployments keep connecting.
    return { uri: `mongodb+srv://${env.DB_USER}:${env.DB_PASS}@${host}`, host, dbName, collection };
  }
  problems.push('CREDENTIAL_STORE is mongodb, so set DB_URI, or DB_HOST with DB_USER and DB_PASS');
  return null;
}

/**
 * The hosts in a MongoDB URI, with any user and password left out. Cuts at
 * the last '@' anywhere, so an unencoded '/' or '?' in a password cannot
 * leave part of it in the result.
 */
export function mongoHostForLogs(uri: string): string {
  const rest = uri.replace(/^mongodb(\+srv)?:\/\//, '');
  return rest.slice(rest.lastIndexOf('@') + 1).split(/[/?]/, 1)[0];
}

function readDynamoSettings(env: Env, problems: string[]): DynamoSettings | null {
  const table = env.CREDENTIAL_TABLE?.trim();
  const region = env.AWS_REGION?.trim();
  const endpoint = env.DYNAMODB_ENDPOINT?.trim() || undefined;
  if (!table) problems.push('CREDENTIAL_STORE is dynamodb, so set CREDENTIAL_TABLE');
  if (!region) problems.push('CREDENTIAL_STORE is dynamodb, so set AWS_REGION');
  if (!table || !region) return null;
  return { table, region, endpoint };
}

/**
 * BUILD_REPO and BUILD_SHA say which build is running. The deployment's
 * template sets them on Lambda, where each is required; elsewhere they are
 * optional.
 */
function readBuild(env: Env, problems: string[]): BuildSettings {
  const repo = env.BUILD_REPO?.trim() || null;
  const value = env.BUILD_SHA?.trim() || null;
  const sha = value && /^[0-9a-f]{40}$/.test(value) ? value : null;
  if (value && !sha) problems.push('BUILD_SHA must be a full 40-character commit SHA in lowercase hex');
  if (isLambda(env)) {
    if (!repo) problems.push('BUILD_REPO is not set; on Lambda the template sets it to the repository name');
    if (!value) problems.push('BUILD_SHA is not set; on Lambda the template sets it to the commit deployed');
  }
  return { repo, sha };
}

/** Lambda sets this in every function's environment. */
export function isLambda(env: Env): boolean {
  return Boolean(env.AWS_LAMBDA_FUNCTION_NAME);
}

// TEMPORARY(transaction-service): remove with the in-app exchange
function readExchanges(env: Env, problems: string[]): boolean {
  const value = env.EXCHANGES?.trim();
  if (!value) {
    problems.push('EXCHANGES is not set; set it to on or off');
    return false;
  }
  if (value !== 'on' && value !== 'off') {
    problems.push(`EXCHANGES is '${value}'; set it to on or off`);
    return false;
  }
  if (value === 'on' && isLambda(env)) {
    problems.push(
      'EXCHANGES=on is not supported on Lambda: request exchanges are kept in process memory, ' +
        'which Lambda does not share between instances. transaction-service is the planned home.',
    );
    return false;
  }
  return value === 'on';
}

// TEMPORARY(transaction-service): remove with the in-app exchange
function readExchangeServerUrl(env: Env, problems: string[]): string | null {
  const value = env.EXCHANGE_SERVER_URL?.trim();
  if (!value) return null;
  if (!isAbsoluteHttpUrl(value)) {
    problems.push('EXCHANGE_SERVER_URL must be an absolute URL');
    return null;
  }
  return value.replace(/\/+$/, '');
}

function isAbsoluteHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}
