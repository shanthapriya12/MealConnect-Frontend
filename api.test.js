import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";

import {
  apiList,
  apiBlob,
  apiRequest,
  clearAuthTokens,
  fetchProfile,
  loginWithEmail,
  logoutSession,
} from "./api.js";

const values = new Map();
const originalFetch = globalThis.fetch;
const originalStorage = globalThis.localStorage;

globalThis.localStorage = {
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, String(value)),
  removeItem: (key) => values.delete(key),
};

const jsonResponse = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "Content-Type": "application/json" },
});

beforeEach(() => {
  values.clear();
  globalThis.fetch = originalFetch;
});

after(() => {
  globalThis.fetch = originalFetch;
  if (originalStorage) globalThis.localStorage = originalStorage;
  else delete globalThis.localStorage;
});

test("login posts email credentials and stores JWT tokens", async () => {
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return jsonResponse({ access: "access-token", refresh: "refresh-token" });
  };

  await loginWithEmail("donor@example.com", "secret");

  assert.match(request.url, /\/accounts\/login\/$/);
  assert.deepEqual(JSON.parse(request.options.body), {
    email: "donor@example.com",
    password: "secret",
  });
  assert.equal(values.get("access"), "access-token");
  assert.equal(values.get("refresh"), "refresh-token");
});

test("authenticated requests attach the bearer token", async () => {
  values.set("access", "profile-token");
  let requestOptions;
  globalThis.fetch = async (_url, options) => {
    requestOptions = options;
    return jsonResponse({ id: 7, role: "RECEIVER" });
  };

  const profile = await fetchProfile();

  assert.equal(requestOptions.headers.Authorization, "Bearer profile-token");
  assert.equal(profile.role, "RECEIVER");
});

test("binary API responses are returned as blobs for authenticated images", async () => {
  values.set("access", "qr-token");
  globalThis.fetch = async (_url, options) => {
    assert.equal(options.headers.Authorization, "Bearer qr-token");
    return new Response(new Uint8Array([137, 80, 78, 71]), {
      status: 200,
      headers: { "Content-Type": "image/png" },
    });
  };

  const image = await apiBlob("deliveries/12/qr-code/");

  assert.equal(image.type, "image/png");
  assert.deepEqual([...new Uint8Array(await image.arrayBuffer())], [137, 80, 78, 71]);
});

test("list requests collect every DRF results page", async () => {
  values.set("access", "page-token");
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(url);
    if (url.endsWith("page=2")) {
      return jsonResponse({ count: 3, next: null, results: [{ id: 3 }] });
    }
    return jsonResponse({
      count: 3,
      next: "http://127.0.0.1:8000/api/food/?page=2",
      results: [{ id: 1 }, { id: 2 }],
    });
  };

  const results = await apiList("food/");

  assert.deepEqual(results.map((item) => item.id), [1, 2, 3]);
  assert.equal(calls.length, 2);
  assert.match(calls[1], /\/api\/food\/\?page=2$/);
});

test("401 responses refresh tokens and retry the original request once", async () => {
  values.set("access", "expired-access");
  values.set("refresh", "old-refresh");
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    if (url.endsWith("/accounts/profile/") && calls.length === 1) {
      return jsonResponse({ detail: "expired" }, 401);
    }
    if (url.endsWith("/accounts/token/refresh/")) {
      return jsonResponse({ access: "new-access", refresh: "new-refresh" });
    }
    return jsonResponse({ id: 8 });
  };

  const result = await apiRequest("accounts/profile/");

  assert.equal(result.id, 8);
  assert.equal(calls.length, 3);
  assert.deepEqual(JSON.parse(calls[1].options.body), { refresh: "old-refresh" });
  assert.equal(calls[2].options.headers.Authorization, "Bearer new-access");
  assert.equal(values.get("refresh"), "new-refresh");
});

test("API errors expose a readable validation message", async () => {
  globalThis.fetch = async () => jsonResponse({ email: ["Email already exists."] }, 400);

  await assert.rejects(
    apiRequest("accounts/register/", { method: "POST", body: {}, auth: false }),
    (error) => error.status === 400 && error.message === "Email already exists."
  );
});

test("logout clears tokens after calling the backend endpoint", async () => {
  values.set("access", "access-token");
  values.set("refresh", "refresh-token");
  let requestOptions;
  globalThis.fetch = async (_url, options) => {
    requestOptions = options;
    return jsonResponse({ message: "Logout successful." });
  };

  await logoutSession();

  assert.equal(requestOptions.method, "POST");
  assert.equal(requestOptions.headers.Authorization, "Bearer access-token");
  assert.equal(values.has("access"), false);
  assert.equal(values.has("refresh"), false);
});

test("auth token cleanup removes both tokens", () => {
  values.set("access", "a");
  values.set("refresh", "r");

  clearAuthTokens();

  assert.equal(values.size, 0);
});
