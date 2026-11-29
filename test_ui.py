from playwright.sync_api import expect, sync_playwright

from test_browser import ORIGIN, nav, serve_dashboard


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
        page = browser.new_page(color_scheme="dark")
        page.route(f"{ORIGIN}/**", serve_dashboard)
        page.goto(ORIGIN)
        assert page.locator("html").evaluate("(el) => getComputedStyle(el).colorScheme") == "light"
        page.get_by_role("button", name="Talk to chatbot").press("Enter")
        expect(nav(page, "Chatbot")).to_have_attribute("aria-current", "page")
        expect(page.get_by_role("textbox", name="Ask a question")).to_be_focused()
        nav(page, "Campaigns").click()
        page.get_by_label("Filter by status").select_option("Planned")
        expect(page.get_by_role("row").filter(has_text="Show-up nudges")).to_be_visible()
        expect(page.get_by_role("row").filter(has_text="Organic search")).to_have_count(0)
        browser.close()
    print("PASS: light theme, keyboard chatbot shortcut, and campaign status filtering.")
