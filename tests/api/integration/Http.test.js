import { describe, it, expect, vi } from "vitest";
import { tokensFrom, guard, errorResponse } from "../../../src/lib/server/http.js";

const httpRequest = headers => new Request("http://localhost/api", { headers });

describe("HTTP token extraction", () => {
  it("extracts both identity tokens", () => {
    const request = httpRequest({
      "x-user-token": "student-token", "x-admin-token": "admin-token"
    });

    expect(tokensFrom(request)).toEqual({
      userToken: "student-token", adminToken: "admin-token"
    });
  });

  it("supports the existing Bearer token format", () => {
    const request = httpRequest({ authorization: "Bearer admin-token" });
    expect(tokensFrom(request)).toEqual({
      userToken: null, adminToken: "admin-token"
    });
  });

  it("prefers the explicit Admin token", () => {
    const request = httpRequest({
      authorization: "Bearer old-token", "x-admin-token": "new-token"
    });

    expect(tokensFrom(request).adminToken).toBe("new-token");
  });

  it("supports case-insensitive Bearer headers", () => {
    const request = httpRequest({ authorization: "bearer test-token" });
    expect(tokensFrom(request).adminToken).toBe("test-token");
  });

  it("does not treat Basic authentication as a Bearer token", () => {
    const request = httpRequest({ authorization: "Basic abc123" });
    expect(tokensFrom(request).adminToken).toBeNull();
  });

  it("returns null tokens for anonymous requests", () => {
    expect(tokensFrom(httpRequest({}))).toEqual({
      userToken: null, adminToken: null
    });
  });
});

describe("HTTP error responses", () => {
  it.each([400, 401, 403, 404, 409, 429])(
    "preserves expected error status %s", async status => {
      const error = Object.assign(new Error("Expected error"), { status });
      const response = errorResponse(error);

      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({ error: "Expected error" });
    }
  );

  it("returns JSON error responses", async () => {
    const response = errorResponse({ status: 400, message: "Invalid input" });
    expect(response.headers.get("content-type")).toContain("application/json");
  });

  it("hides internal error details", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      const response = errorResponse(new Error("Internal database details"));
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: "Server error." });
      expect(log).toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  it("hides details from explicit server errors", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      const error = Object.assign(new Error("Sensitive details"), { status: 500 });
      const response = errorResponse(error);
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: "Server error." });
    } finally {
      log.mockRestore();
    }
  });

  it.each([0, 200, 999, "400"])("handles invalid error status %s", async status => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      const response = errorResponse({ status, message: "Invalid status" });
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: "Server error." });
    } finally {
      log.mockRestore();
    }
  });
});

describe("Legacy HTTP guard compatibility", () => {
  it("allows public requests", async () => {
    const ctx = await guard(httpRequest({}), { access: "public" });
    expect(ctx.user).toBeNull();
    expect(ctx.admin).toBeNull();
  });

  it("rejects unauthenticated Student requests", async () => {
    await expect(guard(httpRequest({}), { access: "student" }))
      .rejects.toMatchObject({ status: 401 });
  });

  it("rejects unauthenticated Super requests", async () => {
    await expect(guard(httpRequest({}), { access: "super" }))
      .rejects.toMatchObject({ status: 401 });
  });
});