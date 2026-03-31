"""
AlphaMetricX - AI Marketing Audit API
Vercel Serverless Function (Python)
10 parallel Claude-powered agents for PR agencies
"""
import os
import json
import time
import re
import concurrent.futures
from http.server import BaseHTTPRequestHandler
import anthropic
from datetime import datetime, timezone

client = anthropic.Anthropic(api_key=os.environ.get("ANTHROPIC_API_KEY", ""))

CACHE_TTL = 3600
_cache = {}

AGENTS = {
    "content": {
        "name": "Content & Messaging",
        "icon": "✍️",
        "prompt": """You are a senior content strategist at a top-tier PR agency. Analyse the website at {url}.
Evaluate: headline clarity, value proposition, body copy quality, CTA effectiveness, tone of voice alignment, narrative coherence, storytelling arc, and messaging hierarchy.
Be specific, actionable, and think like someone preparing a client pitch deck.
Return ONLY this JSON (no markdown, no explanation):
{{"score": 72, "grade": "B", "summary": "2-3 sentence executive summary here", "strengths": ["strength 1 with specific detail", "strength 2 with specific detail", "strength 3"], "improvements": ["improvement 1 with specific action", "improvement 2 with specific action", "improvement 3"], "quick_wins": ["quick win 1 - doable in 1 day", "quick win 2 - doable in 1 day"], "pr_angle": "1-2 sentence PR story angle this brand could pitch to media"}}"""
    },
    "conversion": {
        "name": "Conversion & UX",
        "icon": "🎯",
        "prompt": """You are a CRO and UX expert at a growth agency. Analyse the website at {url}.
Evaluate: CTA button placement and copy, form friction points, trust signals, social proof quality, pricing clarity, user journey flow, above-the-fold effectiveness, mobile UX signals, and checkout/contact friction.
Return ONLY this JSON (no markdown, no explanation):
{{"score": 58, "grade": "C+", "summary": "2-3 sentence executive summary here", "strengths": ["strength 1", "strength 2", "strength 3"], "improvements": ["improvement 1", "improvement 2", "improvement 3"], "quick_wins": ["quick win 1", "quick win 2"], "revenue_impact": "Estimated conversion lift if top 2 issues are fixed (e.g. +15-25% leads)"}}"""
    },
    "seo": {
        "name": "SEO & Discoverability",
        "icon": "🔍",
        "prompt": """You are an SEO director with 10+ years experience. Analyse the website at {url}.
Evaluate: title tag optimisation, meta descriptions, H1/H2 hierarchy, keyword intent alignment, internal linking signals, page speed indicators, schema markup presence, local SEO signals, and content depth for target queries.
Return ONLY this JSON (no markdown, no explanation):
{{"score": 81, "grade": "A-", "summary": "2-3 sentence executive summary here", "strengths": ["strength 1", "strength 2", "strength 3"], "improvements": ["improvement 1", "improvement 2", "improvement 3"], "quick_wins": ["quick win 1", "quick win 2"], "top_keyword_opportunity": "The single highest-value keyword gap this site should target immediately"}}"""
    },
    "competitive": {
        "name": "Competitive Positioning",
        "icon": "⚔️",
        "prompt": """You are a competitive intelligence analyst at a strategy consultancy. Analyse the website at {url}.
Evaluate: unique value proposition clarity, key differentiators vs likely competitors, messaging gaps, category positioning, price anchoring, competitive moat signals, and white-space opportunities in their market.
Return ONLY this JSON (no markdown, no explanation):
{{"score": 64, "grade": "C+", "summary": "2-3 sentence executive summary here", "strengths": ["strength 1", "strength 2", "strength 3"], "improvements": ["improvement 1", "improvement 2", "improvement 3"], "quick_wins": ["quick win 1", "quick win 2"], "competitive_gap": "The single biggest competitive advantage they are not communicating"}}"""
    },
    "brand": {
        "name": "Brand & Trust",
        "icon": "🏆",
        "prompt": """You are a brand strategist and creative director. Analyse the website at {url}.
Evaluate: visual identity consistency, brand voice authenticity, trust signals (testimonials, case studies, media mentions, certifications), team/about page quality, contact accessibility, brand story clarity, and premium vs commodity positioning.
Return ONLY this JSON (no markdown, no explanation):
{{"score": 76, "grade": "B+", "summary": "2-3 sentence executive summary here", "strengths": ["strength 1", "strength 2", "strength 3"], "improvements": ["improvement 1", "improvement 2", "improvement 3"], "quick_wins": ["quick win 1", "quick win 2"], "brand_archetype": "The brand archetype this company projects (e.g. The Expert, The Rebel, The Caregiver) and whether it is intentional"}}"""
    },
    "pr_media": {
        "name": "PR & Media Readiness",
        "icon": "📰",
        "prompt": """You are a PR director who has placed stories in Forbes, TechCrunch, and national press. Analyse the website at {url}.
Evaluate: newsroom/press page quality, media-ready assets (logos, headshots, boilerplate), story angles available, founder/leadership thought leadership positioning, awards and recognition signals, crisis communication readiness, and journalist-friendly content.
Return ONLY this JSON (no markdown, no explanation):
{{"score": 55, "grade": "C", "summary": "2-3 sentence executive summary here", "strengths": ["strength 1", "strength 2"], "improvements": ["improvement 1", "improvement 2", "improvement 3"], "quick_wins": ["quick win 1", "quick win 2"], "top_story_angle": "The single most compelling media story angle hidden in this brand right now"}}"""
    },
    "social_proof": {
        "name": "Social Proof & Authority",
        "icon": "⭐",
        "prompt": """You are a reputation and authority-building specialist. Analyse the website at {url}.
Evaluate: testimonial quality and specificity, case study depth, client logo credibility, review/rating integration, UGC signals, influencer or expert endorsements, industry awards, thought leadership content, and community signals.
Return ONLY this JSON (no markdown, no explanation):
{{"score": 60, "grade": "C+", "summary": "2-3 sentence executive summary here", "strengths": ["strength 1", "strength 2", "strength 3"], "improvements": ["improvement 1", "improvement 2", "improvement 3"], "quick_wins": ["quick win 1", "quick win 2"], "authority_gap": "The most credible authority signal this brand is missing that competitors likely have"}}"""
    },
    "demand_gen": {
        "name": "Demand Generation",
        "icon": "📈",
        "prompt": """You are a demand generation and performance marketing expert. Analyse the website at {url}.
Evaluate: lead magnet quality, email capture strategy, retargeting pixel readiness signals, content marketing depth, free resource/tool availability, webinar or event marketing, nurture sequence signals, and bottom-of-funnel conversion paths.
Return ONLY this JSON (no markdown, no explanation):
{{"score": 50, "grade": "C-", "summary": "2-3 sentence executive summary here", "strengths": ["strength 1", "strength 2"], "improvements": ["improvement 1", "improvement 2", "improvement 3"], "quick_wins": ["quick win 1", "quick win 2"], "funnel_gap": "The single biggest gap in their demand generation funnel costing them leads"}}"""
    },
    "thought_leadership": {
        "name": "Thought Leadership",
        "icon": "💡",
        "prompt": """You are an executive positioning and thought leadership consultant. Analyse the website at {url}.
Evaluate: blog/insights content quality and frequency, founder/team personal brand integration, opinion and POV content, industry data or original research, speaking/podcast mentions, newsletter or community signals, and LinkedIn/social integration.
Return ONLY this JSON (no markdown, no explanation):
{{"score": 45, "grade": "D+", "summary": "2-3 sentence executive summary here", "strengths": ["strength 1", "strength 2"], "improvements": ["improvement 1", "improvement 2", "improvement 3"], "quick_wins": ["quick win 1", "quick win 2"], "positioning_opportunity": "The thought leadership angle this brand should own in their category"}}"""
    },
    "growth_strategy": {
        "name": "Growth & Partnerships",
        "icon": "🚀",
        "prompt": """You are a growth strategist and partnerships advisor. Analyse the website at {url}.
Evaluate: partnership and integration signals, referral or affiliate programme, channel strategy diversity, geographic expansion signals, product-led growth mechanics, community-led growth, strategic alliance mentions, and investor/funding narrative if applicable.
Return ONLY this JSON (no markdown, no explanation):
{{"score": 55, "grade": "C", "summary": "2-3 sentence executive summary here", "strengths": ["strength 1", "strength 2"], "improvements": ["improvement 1", "improvement 2", "improvement 3"], "quick_wins": ["quick win 1", "quick win 2"], "growth_lever": "The single highest-leverage growth channel this brand is under-utilising"}}"""
    },
}


def run_agent(agent_key, url):
    agent = AGENTS[agent_key]
    prompt = agent["prompt"].format(url=url)
    try:
        message = client.messages.create(
            model="claude-opus-4-5",
            max_tokens=1024,
            messages=[{"role": "user", "content": prompt}]
        )
        raw = message.content[0].text.strip()
        raw = re.sub(r"```json|```", "", raw).strip()
        data = json.loads(raw)
        data["agent"] = agent["name"]
        data["icon"] = agent["icon"]
        return {"key": agent_key, "data": data, "error": None}
    except Exception as e:
        return {
            "key": agent_key,
            "data": {
                "agent": agent["name"],
                "icon": agent["icon"],
                "score": 0,
                "grade": "N/A",
                "summary": f"Analysis unavailable: {str(e)[:120]}",
                "strengths": [],
                "improvements": [],
                "quick_wins": [],
            },
            "error": str(e),
        }


def score_to_grade(score):
    if score >= 90: return "A"
    if score >= 85: return "A-"
    if score >= 80: return "B+"
    if score >= 75: return "B"
    if score >= 70: return "B-"
    if score >= 65: return "C+"
    if score >= 60: return "C"
    if score >= 55: return "C-"
    if score >= 50: return "D+"
    return "D"


def get_cache(url):
    if url in _cache:
        item = _cache[url]
        if time.time() - item["time"] < CACHE_TTL:
            return item["data"]
    return None


def set_cache(url, data):
    _cache[url] = {"data": data, "time": time.time()}


class handler(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(204)
        self._set_cors()
        self.end_headers()

    def do_POST(self):
        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length)
        try:
            payload = json.loads(body)
        except Exception:
            payload = {}

        url = payload.get("url", "").strip()
        if not url:
            self._respond(400, {"error": "url is required"})
            return

        if not url.startswith(("http://", "https://")):
            url = "https://" + url

        cached = get_cache(url)
        if cached:
            cached["cached"] = True
            self._respond(200, cached)
            return

        start = time.time()
        results = {}
        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
            futures = {executor.submit(run_agent, key, url): key for key in AGENTS}
            for future in concurrent.futures.as_completed(futures):
                res = future.result()
                results[res["key"]] = res["data"]

        scores = [v["score"] for v in results.values() if isinstance(v.get("score"), (int, float)) and v["score"] > 0]
        overall = round(sum(scores) / len(scores)) if scores else 0

        response_data = {
            "url": url,
            "overall_score": overall,
            "overall_grade": score_to_grade(overall),
            "agents": results,
            "agent_count": len(AGENTS),
            "duration_seconds": round(time.time() - start, 1),
            "analysed_at": datetime.now(timezone.utc).isoformat(),
            "cached": False,
            "model": "Claude Opus (claude-opus-4-5)"
        }
        set_cache(url, response_data)
        self._respond(200, response_data)

    def _set_cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _respond(self, status, data):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self._set_cors()
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

    def log_message(self, format, *args):
        pass
