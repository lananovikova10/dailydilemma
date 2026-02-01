# Daily Dilemma - Reddit Scraper

This project scrapes top dilemmas from Reddit's r/WouldYouRather subreddit for use in a daily dilemma feature.

## Features

- Scrapes top 50 posts from r/WouldYouRather (all time)
- Filters for SFW content only
- Extracts two options from "Would You Rather" posts
- Validates balanced dilemmas (not obvious choices)
- Outputs structured JSON with engagement metrics

## Installation

Install required dependencies:

```bash
pip3 install -r requirements.txt
```

## Usage

Run the scraper:

```bash
python3 scrape_reddit.py
```

This will create `dilemmas_raw.json` with up to 50 dilemmas.

## Output Format

The script outputs `dilemmas_raw.json` with the following structure:

```json
[
  {
    "source_url": "https://www.reddit.com/r/WouldYouRather/...",
    "option_a": "First option text",
    "option_b": "Second option text",
    "upvotes": 1234,
    "comments": 567,
    "upvote_ratio": 0.95,
    "created_utc": 1738262401
  }
]
```

## Filtering Criteria

The script applies the following filters:

1. **SFW Only**: Removes NSFW posts
2. **Valid Format**: Must contain two clear options separated by "or"
3. **Balanced**: Upvote ratio must be >= 0.5
4. **Engagement**: Sorts by upvotes to get most popular dilemmas

## Implementation Details

- Uses Reddit's public JSON API (no authentication required)
- Implements rate limiting (2-second delay between requests)
- Fetches 100 posts initially to account for filtering
- Returns top 50 after filtering

## Notes

- The script respects Reddit's API with appropriate User-Agent and rate limiting
- Output file is excluded from git via .gitignore
- Only uses publicly available data from Reddit
