import asyncio
from gmaps_scraper import scrape_google_maps_no_website

def main():
    print("=" * 60)
    print("🚀 Google Maps Lead Scraper Agent (Only NO-Website Leads)")
    print("=" * 60)
    
    query = input("\n👉 Niche aur City likhein (e.g., 'Dentists in Manchester', 'Plumbers in Houston'): ").strip()
    if not query:
        query = "Car Repair in Manchester"
        print(f"Default query use ho rahi hai: '{query}'")

    limit_input = input("👉 Kitni leads chahiyein? (Default: 20): ").strip()
    try:
        limit = int(limit_input) if limit_input else 20
    except ValueError:
        limit = 20

    headless_choice = input("👉 Browser screen par open ho ya background mein? (1 = Screen par dikhe [Default], 2 = Background mein): ").strip()
    headless = (headless_choice == "2")

    print("\n⏳ Scraper start ho raha hai...\n")
    asyncio.run(scrape_google_maps_no_website(
        search_query=query,
        max_leads=limit,
        headless=headless
    ))

if __name__ == "__main__":
    main()
