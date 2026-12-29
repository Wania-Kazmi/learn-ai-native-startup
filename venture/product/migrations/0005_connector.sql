-- Ledger Desk, step 21: the connector inside Claude and ChatGPT (spec.md, section 14). My co-founder's
-- draft of 29 December 2026, mine to read before I apply it to the Neon dev branch. Applied in name
-- order, as the table owner, once per database, as 0001 to 0004 are.
--
-- - The tables Better Auth 1.7.32's `mcp`, `jwt` and `cimd` plugins write, in the `auth` schema beside
--   0004's, with the types its own migrator gives them on Postgres (its lists and JSON are jsonb).
-- - Like 0004's, they have no row-level security: an AI app belongs to no one company. The company a
--   person agreed for is the `referenceId` of a consent and of each token, and every call reads the
--   person's row in `members` again, under forced row-level security (src/mcp.ts).
-- - A token is kept as a hash, and a signing key's private half encrypted with BETTER_AUTH_SECRET.

begin;

-- The keys that sign the access tokens.
create table auth.jwks (
	"id" text not null primary key,
	"publicKey" text not null,
	"privateKey" text not null,
	"createdAt" timestamptz not null,
	"expiresAt" timestamptz,
	"alg" text,
	"crv" text
);

-- An AI app, such as Claude: who it says it is, from the document at its own address.
create table auth."oauthClient" (
	"id" text not null primary key,
	"clientId" text not null unique,
	"clientSecret" text,
	"clientDiscoveryId" text,
	"disabled" boolean,
	"skipConsent" boolean,
	"enableEndSession" boolean,
	"subjectType" text,
	"scopes" jsonb,
	"clientCredentialsScopes" jsonb,
	"userId" text references auth."user" ("id") on delete cascade,
	"createdAt" timestamptz,
	"updatedAt" timestamptz,
	"name" text,
	"uri" text,
	"icon" text,
	"contacts" jsonb,
	"tos" text,
	"policy" text,
	"softwareId" text,
	"softwareVersion" text,
	"softwareStatement" text,
	"redirectUris" jsonb not null,
	"postLogoutRedirectUris" jsonb,
	"backchannelLogoutUri" text,
	"backchannelLogoutSessionRequired" boolean,
	"tokenEndpointAuthMethod" text,
	"applicationType" text,
	"jwks" text,
	"jwksUri" text,
	"grantTypes" jsonb,
	"responseTypes" jsonb,
	"requirePKCE" boolean,
	"dpopBoundAccessTokens" boolean,
	"referenceId" text,
	"metadata" jsonb
);
create index oauth_client_user_idx on auth."oauthClient" ("userId");

-- What a token is for: the connector's own address.
create table auth."oauthResource" (
	"id" text not null primary key,
	"identifier" text not null unique,
	"name" text not null,
	"accessTokenTtl" integer,
	"refreshTokenTtl" integer,
	"signingAlgorithm" text,
	"signingKeyId" text,
	"allowedScopes" jsonb,
	"customClaims" jsonb,
	"dpopBoundAccessTokensRequired" boolean,
	"disabled" boolean,
	"createdAt" timestamptz,
	"updatedAt" timestamptz,
	"policyVersion" integer,
	"metadata" jsonb
);

-- Which AI app may ask for a token for it.
create table auth."oauthClientResource" (
	"id" text not null primary key,
	"clientId" text not null references auth."oauthClient" ("clientId") on delete cascade,
	"resourceId" text not null references auth."oauthResource" ("identifier") on delete cascade,
	"metadata" jsonb,
	"createdAt" timestamptz,
	unique ("clientId", "resourceId")
);
create index oauth_client_resource_resource_idx on auth."oauthClientResource" ("resourceId");

-- What a person agreed to: this app, for this company (referenceId).
create table auth."oauthConsent" (
	"id" text not null primary key,
	"clientId" text not null references auth."oauthClient" ("clientId") on delete cascade,
	"userId" text references auth."user" ("id") on delete cascade,
	"referenceId" text,
	"resources" jsonb,
	"requestedUserInfoClaims" jsonb,
	"scopes" jsonb not null,
	"createdAt" timestamptz not null,
	"updatedAt" timestamptz not null
);
create index oauth_consent_client_idx on auth."oauthConsent" ("clientId");
create index oauth_consent_user_idx on auth."oauthConsent" ("userId");

-- A token that gets the next access token, for up to 30 days. Used once, then replaced.
create table auth."oauthRefreshToken" (
	"id" text not null primary key,
	"token" text not null unique,
	"clientId" text not null references auth."oauthClient" ("clientId") on delete cascade,
	"sessionId" text references auth.session ("id") on delete set null,
	"userId" text not null references auth."user" ("id") on delete cascade,
	"referenceId" text,
	"authorizationCodeId" text,
	"resources" jsonb,
	"requestedUserInfoClaims" jsonb,
	"expiresAt" timestamptz not null,
	"createdAt" timestamptz not null,
	"revoked" timestamptz,
	"rotatedAt" timestamptz,
	"rotationReplayResponse" text,
	"rotationReplayExpiresAt" timestamptz,
	"authTime" timestamptz,
	"confirmation" jsonb,
	"scopes" jsonb not null
);
create index oauth_refresh_token_client_idx on auth."oauthRefreshToken" ("clientId");
create index oauth_refresh_token_session_idx on auth."oauthRefreshToken" ("sessionId");
create index oauth_refresh_token_user_idx on auth."oauthRefreshToken" ("userId");
create index oauth_refresh_token_code_idx on auth."oauthRefreshToken" ("authorizationCodeId");

-- An access token that isn't a signed one. Ledger Desk's are signed and kept nowhere, but Better Auth
-- reads this table.
create table auth."oauthAccessToken" (
	"id" text not null primary key,
	"token" text not null unique,
	"clientId" text not null references auth."oauthClient" ("clientId") on delete cascade,
	"sessionId" text references auth.session ("id") on delete set null,
	"userId" text references auth."user" ("id") on delete cascade,
	"referenceId" text,
	"authorizationCodeId" text,
	"resources" jsonb,
	"requestedUserInfoClaims" jsonb,
	"refreshId" text references auth."oauthRefreshToken" ("id") on delete cascade,
	"expiresAt" timestamptz not null,
	"createdAt" timestamptz not null,
	"revoked" timestamptz,
	"confirmation" jsonb,
	"scopes" jsonb not null
);
create index oauth_access_token_client_idx on auth."oauthAccessToken" ("clientId");
create index oauth_access_token_session_idx on auth."oauthAccessToken" ("sessionId");
create index oauth_access_token_user_idx on auth."oauthAccessToken" ("userId");
create index oauth_access_token_code_idx on auth."oauthAccessToken" ("authorizationCodeId");
create index oauth_access_token_refresh_idx on auth."oauthAccessToken" ("refreshId");

-- A signed statement an AI app proved itself with, so none is used twice.
create table auth."oauthClientAssertion" (
	"id" text not null primary key,
	"expiresAt" timestamptz not null
);

-- What the app (ledger_app) may do: only what the routes src/auth.ts answers need, and only the columns
-- Better Auth 1.7.32 changes there. It can't switch an AI app off or on, let one skip the person's
-- agreement, or give one to a person or a company.
grant select, insert on auth.jwks to ledger_app;
grant select, insert on auth."oauthClient" to ledger_app;
grant update ("clientId", "clientSecret", "clientDiscoveryId", "subjectType", "scopes", "createdAt", "updatedAt", "name", "uri", "icon", "contacts", "tos", "policy", "softwareId", "softwareVersion", "softwareStatement", "redirectUris", "postLogoutRedirectUris", "backchannelLogoutUri", "backchannelLogoutSessionRequired", "tokenEndpointAuthMethod", "applicationType", "jwks", "jwksUri", "grantTypes", "responseTypes", "requirePKCE", "dpopBoundAccessTokens", "metadata") on auth."oauthClient" to ledger_app;
grant select, insert on auth."oauthResource" to ledger_app;
grant select, insert on auth."oauthClientResource" to ledger_app;
grant select, insert on auth."oauthConsent" to ledger_app;
grant update ("resources", "requestedUserInfoClaims", "scopes", "updatedAt") on auth."oauthConsent" to ledger_app;
grant select, insert, delete on auth."oauthRefreshToken" to ledger_app;
grant update ("revoked", "rotatedAt", "rotationReplayResponse", "rotationReplayExpiresAt") on auth."oauthRefreshToken" to ledger_app;
grant select, insert, delete on auth."oauthAccessToken" to ledger_app;
grant update ("revoked") on auth."oauthAccessToken" to ledger_app;
grant select, insert on auth."oauthClientAssertion" to ledger_app;

commit;
