import re
import urllib.parse
from typing import Dict, Any, Optional, List, Tuple
from datetime import datetime
from app.models.source import SourceCategory, CredibilityTier
from app.services.sources_registry import sources_registry

class SourceEvaluationService:
    """
    Evaluates web sources and document citations based on institutional authority,
    domain credibility, scientific peer-review status, recency, and topical relevance.
    Assigns sources to one of 7 standard credibility tiers and calculates composite trust scores.
    """

    # Domain suffix heuristics
    GOV_SUFFIXES = (".gov.in", ".nic.in", ".gov", ".mil", ".gov.uk", ".gov.au")
    ACADEMIC_SUFFIXES = (".ac.in", ".edu", ".edu.in", ".ac.uk")
    INTL_ORG_DOMAINS = {
        "unesco.org", "fao.org", "worldbank.org", "wmo.int", "unwater.org",
        "unep.org", "who.int", "oecd.org", "cgiar.org", "iwmi.org"
    }
    PEER_REVIEWED_DOMAINS = {
        "nature.com", "sciencedirect.com", "springer.com", "agu.org",
        "wiley.com", "tandfonline.com", "pnas.org", "frontiersin.org",
        "mdpi.com", "cell.com", "geoscienceworld.org", "copernicus.org",
        "sciencedirect.com", "ieeexplore.ieee.org"
    }
    REPUTABLE_RESEARCH_DOMAINS = {
        "cseindia.org", "wri.org", "teriin.org", "nihroorkee.gov.in",
        "ceew.in", "cstep.in", "atree.org", "indiawaterportal.org",
        "arghyam.org", "watershed.org"
    }
    REPUTABLE_NEWS_DOMAINS = {
        "downtoearth.org.in", "thehindu.com", "mongabay.com", "indianexpress.com",
        "hindustantimes.com", "timesofindia.indiatimes.com", "theprint.in",
        "scroll.in", "thewire.in", "bbc.com", "reuters.com"
    }

    def extract_domain(self, url: str) -> str:
        if not url:
            return ""
        try:
            parsed = urllib.parse.urlparse(url)
            netloc = parsed.netloc or parsed.path.split('/')[0]
            domain = netloc.split(':')[0].lower()
            if domain.startswith("www."):
                domain = domain[4:]
            return domain
        except Exception:
            return ""

    def classify_source(self, url: str, domain: Optional[str] = None, db=None) -> Tuple[SourceCategory, CredibilityTier, float]:
        """
        Classify source into 7 standard credibility tiers and determine baseline trust score.
        Returns (SourceCategory, CredibilityTier, base_trust_score).
        """
        dom = domain or self.extract_domain(url)
        if not dom:
            return SourceCategory.OTHER_WEB, CredibilityTier.TIER_7_OTHER_WEB, 0.40

        # Check against Master Sources Registry
        registered = sources_registry.find_source_by_domain(dom, db=db)
        if registered:
            cat = SourceCategory(registered.get("category", SourceCategory.OTHER_WEB.value))
            tier = CredibilityTier(registered.get("credibility_tier", CredibilityTier.TIER_1_OFFICIAL_GOVT.value))
            score = float(registered.get("trust_score", 0.90))
            return cat, tier, score

        # Check domain heuristics
        # 1. Indian Government (.gov.in, .nic.in)
        if dom.endswith(".gov.in") or dom.endswith(".nic.in"):
            return SourceCategory.GOVERNMENT_INDIA, CredibilityTier.TIER_1_OFFICIAL_GOVT, 0.97

        # 2. International Government (.gov, etc.)
        if any(dom.endswith(sfx) for sfx in self.GOV_SUFFIXES):
            return SourceCategory.GOVERNMENT_INTERNATIONAL, CredibilityTier.TIER_2_INTL_GOVT_ORG, 0.95

        # 3. International Organizations
        if any(dom == iod or dom.endswith("." + iod) for iod in self.INTL_ORG_DOMAINS):
            return SourceCategory.INTERNATIONAL_ORG, CredibilityTier.TIER_2_INTL_GOVT_ORG, 0.93

        # 4. Peer-Reviewed Research Journals
        if any(dom == prd or dom.endswith("." + prd) for prd in self.PEER_REVIEWED_DOMAINS):
            return SourceCategory.ACADEMIC_RESEARCH, CredibilityTier.TIER_3_PEER_REVIEWED, 0.95

        # 5. Academic Institutions (.ac.in, .edu)
        if any(dom.endswith(sfx) for sfx in self.ACADEMIC_SUFFIXES):
            return SourceCategory.ACADEMIC_RESEARCH, CredibilityTier.TIER_4_ACADEMIC_INSTITUTION, 0.92

        # 6. Reputable Environmental Research Organizations
        if any(dom == rrd or dom.endswith("." + rrd) for rrd in self.REPUTABLE_RESEARCH_DOMAINS):
            return SourceCategory.REPUTABLE_RESEARCH_ORG, CredibilityTier.TIER_5_REPUTABLE_RESEARCH, 0.86

        # 7. Reputable News Sources
        if any(dom == rnd or dom.endswith("." + rnd) for rnd in self.REPUTABLE_NEWS_DOMAINS):
            return SourceCategory.REPUTABLE_NEWS, CredibilityTier.TIER_6_REPUTABLE_NEWS, 0.79

        # 8. General Web Sources
        return SourceCategory.OTHER_WEB, CredibilityTier.TIER_7_OTHER_WEB, 0.45

    def calculate_recency_score(self, date_str: Optional[str]) -> float:
        """
        Calculate recency multiplier (0.50 to 1.0) based on extracted publication date.
        """
        if not date_str:
            return 0.85  # Neutral default for undated authoritative portals

        # Attempt to extract 4-digit year
        year_match = re.search(r'\b(19\d\d|20\d\d)\b', str(date_str))
        if not year_match:
            return 0.85

        year = int(year_match.group(1))
        current_year = 2026

        if year >= current_year - 2:    # 2024-2026
            return 1.00
        elif year >= current_year - 5:  # 2021-2023
            return 0.90
        elif year >= current_year - 10: # 2016-2020
            return 0.75
        else:
            return 0.55

    def calculate_relevance_score(self, query: str, title: str, snippet: str) -> float:
        """
        Calculate keyword relevance between query and source title/snippet.
        """
        if not query:
            return 0.50

        # Tokenize query, discarding common stop words
        stop_words = {"what", "is", "the", "are", "of", "in", "and", "for", "to", "how", "does", "on", "a", "an", "kya", "hai", "me", "mein"}
        q_words = [w.lower() for w in re.findall(r'\w+', query) if len(w) > 2 and w.lower() not in stop_words]
        if not q_words:
            return 0.60

        content = (title + " " + snippet).lower()
        matches = sum(1 for w in q_words if w in content)
        overlap = matches / len(q_words)

        # Scale overlap to range 0.40 - 1.0
        return min(1.0, 0.40 + (overlap * 0.60))

    def evaluate_source(
        self,
        url: str,
        title: str = "",
        snippet: str = "",
        published_date: Optional[str] = None,
        query: str = "",
        db=None
    ) -> Dict[str, Any]:
        """
        Comprehensive evaluation returning category, tier, scores, and reliability badge.
        """
        domain = self.extract_domain(url)
        category, tier, base_trust = self.classify_source(url, domain=domain, db=db)
        recency = self.calculate_recency_score(published_date)
        relevance = self.calculate_relevance_score(query, title, snippet)

        # Weighted composite score
        # 50% institutional authority, 30% topical relevance, 20% temporal recency
        composite = (base_trust * 0.50) + (relevance * 0.30) + (recency * 0.20)
        composite = round(min(1.0, max(0.1, composite)), 3)

        # High, Medium, Low reliability label
        if tier.value in (1, 2, 3):
            reliability_badge = "High Authority (Verified)"
            is_reliable = True
        elif tier.value in (4, 5):
            reliability_badge = "Academic / Research (Verified)"
            is_reliable = True
        elif tier.value == 6:
            reliability_badge = "News / Media Reference"
            is_reliable = True
        else:
            reliability_badge = "General Web Reference"
            is_reliable = composite >= 0.50

        return {
            "domain": domain,
            "category": category.value,
            "category_label": category.value.replace("_", " ").title(),
            "credibility_tier": tier.value,
            "tier_name": tier.name,
            "base_trust_score": base_trust,
            "recency_score": recency,
            "relevance_score": relevance,
            "composite_score": composite,
            "reliability_badge": reliability_badge,
            "is_reliable": is_reliable,
            "can_override_official": tier.value == 1,
        }

source_evaluator = SourceEvaluationService()
