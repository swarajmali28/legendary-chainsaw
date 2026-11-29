from pathlib import Path

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parent
ORIGIN = "https://campusfest.example"
ASSETS = {"/": "index.html", "/data.js": "data.js", "/model.js": "model.js", "/Attendee%20Dataset.xlsx": "Attendee Dataset.xlsx"}


def serve_dashboard(route):
    path = route.request.url.removeprefix(ORIGIN)
    if path == "/api/ask":
        route.fulfill(status=503, json={"error": "Model unavailable for the test"})
    elif path in ASSETS:
        route.fulfill(path=ROOT / ASSETS[path])
    else:
        route.fulfill(status=404)


def nav(page, name):
    return page.get_by_role("navigation").get_by_role("button", name=name, exact=True)


def campaign_row(page, name):
    return page.get_by_role("table").first.get_by_role("row").filter(has_text=name)


def run_workflow(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route(f"{ORIGIN}/**", serve_dashboard)
    page.goto(ORIGIN)

    expect(page.get_by_role("heading", name="Attendance outlook")).to_be_visible()
    expect(page.locator("#view .metric")).to_have_count(2)
    expect(page.get_by_text("2,921", exact=True)).to_be_visible()
    expect(page.get_by_role("heading", name="Growth funnel")).to_have_count(0)
    expect(page.get_by_role("button", name="Talk to chatbot")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")

    page.get_by_role("button", name="Ask about the bottleneck").click()
    chat = page.get_by_role("log")
    expect(chat).to_contain_text("Model unavailable. Using offline analysis.")
    expect(chat).to_contain_text("Organic search at 38%")
    page.get_by_label("Chatbot mode").select_option("local")
    page.get_by_role("button", name="What should we do about it?").click()
    expect(chat).to_contain_text("Recommendation: Stop")
    page.get_by_role("button", name="Create a task for it").click()
    expect(page.get_by_role("region", name="Proposed task")).to_contain_text("Web lead")
    assert page.evaluate("!localStorage.getItem('campusfest-v1')")
    page.get_by_role("button", name="Confirm and save task").click()
    expect(chat).to_contain_text("Task saved in Tasks.")
    page.get_by_role("button", name="Do we know what caused the drop-off?").click()
    expect(chat).to_contain_text("Insufficient evidence")

    nav(page, "Campaigns").click()
    row = campaign_row(page, "Organic search")
    expect(row).to_contain_text("Stop")
    row.get_by_role("button", name="Edit").click()
    dialog = page.get_by_role("dialog")
    dialog.get_by_label("Pilot net registrations").fill("55")
    dialog.get_by_role("button", name="Save").click()
    expect(row).to_contain_text("Scale")
    expect(row).to_contain_text("₹63.64 CPR")
    page.get_by_text("Recent measurement edits", exact=True).click()
    expect(page.get_by_text("Net registrations 38 → 55", exact=True)).to_be_visible()

    nav(page, "Performance").click()
    expect(page.get_by_role("heading", name="Growth funnel")).to_be_visible()
    expect(page.get_by_role("heading", name="Budget and allocation")).to_be_visible()
    expect(page.get_by_role("row").filter(has_text="Registration starts").first).to_contain_text("500")
    expect(page.get_by_role("row").filter(has_text="Registrations per start").first).to_contain_text("270")
    page.get_by_text("Scenario planner", exact=True).click()
    page.get_by_label("Provisional capacity").fill("2800")
    page.get_by_role("button", name="Apply assumptions").click()
    expect(page.get_by_text("Forecast exceeds provisional capacity")).to_be_visible()

    page.reload()
    expect(page.get_by_text("2,800", exact=True)).to_be_visible()
    expect(page.get_by_text("Stop Organic search: pause new spend and review the pilot results", exact=True)).to_be_visible()
    nav(page, "Campaigns").click()
    expect(campaign_row(page, "Organic search")).to_contain_text("55 / 50")
    expect(campaign_row(page, "Organic search")).to_contain_text("forecast capacity is exhausted")
    nav(page, "Tasks").click()
    task = page.get_by_role("row").filter(has_text="Stop Organic search")
    expect(task).to_contain_text("Web lead")
    expect(task).to_contain_text("T-8 weeks")
    nav(page, "2025 baseline").click()
    expect(page.get_by_text("2,050", exact=True).first).to_be_visible()
    expect(page.get_by_role("link", name="Original attendee workbook")).to_be_visible()
    assert not errors, errors


def run_operations(page):
    page.route(f"{ORIGIN}/**", serve_dashboard)
    page.goto(ORIGIN)
    nav(page, "Campaigns").click()
    row = campaign_row(page, "Organic search")
    expect(row).to_contain_text("Review starts → registrations")
    row.get_by_role("button", name="Log week").click()
    dialog = page.get_by_role("dialog")
    dialog.get_by_label("Week starting Monday").fill("2026-11-23")
    for label, value in [("Reported reach", "5000"), ("Registration starts", "45"), ("Net registrations", "18"),
                         ("Weekly registration target", "25"), ("Weekly spend (INR)", "1500")]:
        dialog.get_by_label(label, exact=True).fill(value)
    dialog.get_by_role("button", name="Save").click()
    expect(page.get_by_text("18 / 25 · 72%", exact=True)).to_be_visible()

    nav(page, "Chatbot").click()
    chat = page.get_by_role("log")
    question = page.get_by_label("Ask a question")
    page.get_by_label("Chatbot mode").select_option("local")
    question.fill("How is weekly pace for Organic search?")
    question.press("Enter")
    expect(chat).to_contain_text("Evidence · weekly pilot log")
    expect(chat).to_contain_text("72% of target")
    question.fill("Mark Organic search as Stopped")
    question.press("Enter")
    expect(page.get_by_role("region", name="Proposed status change")).to_contain_text("Pilot → Stopped")
    assert page.evaluate("JSON.parse(localStorage.getItem('campusfest-v1')).campaigns[2].status") == "Pilot"
    page.get_by_role("button", name="Confirm status change").click()
    expect(chat).to_contain_text("Organic search moved to Stopped")

    nav(page, "Performance").click()
    page.get_by_role("button", name="Reallocate budget").click()
    dialog.get_by_label("Transfer amount (whole INR)").fill("630")
    dialog.get_by_role("button", name="Preview transfer").click()
    expect(dialog.get_by_role("status")).to_contain_text("10 extra planned registrations")
    assert page.evaluate("JSON.parse(localStorage.getItem('campusfest-v1')).campaigns[2].budget") == 18750
    dialog.get_by_role("button", name="Confirm transfer").click()
    expect(page.get_by_text("Transferred ₹630 from Organic search to Student referrals.")).to_be_visible()

    nav(page, "Tasks").click()
    page.get_by_text("Event date for relative deadlines", exact=True).click()
    page.get_by_label("Event date", exact=True).fill("2025-04-12")
    page.get_by_role("button", name="Save event date").click()
    expect(page.get_by_role("row").filter(has_text="Review matched college pilot")).to_have_class("overdue")
    page.get_by_role("row").filter(has_text="Review matched college pilot").get_by_role("button", name="Edit").click()
    dialog.get_by_label("Deadline").fill("2099-06-01")
    dialog.get_by_role("button", name="Save").click()
    expect(page.get_by_text("0 overdue", exact=True)).to_be_visible()

    nav(page, "2025 baseline").click()
    workbook = page.get_by_role("link", name="Original attendee workbook")
    expect(workbook).to_have_attribute("download", "")
    workbook_size = workbook.evaluate("async link => (await (await fetch(link.href)).arrayBuffer()).byteLength")
    assert workbook_size == (ROOT / "Attendee Dataset.xlsx").stat().st_size


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
        for viewport in [{"width": 1440, "height": 1000}, {"width": 375, "height": 812}]:
            page = browser.new_page(viewport=viewport)
            run_workflow(page)
            page.close()
        page = browser.new_page(viewport={"width": 375, "height": 812})
        run_operations(page)
        browser.close()
    print("PASS: desktop and mobile dashboard, chatbot confirmation, weekly pace, budget transfer, task deadlines, and workbook download.")
