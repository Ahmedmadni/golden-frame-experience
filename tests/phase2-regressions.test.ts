import { test, expect, describe } from "bun:test";
import { QueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../src/integrations/supabase/types";
import { accountQueryKey } from "../src/lib/account-query-keys";
import { crawlDocument } from "../src/lib/crawl-documents";
import { withSignedUrls } from "../src/lib/gallery-urls";

describe("Crawler documents", () => {
  test("all five public routes have absolute same-origin locations", async () => {
    const response = crawlDocument(new Request("https://studio.example.test/sitemap.xml"))!;
    expect(response.status).toBe(200);
    const xml = await response.text();
    for (const route of ["/", "/portfolio", "/book", "/pricing", "/poses"]) {
      expect(xml).toContain(`<loc>https://studio.example.test${route}</loc>`);
    }
    expect(xml).not.toContain("<loc>/");
    expect(xml).not.toContain("/my-bookings");
    expect(xml).not.toContain("/admin");
  });
  test("robots uses actual origin and excludes account routes", async () => {
    const text = await crawlDocument(new Request("https://other.example.test/robots.txt"))!.text();
    expect(text).toContain("Sitemap: https://other.example.test/sitemap.xml");
    expect(text).toContain("Disallow: /my-bookings");
    expect(crawlDocument(new Request("https://other.example.test/portfolio"))).toBeNull();
    expect(crawlDocument(new Request("https://other.example.test/robots.txt", { method: "POST" }))?.status).toBe(405);
  });
});
test("private query data is separated across account identities", () => {
  const qc = new QueryClient();
  qc.setQueryData(accountQueryKey("account-a", "my-bookings"), [{ id: "fixture-a" }]);
  expect(qc.getQueryData(accountQueryKey("account-b", "my-bookings"))).toBeUndefined();
  qc.setQueryData(accountQueryKey("account-a", "role"), { isAdmin: true });
  expect(qc.getQueryData(accountQueryKey("account-b", "role"))).toBeUndefined();
  qc.clear();
});
test("private views handle failures separately from empty results", async () => {
  for (const p of ["admin.tsx", "admin.gallery.tsx", "my-bookings.tsx"]) {
    const route = await Bun.file("src/routes/_authenticated/" + p).text();
    expect(route).toContain("accountQueryKey(user.id");
    expect(route).toContain("gcTime: 0");
    expect(route).toContain(".isError");
    expect(route).toContain("refetch()");
  }
  const guard = await Bun.file("src/routes/_authenticated/route.tsx").text();
  expect(guard).toContain("onAuthStateChange");
  expect(guard).toContain("removeQueries(scope)");
});
test("gallery signing uses the supplied context with bounded display URL lifetime", async () => {
  let calls = 0;
  const scoped = {
    storage: { from: (bucket: string) => ({
      createSignedUrls: async (paths: string[], expires: number) => {
        calls++;
        expect(bucket).toBe("gallery");
        expect(paths).toEqual(["fixture-private.jpg"]);
        expect(expires).toBe(600);
        return { data: [{ path: paths[0], signedUrl: "https://mock.example.test/signed" }], error: null };
      },
    }) },
  } as unknown as SupabaseClient<Database>;
  expect(await withSignedUrls(scoped, [])).toEqual([]);
  expect(calls).toBe(0);
  const result = await withSignedUrls(scoped, [{ image_path: "fixture-private.jpg", title: "fixture" }]);
  expect(result[0].signedUrl).toBe("https://mock.example.test/signed");
  expect(calls).toBe(1);
  const route = await Bun.file("src/lib/gallery.functions.ts").text();
  expect(route).toContain("withSignedUrls(context.supabase, data ?? [])");
  expect(route).toContain("withSignedUrls(client, data ?? [])");
  expect(route).not.toContain("remove([data.image_path])");
  expect(route).toContain("remove([item.image_path])");
  expect(route).toContain("if (storageError) throw");
});
