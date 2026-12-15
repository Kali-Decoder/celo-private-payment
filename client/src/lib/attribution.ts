import {toDataSuffix} from "@celo/attribution-tags";

/** App code registered with Prezenti / Celo for the attribution dashboard. */
export const ATTRIBUTION_CODE = "envelope";

/**
 * ERC-8021 suffix marking a transaction as coming from this app.
 * Pass as `dataSuffix` on every contract write; a missing one fails silently.
 */
export const ATTRIBUTION_SUFFIX = toDataSuffix(ATTRIBUTION_CODE);
