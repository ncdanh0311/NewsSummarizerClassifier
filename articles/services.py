import json
import os
import re
from collections import Counter
from html.parser import HTMLParser
from urllib.parse import urlparse

import requests


CATEGORIES = [
    "Technology",
    "Business",
    "Sports",
    "Politics",
    "Health",
    "Entertainment",
    "Science",
    "World",
    "Education",
]

SENTIMENTS = ["Positive", "Neutral", "Negative"]

NEWS_ANALYSIS_PROMPT = """You are an AI news analysis assistant.

Analyze the following news article and return the result in JSON format.

Tasks:
1. Generate a concise summary (3-5 sentences).
2. Detect the news category.
3. Analyze the sentiment (Positive, Neutral, or Negative).
4. Extract 5 important keywords.
5. Generate a short headline for the article.

The category must be one of:
Technology, Business, Sports, Politics, Health, Entertainment, Science, World, Education.

Article:
\"\"\"
{article_text}
\"\"\"

Return format:
{{
  "headline": "",
  "summary": "",
  "category": "",
  "sentiment": "",
  "keywords": []
}}"""

STOP_WORDS = {
    "a",
    "about",
    "after",
    "all",
    "also",
    "an",
    "and",
    "are",
    "as",
    "at",
    "be",
    "because",
    "been",
    "but",
    "by",
    "can",
    "could",
    "for",
    "from",
    "has",
    "have",
    "he",
    "her",
    "his",
    "in",
    "into",
    "is",
    "it",
    "its",
    "more",
    "new",
    "not",
    "of",
    "on",
    "or",
    "said",
    "say",
    "says",
    "she",
    "that",
    "the",
    "their",
    "they",
    "this",
    "to",
    "was",
    "were",
    "which",
    "who",
    "will",
    "with",
    "you",
}

CATEGORY_TERMS = {
    "Technology": {"ai", "app", "chip", "cyber", "data", "digital", "internet", "robot", "software", "tech"},
    "Business": {"bank", "company", "economy", "finance", "market", "merger", "price", "profit", "sales", "stock"},
    "Sports": {"coach", "cup", "game", "goal", "league", "match", "player", "season", "team", "tournament"},
    "Politics": {"bill", "campaign", "congress", "election", "government", "minister", "policy", "president", "senate", "vote"},
    "Health": {"care", "clinic", "disease", "doctor", "drug", "health", "hospital", "medical", "patient", "vaccine"},
    "Entertainment": {"actor", "album", "celebrity", "film", "movie", "music", "show", "singer", "streaming", "tv"},
    "Science": {"climate", "discovery", "energy", "experiment", "nasa", "planet", "research", "scientist", "space", "study"},
    "World": {"border", "country", "global", "international", "leader", "military", "nation", "refugee", "war", "world"},
    "Education": {"campus", "college", "education", "learning", "school", "student", "teacher", "university", "class", "degree"},
}

POSITIVE_TERMS = {
    "advance",
    "benefit",
    "boost",
    "gain",
    "growth",
    "improve",
    "positive",
    "profit",
    "record",
    "recover",
    "success",
    "win",
}

NEGATIVE_TERMS = {
    "attack",
    "crisis",
    "decline",
    "delay",
    "fall",
    "loss",
    "negative",
    "risk",
    "slump",
    "threat",
    "war",
    "warn",
}


class ArticleHtmlParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.capture_title = False
        self.skip = False
        self.title = ""
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag == "title":
            self.capture_title = True
        if tag in {"script", "style", "nav", "footer", "header", "aside"}:
            self.skip = True

    def handle_endtag(self, tag):
        if tag == "title":
            self.capture_title = False
        if tag in {"script", "style", "nav", "footer", "header", "aside"}:
            self.skip = False

    def handle_data(self, data):
        text = data.strip()
        if not text:
            return
        if self.capture_title:
            self.title += f" {text}"
        elif not self.skip and len(text.split()) > 4:
            self.parts.append(text)


def clean_article_text(text):
    text = re.sub(r"\s+", " ", text or "").strip()
    return text


def extract_article_from_url(url):
    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"}:
        raise ValueError("Only HTTP and HTTPS article URLs are supported.")

    response = requests.get(
        url,
        timeout=12,
        headers={"User-Agent": "AI-News-Summarizer/1.0"},
    )
    response.raise_for_status()

    parser = ArticleHtmlParser()
    parser.feed(response.text)
    title = clean_article_text(parser.title)
    body = clean_article_text(" ".join(parser.parts))

    if len(body) < 120:
        raise ValueError("Could not extract enough readable article text from the URL.")

    return {"title": title, "text": body}


def analyze_article(article_text):
    text = clean_article_text(article_text)
    gemini_key = os.environ.get("GEMINI_API_KEY")
    if gemini_key:
        try:
            return _analyze_with_gemini(text, gemini_key)
        except Exception:
            pass
    return _analyze_with_local_rules(text)


def _analyze_with_gemini(article_text, api_key):
    import google.generativeai as genai

    genai.configure(api_key=api_key)
    model_name = os.environ.get("GEMINI_MODEL", "gemini-1.5-flash")
    model = genai.GenerativeModel(model_name)
    response = model.generate_content(
        NEWS_ANALYSIS_PROMPT.format(article_text=article_text[:20000]),
        generation_config={"response_mime_type": "application/json"},
    )
    data = json.loads(response.text)
    return _normalize_ai_result(data, article_text)


def _analyze_with_local_rules(article_text):
    sentences = _split_sentences(article_text)
    summary = " ".join(sentences[:4]) if sentences else article_text[:600]
    category = _classify_category(article_text)
    sentiment = _classify_sentiment(article_text)
    keywords = _extract_keywords(article_text)
    headline = _make_headline(sentences, keywords)

    return _normalize_ai_result(
        {
            "headline": headline,
            "summary": summary,
            "category": category,
            "sentiment": sentiment,
            "keywords": keywords,
        },
        article_text,
    )


def _normalize_ai_result(data, article_text):
    keywords = data.get("keywords") or _extract_keywords(article_text)
    if isinstance(keywords, str):
        keywords = [item.strip() for item in keywords.split(",")]

    category = data.get("category") if data.get("category") in CATEGORIES else _classify_category(article_text)
    sentiment = data.get("sentiment") if data.get("sentiment") in SENTIMENTS else _classify_sentiment(article_text)
    summary = clean_article_text(data.get("summary") or " ".join(_split_sentences(article_text)[:4]))
    headline = clean_article_text(data.get("headline") or data.get("title") or _make_headline(_split_sentences(article_text), keywords))

    return {
        "headline": headline[:180],
        "summary": summary,
        "category": category,
        "sentiment": sentiment,
        "keywords": [clean_article_text(keyword).title() for keyword in keywords if clean_article_text(keyword)][:5],
    }


def _split_sentences(text):
    return [sentence.strip() for sentence in re.split(r"(?<=[.!?])\s+", text) if len(sentence.strip()) > 20]


def _tokenize(text):
    return re.findall(r"[A-Za-z][A-Za-z-]{2,}", text.lower())


def _extract_keywords(text):
    words = [word for word in _tokenize(text) if word not in STOP_WORDS]
    counts = Counter(words)
    return [word for word, _count in counts.most_common(5)]


def _classify_category(text):
    words = set(_tokenize(text))
    scores = {
        category: len(words.intersection(terms))
        for category, terms in CATEGORY_TERMS.items()
    }
    category, score = max(scores.items(), key=lambda item: item[1])
    return category if score else "World"


def _classify_sentiment(text):
    words = set(_tokenize(text))
    positive = len(words.intersection(POSITIVE_TERMS))
    negative = len(words.intersection(NEGATIVE_TERMS))
    if positive > negative:
        return "Positive"
    if negative > positive:
        return "Negative"
    return "Neutral"


def _make_headline(sentences, keywords):
    if sentences:
        first = sentences[0].strip()
        if len(first) <= 110:
            return first
        return first[:107].rsplit(" ", 1)[0] + "..."
    return " ".join(keywords[:5]).title() or "News Analysis"
