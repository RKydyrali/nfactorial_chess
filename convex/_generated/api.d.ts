/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as billing from "../billing.js";
import type * as billingModel from "../billingModel.js";
import type * as bots from "../bots.js";
import type * as cosmetics from "../cosmetics.js";
import type * as engine from "../engine.js";
import type * as http from "../http.js";
import type * as lib_bots from "../lib/bots.js";
import type * as lib_chessAI from "../lib/chessAI.js";
import type * as lib_cosmetics from "../lib/cosmetics.js";
import type * as lib_engineMoves from "../lib/engineMoves.js";
import type * as lib_profileFrames from "../lib/profileFrames.js";
import type * as lib_progression from "../lib/progression.js";
import type * as lib_royale from "../lib/royale.js";
import type * as lib_tournament from "../lib/tournament.js";
import type * as profiles from "../profiles.js";
import type * as royale from "../royale.js";
import type * as uploads from "../uploads.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  billing: typeof billing;
  billingModel: typeof billingModel;
  bots: typeof bots;
  cosmetics: typeof cosmetics;
  engine: typeof engine;
  http: typeof http;
  "lib/bots": typeof lib_bots;
  "lib/chessAI": typeof lib_chessAI;
  "lib/cosmetics": typeof lib_cosmetics;
  "lib/engineMoves": typeof lib_engineMoves;
  "lib/profileFrames": typeof lib_profileFrames;
  "lib/progression": typeof lib_progression;
  "lib/royale": typeof lib_royale;
  "lib/tournament": typeof lib_tournament;
  profiles: typeof profiles;
  royale: typeof royale;
  uploads: typeof uploads;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
