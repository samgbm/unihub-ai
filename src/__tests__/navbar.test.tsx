import { fireEvent, render, screen } from "@testing-library/react";
import { AccountProvider } from "@/components/AccountProvider";
import { LocaleProvider } from "@/components/locale-provider";
import { Navbar } from "@/components/navbar";

describe("Navbar", () => {
  it('renders "UniHub AI", reports live status and switches to Spanish', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ status: "ok", account: null, connections: [] }),
    });

    render(
      <LocaleProvider initialLocale="en">
        <AccountProvider>
          <Navbar />
        </AccountProvider>
      </LocaleProvider>,
    );

    expect(screen.getByText("UniHub AI")).toBeInTheDocument();
    expect(await screen.findByText("System Status: Online")).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith("/api/health", expect.anything());

    expect(await screen.findByRole("button", { name: "Sign in" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Español" }));

    expect(screen.getByText("Estado del sistema: En línea")).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("es");
    expect(document.cookie).toContain("locale=es");
  });
});
