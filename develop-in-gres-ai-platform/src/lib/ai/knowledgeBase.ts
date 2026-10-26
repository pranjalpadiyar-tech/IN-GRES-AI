// Curated groundwater knowledge base used to ground the RAG fallback composer
// and to seed demonstration documents. Figures are illustrative summaries
// derived from publicly known CGWB/INGRES reporting themes and are explicitly
// labelled as a demonstration knowledge base — they are NOT a live feed from
// the Central Ground Water Board and must not be presented as real-time data.

export type KnowledgeEntry = {
  id: string;
  title: string;
  sourceOrg: string;
  url?: string;
  tags: string[];
  content: string;
};

export const KNOWLEDGE_BASE: KnowledgeEntry[] = [
  {
    id: "kb-overview",
    title: "India Groundwater Resource Assessment — Overview (Demonstration Summary)",
    sourceOrg: "Central Ground Water Board (CGWB), India — INGRES initiative",
    url: "https://ingres.iith.ac.in/",
    tags: ["overview", "india", "ingres", "assessment"],
    content:
      "India periodically assesses groundwater resources at the block/mandal/taluk level through the India Ground Water Resource Estimation System (INGRES), a joint CGWB and State Ground Water Departments initiative. Assessment units are categorised as Safe, Semi-Critical, Critical, or Over-Exploited based on the ratio of annual groundwater extraction to annually extractable recharge (the stage of groundwater extraction). Nationally, a meaningful share of assessed units fall in the Over-Exploited or Critical categories, concentrated in parts of Punjab, Haryana, Rajasthan, and southern peninsular India, while eastern and north-eastern states generally show comparatively safer stages of extraction.",
  },
  {
    id: "kb-mp",
    title: "Groundwater Situation in Madhya Pradesh (Demonstration Summary)",
    sourceOrg: "Central Ground Water Board — Bhopal Regional Office",
    tags: ["madhya pradesh", "state", "trend"],
    content:
      "Madhya Pradesh's groundwater regime is dominated by basaltic (Deccan Trap) and alluvial aquifers. Central India's hard-rock terrain typically yields moderate well productivity with strong seasonal recharge during the south-west monsoon (June-September). Several districts in the Malwa plateau (e.g., Indore, Ujjain, Dewas) have historically shown declining pre-monsoon water levels due to high irrigation-driven extraction for soybean and wheat cultivation, while districts along the Narmada belt generally show comparatively stable levels due to perennial river recharge.",
  },
  {
    id: "kb-trends",
    title: "National Groundwater Level Trends (Demonstration Summary)",
    sourceOrg: "CGWB National Compilation",
    tags: ["trend", "india", "seasonal", "monsoon"],
    content:
      "Groundwater levels in India typically follow a seasonal cycle: pre-monsoon levels (April-May) are usually the lowest point of the year due to peak extraction and minimal recharge, while post-monsoon levels (November) usually show recovery from monsoon infiltration. Long-term decadal comparisons conducted by CGWB show a mixed national picture — notable long-term decline in intensively irrigated north-western states, and comparative stability or improvement in several eastern and north-eastern states, partly due to rainfall variability and partly due to groundwater management interventions such as Atal Bhujal Yojana.",
  },
  {
    id: "kb-recharge",
    title: "Groundwater Recharge — Simple Explanation / भूजल पुनर्भरण सरल व्याख्या",
    sourceOrg: "IN-GRES AI Educational Summary",
    tags: ["recharge", "hindi", "education"],
    content:
      "Groundwater recharge is the natural process by which water from rainfall, rivers, lakes, and irrigation return-flow percolates through soil and rock layers to replenish the water stored underground in aquifers. भूजल पुनर्भरण वह प्राकृतिक प्रक्रिया है जिसमें वर्षा, नदियों, झीलों और सिंचाई के बचे हुए पानी का कुछ हिस्सा मिट्टी और चट्टानों की परतों से रिसकर भूमिगत जलभृतों (aquifers) में जमा हो जाता है। Artificial recharge structures such as check dams, percolation tanks, and recharge wells are promoted under schemes like Atal Bhujal Yojana to accelerate this process in water-stressed blocks.",
  },
  {
    id: "kb-categories",
    title: "Categorisation of Groundwater Assessment Units",
    sourceOrg: "CGWB Groundwater Resource Estimation Methodology",
    tags: ["methodology", "categories", "stage of extraction"],
    content:
      "Assessment units are classified using the Stage of Groundwater Extraction (SoE): Safe (SoE up to 70%), Semi-Critical (SoE 70-90%), Critical (SoE 90-100%), and Over-Exploited (SoE above 100%, meaning extraction exceeds annual extractable recharge). These categories guide regulatory decisions such as restrictions on new bore-well permits in Over-Exploited and Critical units under respective State Ground Water Authority regulations.",
  },
  {
    id: "kb-district",
    title: "Using District-wise Groundwater Data in IN-GRES AI",
    sourceOrg: "IN-GRES AI Product Documentation",
    tags: ["district", "data", "howto"],
    content:
      "IN-GRES AI's demonstration dataset includes a sample of monitoring stations distributed across Indian states and districts, each with simulated-but-plausible historical water-level observations for charting seasonal and multi-year trends. Users can filter the Groundwater Analytics and India Map pages by state and district to inspect station-level time series. This demonstration dataset is intended to showcase product capability; production deployments should connect this platform to the live CGWB/INGRES or State Ground Water Department data feeds via the configurable dataset import pipeline in the Admin panel.",
  },
];

export function searchKnowledgeBase(query: string, limit = 3): KnowledgeEntry[] {
  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9\u0900-\u097F]+/)
    .filter((t) => t.length > 2);

  const scored = KNOWLEDGE_BASE.map((entry) => {
    const haystack = `${entry.title} ${entry.content} ${entry.tags.join(" ")}`.toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (haystack.includes(term)) score += 1;
    }
    return { entry, score };
  });

  const matched = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  if (matched.length === 0) {
    return KNOWLEDGE_BASE.slice(0, 1);
  }
  return matched.slice(0, limit).map((m) => m.entry);
}
