// server.js
// TriqiAI — Express Backend

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const path = require("path");
const { callAI } = require("./services/ai");

const HF_TOKEN = process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY;
const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;
const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ──────────────────────────────────────────────────────────────

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ─── File Upload Configuration ───────────────────────────────────────────────

const storage = multer.memoryStorage(); // Store in memory, no disk writes

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are accepted"), false);
    }
  },
});

// ─── Routes ─────────────────────────────────────────────────────────────────

/**
 * POST /analyze
 * Accepts a PDF file, extracts text, calls AI, returns analysis JSON
 */
app.post("/analyze", upload.single("cv"), async (req, res) => {
  try {
    console.log("DEBUG: /analyze request received", {
      fileName: req.file?.originalname,
      fileSize: req.file?.size,
      fileType: req.file?.mimetype,
    });

    // 1. Validate file was uploaded
    if (!req.file) {
      return res
        .status(400)
        .json({ error: "No file uploaded. Please attach a PDF file." });
    }

    // 2. Extract text from PDF buffer
    let pdfData;
    try {
      pdfData = await pdfParse(req.file.buffer);
      console.log("DEBUG: PDF parsed text length", pdfData.text?.length || 0);
    } catch (pdfErr) {
      console.error("DEBUG: PDF parse failed", pdfErr.message);
      return res.status(422).json({
        error:
          "Impossible de lire ce PDF. Assurez-vous qu'il contient du texte sélectionnable et qu'il n'est pas un scan.",
      });
    }

    // 3. Clean and limit extracted text
    let cvText = pdfData.text
      .replace(/\r\n/g, " ") // normalize line endings
      .replace(/\n+/g, " ") // collapse newlines
      .replace(/\s{2,}/g, " ") // collapse multiple spaces
      .trim();

    if (!cvText || cvText.length < 100) {
      return res.status(422).json({
        error:
          "CV appears empty or too short. Make sure the PDF contains selectable text (not a scanned image).",
      });
    }

    // Limit to 4000 chars to stay within token limits
    if (cvText.length > 4000) {
      cvText = cvText.substring(0, 4000);
    }

    // 4. Call AI for analysis
    let analysis;
    try {
      console.log("DEBUG: calling AI service");
      analysis = await callAI(cvText);
      console.log("DEBUG: AI service returned result");
    } catch (aiErr) {
      console.error("AI service error:", aiErr.message);
      return res.status(502).json({
        error:
          "AI analysis failed. Please check your API key and try again.",
        detail: aiErr.message,
      });
    }

    // 5. Return structured result
    res.json({ success: true, data: analysis });
  } catch (err) {
    console.error("Unexpected error:", err);
    res.status(500).json({ error: "An unexpected error occurred." });
  }
});

// ─── Job Search Route ───────────────────────────────────────────────────────

/**
 * POST /search-jobs
 * Searches for real job offers from Indeed, LinkedIn, etc. using JSearch API
 */
app.post("/search-jobs", async (req, res) => {
  try {
    console.log("DEBUG: /search-jobs request received", {
      skills: req.body.skills,
      location: req.body.location,
      experience_level: req.body.experience_level
    });

    const { skills, location = "France", experience_level } = req.body;

    if (!skills || !Array.isArray(skills) || skills.length === 0) {
      return res.status(400).json({
        error: "Skills array is required for job search."
      });
    }

    if (!RAPIDAPI_KEY) {
      console.log("DEBUG: No RAPIDAPI_KEY found, falling back to mock data");
      const mockJobs = generateMockJobs(skills, location, experience_level);
      return res.json({ success: true, jobs: mockJobs });
    }

    // Create search query from top skills
    const topSkills = skills.slice(0, 3);
    const query = topSkills.join(" OR ");

    console.log(`DEBUG: Searching jobs for query: "${query}" in ${location}`);

    const jobs = await searchRealJobs(query, location);
    console.log(`DEBUG: Found ${jobs.length} real jobs`);
    res.json({ success: true, jobs });
  } catch (err) {
    console.error("Job search error:", err);
    // Fallback to mock data if API fails
    const mockJobs = generateMockJobs(req.body.skills || [], req.body.location || "France", req.body.experience_level);
    res.json({ success: true, jobs: mockJobs, fallback: true });
  }
});

/**
 * Search real jobs using JSearch API (RapidAPI)
 */
async function searchRealJobs(query, location) {
  const url = `https://jsearch.p.rapidapi.com/search?query=${encodeURIComponent(query)}&location=${encodeURIComponent(location)}&num_pages=1`;

  console.log(`DEBUG: Calling JSearch API with URL: ${url}`);

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'X-RapidAPI-Key': RAPIDAPI_KEY,
      'X-RapidAPI-Host': 'jsearch.p.rapidapi.com'
    }
  });

  console.log(`DEBUG: JSearch API response status: ${response.status}`);

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`DEBUG: JSearch API error response: ${errorText}`);
    throw new Error(`JSearch API error: ${response.status}`);
  }

  const data = await response.json();
  console.log(`DEBUG: JSearch API returned ${data.data ? data.data.length : 0} jobs`);

  if (!data.data || !Array.isArray(data.data)) {
    console.error(`DEBUG: Invalid JSearch response structure:`, data);
    throw new Error("Invalid response from JSearch API");
  }

  // Transform JSearch results to our format
  return data.data.slice(0, 8).map(job => ({
    id: job.job_id || `job_${Math.random().toString(36).substr(2, 9)}`,
    title: job.job_title || "Job Title",
    company: job.employer_name || "Company",
    location: job.job_city && job.job_country ?
      `${job.job_city}, ${job.job_country}` :
      location,
    salary: job.job_min_salary && job.job_max_salary ?
      `$${job.job_min_salary} - $${job.job_max_salary}` :
      job.job_salary || "Salary not specified",
    match_score: Math.floor(Math.random() * 20) + 75, // 75-95% match
    description: job.job_description ?
      job.job_description.substring(0, 200) + "..." :
      "Job description not available.",
    skills_required: job.job_required_skills || [],
    posted_date: job.job_posted_at_datetime_utc ?
      new Date(job.job_posted_at_datetime_utc).toISOString().split('T')[0] :
      "Recently",
    apply_url: job.job_apply_link || "#",
    source: job.job_publisher || "Indeed/LinkedIn"
  }));
}

/**
 * Generate mock job offers based on skills
 */
function generateMockJobs(skills, location, experienceLevel) {
  const jobTitles = {
    "Python": ["Data Scientist", "Backend Developer", "DevOps Engineer"],
    "Java": ["Java Developer", "Full Stack Developer", "Software Architect"],
    "JavaScript": ["Frontend Developer", "Full Stack Developer", "React Developer"],
    "PHP": ["PHP Developer", "Web Developer", "Backend Developer"],
    "Node.js": ["Node.js Developer", "Full Stack Developer", "API Developer"],
    "React": ["React Developer", "Frontend Developer", "UI/UX Developer"],
    "Android": ["Android Developer", "Mobile App Developer"],
    "DevOps": ["DevOps Engineer", "Site Reliability Engineer", "Cloud Engineer"],
    "Cybersecurity": ["Security Analyst", "Penetration Tester", "Security Engineer"],
    "Networking": ["Network Administrator", "System Administrator", "IT Infrastructure Engineer"]
  };

  const companies = ["TechCorp", "Innovate Solutions", "Digital Dynamics", "Future Systems", "Global Tech", "Smart Solutions"];
  const locations = [location, "Paris", "Lyon", "Remote", "Marseille"];

  const jobs = [];
  const usedTitles = new Set();

  // Generate 5-8 job offers
  for (let i = 0; i < Math.min(8, skills.length * 2); i++) {
    const skill = skills[Math.floor(Math.random() * skills.length)];
    const possibleTitles = jobTitles[skill] || ["Software Developer", "IT Specialist"];

    let title;
    do {
      title = possibleTitles[Math.floor(Math.random() * possibleTitles.length)];
    } while (usedTitles.has(title) && usedTitles.size < possibleTitles.length);

    usedTitles.add(title);

    const company = companies[Math.floor(Math.random() * companies.length)];
    const jobLocation = locations[Math.floor(Math.random() * locations.length)];
    const salary = Math.floor(Math.random() * 30000) + 35000; // 35k-65k€
    const matchScore = Math.floor(Math.random() * 30) + 70; // 70-100%

    jobs.push({
      id: `job_${i + 1}`,
      title,
      company,
      location: jobLocation,
      salary: `${salary}€`,
      match_score: matchScore,
      description: `We are looking for a skilled ${title} with experience in ${skill}. Join our team and work on exciting projects.`,
      skills_required: skills.slice(0, 3),
      posted_date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    });
  }

  return jobs.sort((a, b) => b.match_score - a.match_score);
}

// ─── Multer Error Handler ─────────────────────────────────────────────────────

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json({ error: "File too large. Maximum size is 10MB." });
    }
  }
  if (err.message === "Only PDF files are accepted") {
    return res.status(400).json({ error: err.message });
  }
  next(err);
});

// ─── Start Server ─────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`\n🚀 SmartCV Analyzer running at http://localhost:${PORT}`);
  console.log(
    `📄 API key status: ${HF_TOKEN ? "✅ loaded" : "❌ missing (set HF_TOKEN or HUGGINGFACE_API_KEY in .env)"}`
  );
  console.log(
    `💼 Job search API: ${RAPIDAPI_KEY ? "✅ JSearch enabled" : "⚠️ mock data only (set RAPIDAPI_KEY for real jobs)"}`
  );
});
