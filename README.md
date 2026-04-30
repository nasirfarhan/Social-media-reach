# Social Media Reach

## Task 1 Implementation (Starter)
This workspace includes a NestJS-based discovery endpoint for runtime keyword input across YouTube and Instagram.

### Quick Start
1. Install dependencies
2. Run the API

### Environment
- `APIFY_TOKEN` for Apify API access
- `APIFY_YOUTUBE_ACTOR_ID` for YouTube scraping (default: `streamers/youtube-scraper`)
- `APIFY_INSTAGRAM_HASHTAG_ACTOR_ID` for hashtag discovery (default: `apify/instagram-hashtag-scraper`)
- `APIFY_INSTAGRAM_PROFILE_ACTOR_ID` for profile enrichment (default: `apify/instagram-profile-scraper`)
- `APIFY_INSTAGRAM_POST_ACTOR_ID` for recent posts (default: `apify/instagram-post-scraper`)
- `APIFY_TWITTER_ACTOR_ID` for the Tweet Scraper V2 actor (default: `apify/tweet-scraper-v2`)

### Scripts
- `npm run start:dev`

### API
- `POST /discovery/search`

Sample payload:
```json
{
  "keywords": ["olympiad preparation", "cbse math tricks"],
  "platforms": ["youtube", "instagram", "twitter"],
  "limit": 50,
  "brand": {
    "category": "education",
    "offering": "assessment ecosystem partnerships",
    "keywords": ["olympiad", "mock tests", "scholarship", "practice"]
  }
}
```

### Task 2 Output
The response now includes:
- `filtered`: creators that pass follower-range, India region, keyword relevance, and recent activity checks
- `segments`: at least three automated clusters based on content signals

### Task 5 Output
When `brand` is provided, the response includes:
- `brandFit`: creator score with a mapped collaboration type

### Task 6 Output
When `brand` is provided, the response includes:
- `outreach`: email (60-90 words) and Instagram DM (15-30 words) tailored to creator niche and recent themes

### Task 7 Automation (Outline)
Email automation can be executed programmatically using:
- Gmail SMTP (via Nodemailer)
- SendGrid free tier
- Brevo free tier

Typical flow:
1. Generate outreach messages from content signals.
2. Send initial email/DM via the chosen provider.
3. Track delivery and responses in a status table.
4. Trigger follow-ups based on no-response windows (48-72 hours).

### Gmail SMTP (API)
- `POST /outreach/send-email`

Payload:
```json
{
  "to": "creator@example.com",
  "subject": "Collaboration inquiry",
  "body": "Hi ..."
}
```

### Auto Send (Discovery)
To auto-send outreach emails, pass:
```json
{
  "sendEmail": true,
  "emailRecipients": [
    { "handle": "@creator", "email": "creator@example.com" }
  ]
}
```

### UI Tester
Run the API locally and open the hosted UI:
- Start the API with `npm run start:dev`
- Visit `http://localhost:3000/`
