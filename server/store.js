// Store wrapper: picks Postgres if POSTGRES_URL/DATABASE_URL is set,
// otherwise falls back to the JSON file store (local dev).

import * as fileImpl from "./store-file.js";

const useDb = !!(process.env.POSTGRES_URL || process.env.DATABASE_URL);
let pgImpl = null;

async function impl() {
  if (!useDb) return fileImpl;
  if (!pgImpl) pgImpl = await import("./store-pg.js");
  return pgImpl;
}

export const listUsers = async () => (await impl()).listUsers();
export const findUserByEmail = async (email) => (await impl()).findUserByEmail(email);
export const findUserById = async (id) => (await impl()).findUserById(id);
export const findUserByConnection = async (provider, sub) => (await impl()).findUserByConnection(provider, sub);
export const createUser = async (user) => (await impl()).createUser(user);
export const updateUser = async (id, patch) => (await impl()).updateUser(id, patch);
export const getState = async (userId) => (await impl()).getState(userId);
export const setState = async (userId, state) => (await impl()).setState(userId, state);

export const STORE_BACKEND = useDb ? "postgres" : "file";
