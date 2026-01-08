
import { GoogleGenAI } from "@google/genai";
import { SearchCriteria, JobListing } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const fetchLiveJobs = async (criteria: SearchCriteria): Promise<JobListing[]> => {
  try {
    const prompt = `ACT AS AN EXPERT HIGH-VOLUME REAL-TIME JOB SCRAPER BOT.
    
    TASK: Search the entire web and retrieve the MAXIMUM POSSIBLE number of UNIQUE, LIVE job listings for: "${criteria.role}" in "${criteria.location}". 

    CRITICAL REQUIREMENT (STRICT 24H RULE): 
    - ONLY include jobs posted within the LAST 24 HOURS. 
    - If a job was posted 25+ hours ago, it MUST be excluded.
    - Check timestamps like "1 hour ago", "8 hours ago", "23 hours ago". If it says "1 day ago" or older, DISCARD IT.

    MAXIMIZE VOLUME:
    - Aim for 100+ UNIQUE results. 
    - Deep scan across: LinkedIn India, Naukri.com, Indeed India, Glassdoor, and SPECIFIC career portals of major companies (Capgemini, Cognizant, Wipro, OpenText, TCS, Accenture, Infosys, etc.).
    - For front-end roles in India, specifically target Bangalore, Hyderabad, Pune, and Remote.

    STRICT DIRECT-LINK PROTOCOL (NO 404s):
    1. DEEP LINKS ONLY: Every URL must lead DIRECTLY to the specific job role page so the user can log in and apply immediately.
    2. FORBIDDEN: NEVER provide URLs to search results pages, aggregators, or expired listings (URLs containing "/search", "results?", "q=", or "query=").
    
    SEARCH CONTEXT:
    - Role: ${criteria.role}
    - Skills: ${criteria.skills}
    - Experience Level: ${criteria.experienceLevel}
    - Location: ${criteria.location}

    OUTPUT REQUIREMENT:
    - Return a valid JSON array of objects.
    - Be exhaustive. Do not stop early. Provide as many fresh 24h results as possible.

    JSON Format per object:
    {
      "title": "Exact Job Title",
      "company": "Company Name",
      "location": "City, State, India",
      "url": "DIRECT_APPLY_PORTAL_LINK",
      "source": "Platform Name (e.g., LinkedIn, Naukri, Capgemini Careers)",
      "postedHoursAgo": integer (0 to 24),
      "descriptionSnippet": "Quick summary of core requirements",
      "skills": ["Skill1", "Skill2"],
      "relevanceScore": 0-100
    }`;

    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview", 
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
      },
    });

    const text = response.text;
    if (!text) return [];

    try {
      const parsed = JSON.parse(text);
      const jobsArray = Array.isArray(parsed) ? parsed : (parsed.jobs || []);
      
      return jobsArray
        .filter((job: any) => {
          if (!job.url || typeof job.url !== 'string') return false;
          
          // STRICT 24-HOUR FILTER (Client-side safety)
          // If the model somehow returns something older, we kill it here.
          const isFresh = job.postedHoursAgo !== undefined && job.postedHoursAgo <= 24;
          if (!isFresh) return false;

          const url = job.url.toLowerCase();

          // Strict validation to prevent 404 aggregator links
          const isSearchLink = 
            url.includes('/search') || 
            url.includes('search?') || 
            url.includes('results?') || 
            url.includes('q=') ||
            url.includes('/jobs-for') ||
            url.includes('query=') ||
            url.includes('keyword=') ||
            (url.includes('foundit.in') && !url.includes('/job/'));

          // Ensure link looks like a job view or career portal deep link
          const isStablePattern = 
            url.includes('/view/') || 
            url.includes('/job-listings') || 
            url.includes('viewjob?jk=') || 
            url.includes('/job/') || 
            url.includes('/jobs/') ||
            url.includes('/careers/') ||
            url.includes('.lever.co/') || 
            url.includes('.greenhouse.io/') ||
            url.includes('workday.com/') ||
            url.includes('myworkdayjobs.com/') ||
            url.includes('smartrecruiters.com/') ||
            url.includes('taleo.net/') ||
            url.includes('icims.com/');

          return !isSearchLink && isStablePattern;
        })
        .map((job: any, index: number) => ({
          ...job,
          id: `job-${Date.now()}-${index}`,
          postedHoursAgo: job.postedHoursAgo ?? 0,
          relevanceScore: job.relevanceScore || 95,
          source: job.source || 'Direct Source',
          skills: Array.isArray(job.skills) ? job.skills : [],
        }));
    } catch (e) {
      console.error("JSON Parsing Error:", e);
      return [];
    }
  } catch (error) {
    console.error("Scraper Engine Failure:", error);
    throw error;
  }
};

export const generateOutreach = async (job: JobListing): Promise<string> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Write a short 2-sentence highly professional application pitch for ${job.title} at ${job.company}. Mention ${job.skills.slice(0, 2).join(' & ')}.`,
  });
  return response.text || "";
};
