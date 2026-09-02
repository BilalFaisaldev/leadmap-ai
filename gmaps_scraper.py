import asyncio
import os
import sys
import urllib.parse
import pandas as pd
from playwright.async_api import async_playwright

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    except Exception:
        pass


async def scrape_google_maps_no_website(search_query: str, max_leads: int = 20, headless: bool = False):
    """
    Scrapes Google Maps for businesses that DO NOT have a website listed.
    """
    print(f"\n=======================================================")
    print(f"🔍 Searching Google Maps for: '{search_query}'")
    print(f"🎯 Target: Leads with NO Website (Max: {max_leads})")
    print(f"=======================================================\n")

    leads = []
    seen_names = set()

    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=headless,
            args=["--disable-blink-features=AutomationControlled", "--start-maximized"]
        )
        context = await browser.new_context(
            viewport={"width": 1280, "height": 800},
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        )
        page = await context.new_page()

        # Build Google Maps search URL
        encoded_query = urllib.parse.quote_plus(search_query)
        url = f"https://www.google.com/maps/search/{encoded_query}"
        
        print(f"🌐 Opening URL: {url}")
        await page.goto(url, wait_until="domcontentloaded", timeout=60000)
        await asyncio.sleep(4)

        # Handle 'Accept all' cookies popup if it appears
        try:
            accept_btn = page.locator("button[aria-label='Accept all'], form[action*='consent'] button").first
            if await accept_btn.is_visible(timeout=3000):
                await accept_btn.click()
                await asyncio.sleep(2)
        except Exception:
            pass

        # Locate the scrollable feed on the left side
        feed_selector = "div[role='feed']"
        try:
            await page.wait_for_selector(feed_selector, timeout=10000)
        except Exception:
            print("❌ Results feed not found or no results returned for this query.")
            await browser.close()
            return

        scroll_attempts = 0
        consecutive_no_new_items = 0

        while len(leads) < max_leads and scroll_attempts < 30:
            # Find all business card elements currently loaded
            items = await page.locator("div[role='feed'] > div > div[role='article'], div[role='feed'] a.hfpxzc").all()
            
            if not items:
                # Fallback selector for items in feed
                items = await page.locator("a[href*='/maps/place/']").all()

            current_count_before = len(leads)

            for item in items:
                if len(leads) >= max_leads:
                    break

                try:
                    # Scroll item into view and click it
                    await item.scroll_into_view_if_needed()
                    await item.click()
                    await asyncio.sleep(2)  # Give drawer time to render details

                    # Extract Business Name
                    name = "N/A"
                    name_locator = page.locator("h1.DUwDvf, div.fontHeadlineLarge").first
                    if await name_locator.is_visible(timeout=2000):
                        name = (await name_locator.inner_text()).strip()

                    if not name or name == "N/A" or name in seen_names:
                        continue
                    seen_names.add(name)

                    # --- CRITICAL CHECK: DOES IT HAVE A WEBSITE? ---
                    # Google Maps website button selectors
                    website_locator = page.locator("a[data-item-id='authority'], [aria-label*='Website'], [aria-label*='website'], a[data-tooltip*='website']").first
                    has_website = False
                    try:
                        if await website_locator.is_visible(timeout=1000):
                            has_website = True
                    except Exception:
                        has_website = False

                    if has_website:
                        print(f"⏩ [SKIPPED - Has Website]: {name}")
                        continue  # Skip this lead!

                    # --- NO WEBSITE FOUND -> EXTRACT FULL DETAILS ---
                    print(f"⭐ [QUALIFIED LEAD - NO WEBSITE!]: {name}")

                    # Extract Category
                    category = "N/A"
                    cat_locator = page.locator("button.DkEaL, span.fontBodyMedium").first
                    if await cat_locator.is_visible(timeout=1000):
                        category = (await cat_locator.inner_text()).strip()

                    # Extract Phone Number
                    phone = "N/A"
                    phone_locator = page.locator("button[data-item-id*='phone:'], [aria-label^='Phone:']").first
                    if await phone_locator.is_visible(timeout=1000):
                        raw_phone = await phone_locator.get_attribute("aria-label")
                        if raw_phone:
                            phone = raw_phone.replace("Phone:", "").strip()
                        else:
                            phone = (await phone_locator.inner_text()).strip()

                    # Extract Email if available in listing
                    email = "N/A"
                    email_locator = page.locator("a[href^='mailto:'], button[data-item-id*='email:'], [aria-label*='Email:']").first
                    try:
                        if await email_locator.is_visible(timeout=800):
                            href = await email_locator.get_attribute("href")
                            if href and href.startswith("mailto:"):
                                email = href.replace("mailto:", "").split("?")[0].strip()
                            else:
                                raw_email_aria = await email_locator.get_attribute("aria-label")
                                email = raw_email_aria.replace("Email:", "").strip() if raw_email_aria else (await email_locator.inner_text()).strip()
                    except Exception:
                        email = "N/A"

                    # Extract Address
                    address = "N/A"
                    addr_locator = page.locator("button[data-item-id='address'], [aria-label^='Address:']").first
                    if await addr_locator.is_visible(timeout=1000):
                        raw_addr = await addr_locator.get_attribute("aria-label")
                        if raw_addr:
                            address = raw_addr.replace("Address:", "").strip()
                        else:
                            address = (await addr_locator.inner_text()).strip()

                    # Extract Rating and Review count
                    rating = "N/A"
                    reviews_count = "0"
                    rating_locator = page.locator("div.F7nice span[aria-hidden='true']").first
                    if await rating_locator.is_visible(timeout=1000):
                        rating = (await rating_locator.inner_text()).strip()

                    reviews_locator = page.locator("div.F7nice span[aria-label*='reviews'], div.F7nice span[aria-label*='review']").first
                    if await reviews_locator.is_visible(timeout=1000):
                        raw_rev = await reviews_locator.get_attribute("aria-label")
                        if raw_rev:
                            reviews_count = raw_rev.replace("reviews", "").replace("review", "").replace("(", "").replace(")", "").strip()

                    lead_info = {
                        "Business Name": name,
                        "Email": email,
                        "Phone": phone,
                        "Category": category,
                        "Rating": rating,
                        "Total Reviews": reviews_count,
                        "Address": address,
                        "Website": "NO WEBSITE ❌",
                        "Google Maps URL": page.url
                    }

                    leads.append(lead_info)
                    print(f"   ✉️ Email: {email} | 📞 Phone: {phone} | 📍 Address: {address[:40]}... | ⭐ Rating: {rating} ({reviews_count})")
                    print(f"   📊 Total Leads Collected So Far: {len(leads)}/{max_leads}\n")

                except Exception as e:
                    # Ignore single element parse hiccups and continue
                    continue

            # Scroll the feed down to fetch more items
            feed = page.locator(feed_selector)
            await feed.evaluate("element => element.scrollBy(0, 1500)")
            await asyncio.sleep(2.5)
            scroll_attempts += 1

            # End of list check
            end_of_list = page.locator("text=\"You've reached the end of the list.\"")
            if await end_of_list.is_visible(timeout=1000):
                print("🏁 Reached end of Google Maps results.")
                break

        await browser.close()

    # Save to Excel & CSV
    if leads:
        df = pd.DataFrame(leads)
        
        # Clean filename based on search query
        clean_name = "".join(c if c.isalnum() else "_" for c in search_query).strip("_")
        output_dir = os.path.dirname(os.path.abspath(__file__))
        csv_file = os.path.join(output_dir, f"leads_{clean_name}.csv")
        excel_file = os.path.join(output_dir, f"leads_{clean_name}.xlsx")

        df.to_csv(csv_file, index=False, encoding="utf-8-sig")
        df.to_excel(excel_file, index=False)

        print("\n=======================================================")
        print(f"🎉 Scraping Completed! Found {len(leads)} qualified leads without websites.")
        print(f"📁 CSV Saved: {csv_file}")
        print(f"📁 Excel Saved: {excel_file}")
        print("=======================================================\n")
        return leads
    else:
        print("\n⚠️ No leads without websites found for this search. Try a different niche or city.\n")
        return []

if __name__ == "__main__":
    # --- YAHAN APNI SEARCH QUERY AUR LIMIT SET KAREIN ---
    SEARCH_NICHE_AND_CITY = "Car Repair in Birmingham"  # Example: "Dentist in Lahore", "Plumber in Dallas"
    MAX_LEADS_NEEDED = 15                               # Kitni leads chahiyein
    HEADLESS_MODE = False                               # False = Browser samne dikhega, True = Background mein chalega

    asyncio.run(scrape_google_maps_no_website(
        search_query=SEARCH_NICHE_AND_CITY,
        max_leads=MAX_LEADS_NEEDED,
        headless=HEADLESS_MODE
    ))
