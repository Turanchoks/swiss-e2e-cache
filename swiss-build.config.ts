/**
 * swiss-build config for the swiss-e2e-cache end-to-end pipeline test app.
 *
 * GUEST-PORTABLE by design: a plain `export default {…}` with NO imports.
 * The build worker loads this file via a bare Bun dynamic import from a fresh
 * clone where node_modules does not exist yet, so `defineConfig` from
 * `@app-swiss-knife/swiss-build` must NOT be imported here (see the vm-worker
 * RUNBOOK "Per-app requirements").
 *
 * Native projects (ios/, android/) are pre-generated with `npx expo prebuild`
 * and COMMITTED — the worker runs xcodebuild / gradlew directly and never runs
 * prebuild itself. JS deps + Pods are installed by the lifecycle hooks in
 * `.swissbuild/hooks/` (pre-install → npm ci, pre-build → pod install).
 */
export default {
  app: {
    // "Build E2E" app_projects row on the prod control plane
    // (https://swiss.remneys.com). The worker rejects any job whose
    // appProjectId does not match this value, so builds for this repo must be
    // triggered with the Build E2E project's API key.
    appProjectId: "5f95a318-ac30-4139-93e9-b89aa444df58",
    name: "SwissBuild Test",
    iosBundleId: "com.remneys.swissbuildtest",
    androidPackageName: "com.remneys.swissbuildtest",
    defaultLocale: "en-US",
  },

  secrets: {
    provider: "env",
    // Env-var NAMES, not values. On a worker these are populated by the
    // per-job credential materializer (asc_api_key credential → ASC_KEY_PATH +
    // ASC_ISSUER_ID + ASC_KEY_ID), or exported manually for a local CLI run.
    appStoreConnect: {
      issuerIdEnv: "ASC_ISSUER_ID",
      keyIdEnv: "ASC_KEY_ID",
      privateKeyPathEnv: "ASC_KEY_PATH",
    },
  },

  ios: {
    enabled: true,
    builder: "xcodebuild",
    workspace: "ios/swisse2ecache.xcworkspace",
    scheme: "swisse2ecache",
    configuration: "Release",
    signing: {
      // Proven recipe for the shared test bundle: READ-ONLY against ASC — it
      // looks up the ACTIVE App Store profile + the modern "Apple Distribution"
      // cert and installs them. It never creates or revokes anything.
      mode: "asc-api",
      teamId: "LQPQQX6JP6",
      bundleId: "com.remneys.swissbuildtest",
      codeSignIdentity: "Apple Distribution",
      // Pin DISTRIBUTION: the account also holds a legacy "iOS Distribution"
      // (IOS_DISTRIBUTION) cert whose private key we do NOT have.
      certificateType: "DISTRIBUTION",
      profileType: "IOS_APP_STORE",
      // Existing ASC App Store profile for com.remneys.swissbuildtest.
      profileSpecifier: "SwissBuild Test App Store",
    },
  },

  android: {
    enabled: true,
    projectDir: "android",
    gradleWrapper: "android/gradlew",
  },

  stages: {
    // For direct CLI runs (`swiss-build build ios|android`). Worker-dispatched
    // jobs ignore stages and map platform → ios.build / android.build.
    internal: [
      { uses: "ios.build", with: { profile: "testflight" } },
      { uses: "android.build", with: { profile: "internal" } },
    ],
  },
};
