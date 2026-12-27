/** @jest-environment node */
import { GET } from "@/app/api/health/route";

describe("GET /api/health", () => {
  it('returns status "ok" and logs the request as structured JSON', async () => {
    const log = jest.spyOn(console, "log").mockImplementation(() => {});

    const response = GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      status: "ok",
      service: "unihub-ai",
      version: "0.1.0",
      timestamp: expect.any(String),
    });

    expect(log).toHaveBeenCalledTimes(1);
    expect(JSON.parse(log.mock.calls[0]?.[0])).toMatchObject({
      timestamp: expect.any(String),
      route: "/api/health",
      level: "info",
      durationMs: expect.any(Number),
      message: expect.any(String),
    });
  });
});
