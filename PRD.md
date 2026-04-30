# Product Requirements Document (PRD)
## Real-Time Automated Micro-Influencer Discovery & Contextual Outreach System

### 1. Objective
Design and build a fully automated system that discovers Indian micro-influencers dynamically based on real-time keyword inputs. The system must evaluate brand-creator fit using content-context analysis, perform profile enrichment, segment creators autonomously, and generate personalized, context-aware collaboration outreach. 
**Crucial Constraint:** The entire workflow must utilize zero-cost APIs or open-source tools with no reliance on manual creator lists or paid influencer databases.

### 2. Tech Stack Blueprint
* **Backend Framework:** Node.js with NestJS (TypeScript)
* **Database:** PostgreSQL (Core schema, profiles, metrics)
* **Caching & Queue:** Redis + BullMQ (For event-driven asynchronous processing)
* **NLP & Processing:** HuggingFace Free Inference API / local lightweight models (e.g., ONNX-based) for keyword and context extraction
* **APIs / Data Sources:** YouTube Data API (v3), Meta Graph API (Instagram), Playwright/Puppeteer for public metadata fallback

### 3. Core Functional Requirements (Tasks 1-9)

#### Task 1: Real-Time Influencer Discovery Engine
* **Input:** Runtime keyword input (e.g., "olympiad preparation", "affordable makeup India").
* **Process:** Dispatch concurrent discovery jobs to YouTube and Instagram search APIs/scrapers.
* **Outputs:** Unfiltered lists of raw creator handles matching the keywords.

#### Task 2: Automated Filtering & Classification
* **Hard Filters:**
  * **Followers:** 5K – 100K 
  * **Region:** India (inferred via geo-tags, language, bio, currency mentioned)
  * **Activity:** Must have posted related content within the last 30 days.
* **Segmentation:** Automatically cluster approved creators into at least 3 logical segments per query (e.g., Beauty: Skincare Educators, Makeup Tutorials, Product Reviewers) using K-Means clustering on content feature vectors or a deterministic NLP rule-base.

#### Task 3: Profile Enrichment Engine
* **Action:** Automatically enrich raw creator profiles immediately after passing filters.
* **Required Data Points:** Platform, exact follower count, estimated engagement rate, content themes, niche classification, profile link, and contact email (extracted via regex from bio or public 'About' sections).

#### Task 4: Content Context Intelligence Layer
* **Action:** Analyze the creator’s actual recent content (not just bio) to extract true themes.
* **Sources:** Video transcripts, captions, hashtags, video titles, and descriptions.
* **Logic:** Use NLP keyword extraction to flag specific signals (e.g., "investing basics", "budgeting advice") ensuring classification is contextually accurate.

#### Task 5: Brand–Creator Fit Matching Engine
* **Action:** Compute a "Relevance Score" (0-100) combining:
  * Topic alignment (creator content vs brand keywords)
  * Engagement quality
  * Audience geo-relevance (India weighting)
* **Output:** A quantitative match score justifying why a creator fits a specific brand campaign.

#### Task 6: Personalized Outreach Message Generator
* **Variables injected:** Creator niche, recent specific content theme, collaboration value prop, audience relevance.
* **Output A (Email):** 60–90 words highlighting collaboration pitch.
* **Output B (Instagram DM):** 15–30 words for quick, native engagement.
* **Constraint:** Strict anti-templating mechanics. Outputs must sound human, verified by an LLM prompt configuration.

#### Task 7: Outreach Automation Layer
* **Email Path:** Automated dispatch via Nodemailer + Gmail SMTP / Brevo free tier.
* **Instagram Path:** Instagrapi (Python microservice/script triggered by NestJS) or Meta Graph API (for compliant business accounts).
* **Workflows:** Sequential cadence (e.g., Initial DM -> Wait 48h -> Follow-up Email). Support retry and bounding logic to avoid platform spam bans.

#### Task 8: End-to-End Workflow Architecture
**Workflow Pipeline Strategy:**
1. **[Start]** Keyword Input API
2. **[Queue]** Dispatch Discovery Jobs (YouTube/IG)
3. **[Filter]** Follower count & Geo check (5k-100k, India)
4. **[NLP]** Content Analysis & Context Intelligence Extraction
5. **[Score]** Brand-Fit Matching & Clustering/Segmentation
6. **[Enrich]** Fetch Emails/Links
7. **[Generate]** AI Message Crafting (Email & DM)
8. **[Execute]** Outreach Automation Engine (SMTP / API) -> **[End]**

#### Task 9: Collaboration Strategy Layer
* **Logic Rules:** Based on the assigned segment (Task 2) and Fit Score (Task 5), map creators to a collaboration strategy.
* **Mappings (Examples):** 
  * "Skincare Educators" -> Product Trials
  * "Budgeting Educators" -> Affiliate Programs
  * "Student Competition Awareness" -> UGC Partnerships

### 4. Constraints & Non-Functional Requirements
* **Zero Cost Constraint:** Must only use free tier APIs, OSS libraries, and local open-source models for NLP/generation.
* **Real-time Performance:** Initial discovery pool returned in < 30 seconds. Enrichment queued asynchronously via Redis.
* **No Pre-cooked Data:** Absolute ban on hardcoded data, manual JSON lists, or paid databases like Modash/HypeAuditor.

### 5. Success Metrics
* **Discovery Yield:** Returns > 20 valid micro-influencers per complex keyword input within 3 minutes.
* **Enrichment Success:** Successfully extracts email or DM pathways for > 70% of filtered creators.
* **Score Validity:** Fit scorings appropriately downgrade irrelevant massive accounts and promote 15k follower gems.