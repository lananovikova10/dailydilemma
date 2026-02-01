#!/usr/bin/env python3
"""
Scrape top dilemmas from Reddit r/WouldYouRather
"""

import requests
import json
import time
import re
from typing import List, Dict, Optional


def fetch_top_posts(subreddit: str = "WouldYouRather", limit: int = 50, time_filter: str = "all") -> List[Dict]:
    """
    Fetch top posts from a subreddit using Reddit's JSON API

    Args:
        subreddit: Name of the subreddit
        limit: Number of posts to fetch (max 100 per request)
        time_filter: Time filter (hour, day, week, month, year, all)

    Returns:
        List of post data dictionaries
    """
    posts = []
    after = None

    headers = {
        'User-Agent': 'DailyDilemma/1.0 (Educational Research)'
    }

    while len(posts) < limit:
        # Build URL with pagination
        url = f"https://www.reddit.com/r/{subreddit}/top.json"
        params = {
            't': time_filter,
            'limit': min(100, limit - len(posts))
        }

        if after:
            params['after'] = after

        try:
            response = requests.get(url, headers=headers, params=params)
            response.raise_for_status()
            data = response.json()

            children = data['data']['children']

            if not children:
                break

            for child in children:
                post_data = child['data']
                posts.append(post_data)

            # Get pagination token
            after = data['data']['after']

            if not after:
                break

            # Be respectful to Reddit's API
            time.sleep(2)

        except Exception as e:
            print(f"Error fetching posts: {e}")
            break

    return posts[:limit]


def extract_options(title: str) -> Optional[tuple[str, str]]:
    """
    Extract option_a and option_b from post title

    Common patterns:
    - "WYR: option A or option B?"
    - "Would you rather option A or option B"
    - "option A OR option B?"
    """
    title = title.strip()

    # Remove common prefixes
    title = re.sub(r'^(WYR:?|Would you rather)\s*', '', title, flags=re.IGNORECASE)

    # Try to split by " or " (case insensitive)
    parts = re.split(r'\s+or\s+', title, maxsplit=1, flags=re.IGNORECASE)

    if len(parts) == 2:
        option_a = parts[0].strip().strip('?').strip()
        option_b = parts[1].strip().strip('?').strip()

        # Basic validation - both options should have some content
        if len(option_a) > 5 and len(option_b) > 5:
            return (option_a, option_b)

    return None


def is_sfw_content(post: Dict) -> bool:
    """
    Check if post is SFW (Safe For Work)
    """
    # Check NSFW flag
    if post.get('over_18', False):
        return False

    # Check for NSFW flair
    flair = post.get('link_flair_text', '').lower()
    if 'nsfw' in flair:
        return False

    return True


def is_balanced_dilemma(title: str, upvote_ratio: float) -> bool:
    """
    Check if dilemma is balanced (not an obvious choice)

    Args:
        title: Post title
        upvote_ratio: Ratio of upvotes (0.0 to 1.0)

    Returns:
        True if dilemma appears balanced
    """
    # If upvote ratio is very high, it might be too obvious/easy
    # But we also want popular posts, so we'll be lenient
    if upvote_ratio < 0.5:
        return False

    # Check for red flag keywords that suggest obvious/extreme choices
    red_flags = [
        r'\$\d{6,}',  # Very large money amounts (usually obvious)
        r'die|death|kill',  # Death-related (might be too extreme)
        r'torture',  # Extreme violence
    ]

    title_lower = title.lower()
    for pattern in red_flags:
        if re.search(pattern, title_lower):
            # These aren't strict filters, just warnings
            # We'll still allow them if they're popular
            pass

    return True


def filter_and_format_posts(posts: List[Dict]) -> List[Dict]:
    """
    Filter posts based on criteria and format output
    """
    dilemmas = []

    for post in posts:
        # Check SFW
        if not is_sfw_content(post):
            continue

        # Extract options
        title = post.get('title', '')
        options = extract_options(title)

        if not options:
            continue

        option_a, option_b = options

        # Check balance
        upvote_ratio = post.get('upvote_ratio', 0.5)
        if not is_balanced_dilemma(title, upvote_ratio):
            continue

        # Format dilemma
        dilemma = {
            'source_url': f"https://www.reddit.com{post.get('permalink', '')}",
            'option_a': option_a,
            'option_b': option_b,
            'upvotes': post.get('ups', 0),
            'comments': post.get('num_comments', 0),
            'upvote_ratio': upvote_ratio,
            'created_utc': post.get('created_utc', 0)
        }

        dilemmas.append(dilemma)

    return dilemmas


def main():
    """
    Main function to scrape and save Reddit dilemmas
    """
    print("Fetching top posts from r/WouldYouRather...")

    # Fetch more than 50 to account for filtering
    posts = fetch_top_posts(subreddit="WouldYouRather", limit=100, time_filter="all")

    print(f"Fetched {len(posts)} posts")

    print("Filtering and formatting dilemmas...")
    dilemmas = filter_and_format_posts(posts)

    print(f"Filtered to {len(dilemmas)} valid dilemmas")

    # Take top 50 by upvotes
    dilemmas.sort(key=lambda x: x['upvotes'], reverse=True)
    dilemmas = dilemmas[:50]

    # Save to JSON
    output_file = 'dilemmas_raw.json'
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(dilemmas, f, indent=2, ensure_ascii=False)

    print(f"\nSaved {len(dilemmas)} dilemmas to {output_file}")

    # Print sample
    if dilemmas:
        print("\nSample dilemma:")
        print(f"Option A: {dilemmas[0]['option_a']}")
        print(f"Option B: {dilemmas[0]['option_b']}")
        print(f"Upvotes: {dilemmas[0]['upvotes']}")
        print(f"Comments: {dilemmas[0]['comments']}")
        print(f"URL: {dilemmas[0]['source_url']}")


if __name__ == '__main__':
    main()
