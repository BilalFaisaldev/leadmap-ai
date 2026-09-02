import sqlite3
import os
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "leads.db")

def get_db_connection():
    conn = sqlite3.connect(DB_PATH, timeout=30.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA busy_timeout=15000;")
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Campaigns table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS campaigns (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            platform TEXT DEFAULT 'all',
            niche TEXT NOT NULL,
            location TEXT,
            created_at TEXT NOT NULL,
            total_scraped INTEGER DEFAULT 0,
            qualified_leads INTEGER DEFAULT 0,
            no_website_count INTEGER DEFAULT 0,
            with_website_count INTEGER DEFAULT 0,
            no_website_percentage REAL DEFAULT 0.0,
            avg_rating REAL DEFAULT 0.0,
            verified_phones INTEGER DEFAULT 0
        )
    """)

    # Leads table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS leads (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            campaign_id INTEGER NOT NULL,
            platform TEXT DEFAULT 'google_maps',
            name TEXT NOT NULL,
            title_role TEXT DEFAULT '',
            company TEXT DEFAULT '',
            phone TEXT DEFAULT '',
            email TEXT DEFAULT '',
            has_phone INTEGER DEFAULT 0,
            has_website INTEGER DEFAULT 0,
            website TEXT,
            address TEXT,
            rating REAL DEFAULT 0.0,
            reviews INTEGER DEFAULT 0,
            category TEXT,
            target_url TEXT,
            created_at TEXT NOT NULL,
            FOREIGN KEY (campaign_id) REFERENCES campaigns (id) ON DELETE CASCADE
        )
    """)

    # Migrations for missing columns if table existed
    for col, table, col_type in [
        ("platform", "campaigns", "TEXT DEFAULT 'all'"),
        ("platform", "leads", "TEXT DEFAULT 'google_maps'"),
        ("title_role", "leads", "TEXT DEFAULT ''"),
        ("company", "leads", "TEXT DEFAULT ''"),
        ("email", "leads", "TEXT DEFAULT ''"),
        ("target_url", "leads", "TEXT DEFAULT ''")
    ]:
        try:
            cursor.execute(f"ALTER TABLE {table} ADD COLUMN {col} {col_type}")
        except Exception:
            pass

    conn.commit()
    conn.close()

def save_campaign_and_leads(stats, leads):
    """Saves a new scraping campaign and all its leads permanently to SQLite"""
    conn = get_db_connection()
    cursor = conn.cursor()
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    platform = stats.get("platform", "all")

    try:
        cursor.execute("""
            INSERT INTO campaigns (
                platform, niche, location, created_at, total_scraped, qualified_leads,
                no_website_count, with_website_count, no_website_percentage,
                avg_rating, verified_phones
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            platform,
            stats.get("niche", "Local Business"),
            stats.get("location", "Global"),
            now_str,
            int(stats.get("total_scraped", len(leads))),
            len(leads),
            int(stats.get("no_website_count", 0)),
            int(stats.get("with_website_count", 0)),
            float(stats.get("no_website_percentage", 0.0)),
            float(stats.get("avg_rating", 0.0)),
            int(stats.get("verified_phones", 0))
        ))

        campaign_id = cursor.lastrowid

        for idx, lead in enumerate(leads):
            cursor.execute("""
                INSERT INTO leads (
                    campaign_id, platform, name, title_role, company, phone, email,
                    has_phone, has_website, website, address, rating, reviews,
                    category, target_url, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                campaign_id,
                lead.get("platform") or platform,
                lead.get("name", "Unnamed Lead"),
                lead.get("title_role") or lead.get("designation") or "",
                lead.get("company") or "",
                lead.get("phone") or "",
                lead.get("email") or "",
                1 if lead.get("has_phone") else 0,
                1 if lead.get("has_website") else 0,
                lead.get("website") or "",
                lead.get("address", ""),
                float(lead.get("rating", 0.0)),
                int(lead.get("reviews", 0)),
                lead.get("category", ""),
                lead.get("target_url") or lead.get("maps_url") or lead.get("profile_url") or "",
                now_str
            ))

        conn.commit()
        return campaign_id
    finally:
        conn.close()

def get_all_campaigns():
    """Returns all past saved campaigns with summary counts"""
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT * FROM campaigns ORDER BY id DESC")
        rows = cursor.fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()

def get_campaign_by_id(campaign_id):
    """Returns a specific campaign and its leads"""
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT * FROM campaigns WHERE id = ?", (campaign_id,))
        camp_row = cursor.fetchone()
        if not camp_row:
            return None, []

        cursor.execute("SELECT * FROM leads WHERE campaign_id = ? ORDER BY id ASC", (campaign_id,))
        lead_rows = cursor.fetchall()

        campaign = dict(camp_row)
        leads = []
        for idx, r in enumerate(lead_rows):
            d = dict(r)
            d["has_phone"] = bool(d["has_phone"])
            d["has_website"] = bool(d["has_website"])
            d["website"] = d["website"] if d["has_website"] else None
            d["maps_url"] = d.get("target_url") or ""
            d["display_id"] = idx + 1
            leads.append(d)

        return campaign, leads
    finally:
        conn.close()

def get_latest_campaign():
    """Returns the most recent campaign and its leads"""
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT id FROM campaigns ORDER BY id DESC LIMIT 1")
        row = cursor.fetchone()
        if row:
            return get_campaign_by_id(row["id"])
        return None, []
    finally:
        conn.close()

def delete_campaign(campaign_id):
    """Deletes a campaign and cascades its leads"""
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("DELETE FROM leads WHERE campaign_id = ?", (campaign_id,))
        cursor.execute("DELETE FROM campaigns WHERE id = ?", (campaign_id,))
        conn.commit()
        return True
    finally:
        conn.close()
