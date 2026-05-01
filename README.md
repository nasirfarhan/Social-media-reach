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

---

## System Architecture Diagram

```mermaid
flowchart LR
  A[Discovery] --> B[Enrichment]
  B --> C[Personalization]
  C --> D[Outreach]
```

## Workflow Explanation (Step-by-Step)

1. **Discovery**
  - Accepts runtime keywords + optional platforms.
  - Dispatches platform-specific discovery jobs (YouTube/Instagram/Twitter).
2. **Filtering**
  - Applies follower range, geo relevance, and activity checks.
  - Removes duplicates across platforms.
3. **Enrichment**
  - Expands creator profiles with profile URLs, themes, and contact signals.
4. **Segmentation**
  - Clusters filtered creators into content-based segments.
5. **Brand Fit Scoring (Optional)**
  - Calculates a relevance score and a collaboration mapping.
6. **Personalization (Optional)**
  - Generates outreach messages using brand + creator signals.
7. **Outreach Dispatch (Optional)**
  - Sends emails via SMTP when `sendEmail` + `emailRecipients` are provided.

## Sample Enriched Creator Output (Schema)

```json
{
  "platform": "instagram",
  "handle": "@creator",
  "profileUrl": "https://instagram.com/creator",
  "matchedKeywords": ["olympiad", "math tricks"],
  "followers": 24000,
  "region": "India",
  "lastActiveAt": "2026-04-28T10:00:00.000Z",
  "themes": ["education", "exam prep"],
  "contact": {
   "email": "creator@example.com",
   "source": "bio"
  }
}
```

## Sample Generated Outreach Messages

**Email (60-90 words)**

```text
Hi @creator,

I have been following your recent exam-prep tips, especially the way you break down olympiad problems into quick, repeatable steps. We are building an assessment ecosystem for students and would love to explore a collaboration that highlights practice-driven learning. If you are open, I can share a few formats that align with your current content themes. Happy to tailor this around your audience preferences.

Thanks!
```

**Instagram DM (15-30 words)**

```text
Loved your olympiad breakdowns. We are building a student assessment platform and would love a quick collab chat if you are open.
```

## Automation Execution Explanation

**API workflow (pseudo-pipeline)**

```text
POST /discovery/search
  -> discover creators per platform
  -> filter + segment creators
  -> if brand provided:
     score brand fit
     generate outreach messages
  -> if sendEmail true:
     map handles to emails
     send via SMTP
  -> return discovery + outreach results
```
