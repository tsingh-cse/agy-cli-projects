import time
import re
import requests
import feedparser
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache for feed data (expires in 5 minutes)
cache = {
    "data": None,
    "last_fetched": 0,
    "expiry": 300
}

def extract_title(html_content):
    # Remove HTML tags
    text = re.sub(r'<[^>]+>', '', html_content)
    # Normalize spaces
    text = re.sub(r'\s+', ' ', text).strip()
    
    # Try to match the first sentence ending with . or ! or ? followed by a space and capital letter or end of string
    match = re.search(r'^.*?[.!?](?=\s[A-Z]|$)', text)
    if match:
        sentence = match.group(0).strip()
        if len(sentence) >= 15:
            return sentence
            
    # Fallback: Split on period
    sentences = text.split('.')
    if sentences and len(sentences[0]) >= 15:
        return sentences[0].strip() + '.'
        
    # Final fallback: Truncate at word boundary
    if len(text) > 80:
        truncated = text[:80]
        last_space = truncated.rfind(' ')
        if last_space > 40:
            return truncated[:last_space] + '...'
        return truncated + '...'
    return text

def fetch_and_parse_feed(force_refresh=False):
    current_time = time.time()
    
    # Return cached data if valid and not forced to refresh
    if not force_refresh and cache["data"] and (current_time - cache["last_fetched"] < cache["expiry"]):
        return cache["data"], "cached"
    
    try:
        # Fetch the feed with a timeout
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        
        # Parse feed content
        feed = feedparser.parse(response.content)
        
        if not feed.entries and feed.bozo:
            raise Exception("Malformed XML or feed parsing error.")
            
        all_updates = []
        for entry in feed.entries:
            # The title of each entry in Google's feed represents the update date (e.g. "June 15, 2026")
            date_str = entry.get('title', 'BigQuery Update')
            base_link = entry.get('link', 'https://cloud.google.com/bigquery/docs/release-notes')
            entry_id = entry.get('id', '')
            
            content_val = ""
            if 'content' in entry and len(entry.content) > 0:
                content_val = entry.content[0].value
            elif 'summary' in entry:
                content_val = entry.summary
                
            # Split the entry content by <h3>Category</h3>
            parts = re.split(r'<h3>(.*?)</h3>', content_val)
            
            # If the entry has text before the first <h3> tag, add it as a general update
            first_part = parts[0].strip()
            if first_part:
                title = extract_title(first_part)
                all_updates.append({
                    'id': f"{entry_id}-0",
                    'date': date_str,
                    'category': 'General',
                    'title': title,
                    'content': first_part,
                    'link': base_link
                })
                
            # Iterate through matched category-content blocks
            update_idx = 1
            for i in range(1, len(parts), 2):
                if i + 1 < len(parts):
                    category = parts[i].strip()
                    content = parts[i+1].strip()
                    if content:
                        category_clean = category.title()
                        title = extract_title(content)
                        all_updates.append({
                            'id': f"{entry_id}-{update_idx}",
                            'date': date_str,
                            'category': category_clean,
                            'title': title,
                            'content': content,
                            'link': base_link
                        })
                        update_idx += 1
                        
        cache["data"] = all_updates
        cache["last_fetched"] = current_time
        return all_updates, "fresh"
        
    except Exception as e:
        # If fetching fails but we have cached data, fall back to cache
        if cache["data"]:
            return cache["data"], "stale_fallback"
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    try:
        force = request.args.get('refresh', 'false').lower() == 'true'
        entries, status = fetch_and_parse_feed(force_refresh=force)
        return jsonify({
            'status': 'success',
            'source': status,
            'last_fetched': cache['last_fetched'],
            'data': entries
        })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, host='127.0.0.1', port=5000)
