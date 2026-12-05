use laravel::view::{View, view};
use serde_json::{Value, json};

use super::{shell, with};

#[laravel::auth::page(home)]
pub async fn index() -> laravel::Result<View> {
    let data = json!({
        "stats": [
            { "label": "Total revenue", "value": "$84,320", "delta": "18.2%", "up": true,  "icon": "dollar", "tone": "pink",
              "spark": "32,40,36,48,44,58,54,66,62,74" },
            { "label": "New users",     "value": "2,481",   "delta": "9.4%",  "up": true,  "icon": "users",  "tone": "violet",
              "spark": "20,24,22,30,28,26,34,38,36,42" },
            { "label": "Orders",        "value": "1,093",   "delta": "3.1%",  "up": false, "icon": "cart",   "tone": "orange",
              "spark": "48,44,46,40,42,38,40,36,38,34" },
            { "label": "Conversion",    "value": "3.86%",   "delta": "0.4 pt","up": true,  "icon": "chart",  "tone": "green",
              "spark": "30,32,31,34,33,36,35,37,38,39" },
        ],
        "revenue": revenue_chart(),
        "traffic": {
            "label": "Traffic by source",
            "center": "9.9k",
            "caption": "Visits",
            "items": [
                { "label": "Organic search", "value": 4210, "display": "4,210", "share": 42, "color": "var(--rm-pink)" },
                { "label": "Direct",         "value": 2630, "display": "2,630", "share": 27, "color": "var(--rm-violet)" },
                { "label": "Referral",       "value": 1480, "display": "1,480", "share": 15, "color": "var(--rm-indigo)" },
                { "label": "Social",         "value": 980, "display": "980", "share": 10,  "color": "var(--rm-orange)" },
                { "label": "Email",          "value": 610, "display": "610", "share": 6,  "color": "var(--rm-green)" },
            ],
        },
        "orders": [
            { "id": "#10492", "customer": "Lena Park",    "initials": "LP", "date": "Dec 05, 2026", "amount": "$1,240.00", "status": "Paid",     "tone": "green" },
            { "id": "#10491", "customer": "Noah Fischer", "initials": "NF", "date": "Dec 05, 2026", "amount": "$86.50",    "status": "Pending",  "tone": "orange" },
            { "id": "#10490", "customer": "Sofia Reyes",  "initials": "SR", "date": "Dec 04, 2026", "amount": "$420.00",   "status": "Shipped",  "tone": "violet" },
            { "id": "#10489", "customer": "Marcus Hale",  "initials": "MH", "date": "Dec 04, 2026", "amount": "$2,980.00", "status": "Paid",     "tone": "green" },
            { "id": "#10482", "customer": "Rita Okafor",  "initials": "RO", "date": "Dec 03, 2026", "amount": "$310.00",   "status": "Refunded", "tone": "red" },
            { "id": "#10481", "customer": "Theo Grant",   "initials": "TG", "date": "Dec 03, 2026", "amount": "$64.00",    "status": "Paid",     "tone": "green" },
        ],
        "activity": [
            { "who": "Lena Park",   "what": "published 4 articles",         "when": "2 min ago",  "icon": "content",      "tone": "green" },
            { "who": "Marcus Hale", "what": "refunded order #10482",        "when": "18 min ago", "icon": "dollar",       "tone": "orange" },
            { "who": "Theo Grant",  "what": "invited 12 users",             "when": "1 h ago",    "icon": "users",        "tone": "violet" },
            { "who": "System",      "what": "completed the nightly backup", "when": "6 h ago",    "icon": "check-circle", "tone": "indigo" },
            { "who": "Ava Moreno",  "what": "changed the Editor role",      "when": "Yesterday",  "icon": "shield",       "tone": "pink" },
        ],
        "products": [
            { "name": "Pro plan (annual)", "sales": "$32,400", "pct": 86, "tone": "pink" },
            { "name": "Team plan",         "sales": "$21,180", "pct": 64, "tone": "violet" },
            { "name": "Add-on: Storage",   "sales": "$9,760",  "pct": 38, "tone": "indigo" },
            { "name": "Starter plan",      "sales": "$6,420",  "pct": 24, "tone": "orange" },
        ],
        "health": [
            { "label": "API uptime",       "value": "99.98%",      "pct": 99, "tone": "green" },
            { "label": "Queue throughput", "value": "7.2k jobs/h", "pct": 72, "tone": "violet" },
            { "label": "Storage used",     "value": "46 / 100 GB", "pct": 46, "tone": "mix" },
            { "label": "Error budget",     "value": "18% spent",   "pct": 18, "tone": "pink" },
        ],
    });

    Ok(view("admin.dashboard", with(shell("dashboard", "Dashboard").await?, data)))
}

/// Revenue for three ranges, each with the current and the previous period.
fn revenue_chart() -> Value {
    let wave = |n: usize, base: f64, amp: f64, trend: f64, phase: f64| -> Vec<u32> {
        (0..n)
            .map(|i| {
                let i = i as f64;
                (base + trend * i + amp * (i * 0.55 + phase).sin() + amp * 0.4 * (i * 1.7).cos())
                    as u32
            })
            .collect()
    };
    let days: Vec<String> = (6..=30)
        .chain(1..=5)
        .map(|d| {
            if d >= 6 {
                format!("Nov {d}")
            } else {
                format!("Dec {d}")
            }
        })
        .collect();
    let series = |cur: Vec<u32>, prev: Vec<u32>| {
        json!([
            { "name": "This period",     "values": cur,  "color": "var(--rm-pink)" },
            { "name": "Previous period", "values": prev, "color": "var(--rm-violet)", "dashed": true },
        ])
    };

    json!({
        "label": "Revenue, this period vs previous period",
        "prefix": "$",
        "range": "30d",
        "ranges": {
            "7d":  { "labels": ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
                     "series": series(vec![2480, 3120, 2890, 3640, 3410, 4020, 3780], vec![2210, 2540, 2610, 2980, 2870, 3150, 3020]) },
            "30d": { "labels": days, "series": series(wave(30, 2400.0, 420.0, 52.0, 0.0), wave(30, 2200.0, 360.0, 30.0, 1.2)) },
            "12m": { "labels": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
                     "series": series(vec![48200, 51800, 56400, 54900, 61200, 66800, 64100, 70300, 74600, 72800, 79900, 84320],
                                      vec![39100, 41200, 44800, 43900, 47600, 50200, 49800, 53600, 55100, 57900, 60400, 63800]) },
        },
    })
}
