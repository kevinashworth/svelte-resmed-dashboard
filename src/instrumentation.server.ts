import * as Sentry from "@sentry/sveltekit";

Sentry.init({
  dsn: "https://2a80e465fca53555d27843b3db54d22f@o4512631727194112.ingest.us.sentry.io/4512631730274304",
  environment: import.meta.env.MODE,

  tracesSampleRate: 1.0,
  // Turns off collection of data that could identify users. Adjust per category:
  // https://docs.sentry.io/platforms/javascript/configuration/options/#dataCollection
  dataCollection: {
    userInfo: false,
    graphQL: { document: false, variables: false },
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    httpBodies: [],
    httpHeaders: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
    cookies: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
    urlQueryParams: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
  },
  // uncomment the line below to enable Spotlight (https://cli.sentry.dev/commands/local/)
  // spotlight: import.meta.env.DEV,
});
