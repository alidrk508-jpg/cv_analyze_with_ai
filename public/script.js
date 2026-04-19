/**
 * SmartCV Analyzer — Frontend Logic
 * Handles: file upload, drag & drop, API calls, UI rendering
 */

// ─── DOM References ─────────────────────────────────────────────────────────

const dropZone       = document.getElementById('dropZone');
const fileInput      = document.getElementById('fileInput');
const fileSelected   = document.getElementById('fileSelected');
const fileName       = document.getElementById('fileName');
const fileRemove     = document.getElementById('fileRemove');
const analyzeBtn     = document.getElementById('analyzeBtn');
const loadingOverlay = document.getElementById('loadingOverlay');
const errorBanner    = document.getElementById('errorBanner');
const errorText      = document.getElementById('errorText');
const errorClose     = document.getElementById('errorClose');
const resultsSection = document.getElementById('resultsSection');
const resetBtn       = document.getElementById('resetBtn');

// Loading step indicators
const step1 = document.getElementById('step1');
const step2 = document.getElementById('step2');
const step3 = document.getElementById('step3');

// Result elements
const scoreNumber    = document.getElementById('scoreNumber');
const scoreBadge     = document.getElementById('scoreBadge');
const scoreBarFill   = document.getElementById('scoreBarFill');
const scoreMessage   = document.getElementById('scoreMessage');
const experienceBadge = document.getElementById('experienceBadge');
const topStrength    = document.getElementById('topStrength');

// ─── State ──────────────────────────────────────────────────────────────────

let selectedFile = null;
let loadingStepTimer = null;
let data = null; // Global variable to store analysis results

// ─── File Selection ──────────────────────────────────────────────────────────

/**
 * Called whenever a file is chosen (via input or drop)
 */
function handleFileSelect(file) {
  if (!file) return;

  // Validate PDF
  if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) {
    showError('Please upload a PDF file only.');
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    showError('File too large. Maximum size is 10MB.');
    return;
  }

  selectedFile = file;
  fileName.textContent = file.name;
  fileSelected.hidden = false;
  dropZone.classList.add('has-file');
  analyzeBtn.disabled = false;
  hideError();
}

// Click on drop zone → trigger file input
dropZone.addEventListener('click', (e) => {
  // Don't trigger if clicking remove button
  if (e.target === fileRemove || fileRemove.contains(e.target)) return;
  fileInput.click();
});

// Keyboard accessibility
dropZone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fileInput.click();
  }
});

// File input change
fileInput.addEventListener('change', () => {
  if (fileInput.files[0]) handleFileSelect(fileInput.files[0]);
});

// Remove file
fileRemove.addEventListener('click', (e) => {
  e.stopPropagation();
  resetFileState();
});

function resetFileState() {
  selectedFile = null;
  fileInput.value = '';
  fileSelected.hidden = true;
  dropZone.classList.remove('has-file');
  analyzeBtn.disabled = true;
}

// ─── Drag & Drop ─────────────────────────────────────────────────────────────

dropZone.addEventListener('dragenter', (e) => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});
dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});
dropZone.addEventListener('dragleave', (e) => {
  if (!dropZone.contains(e.relatedTarget)) {
    dropZone.classList.remove('drag-over');
  }
});
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  handleFileSelect(file);
});

// ─── Analyze Button ───────────────────────────────────────────────────────────

analyzeBtn.addEventListener('click', async () => {
  if (!selectedFile) return;
  await analyzeCV();
});

// ─── Main Analysis Flow ───────────────────────────────────────────────────────

async function analyzeCV() {
  hideError();
  showLoading(true);
  animateLoadingSteps();

  const formData = new FormData();
  formData.append('cv', selectedFile);

  try {
    const response = await fetch('/analyze', {
      method: 'POST',
      body: formData,
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || 'Analysis failed. Please try again.');
    }

    renderDashboard(result.data);
  } catch (err) {
    showError(err.message || 'Something went wrong. Please try again.');
  } finally {
    showLoading(false);
  }
}

// ─── Loading UI ───────────────────────────────────────────────────────────────

function showLoading(show) {
  loadingOverlay.hidden = !show;
  if (show) {
    // Reset steps
    step1.className = 'step active';
    step2.className = 'step';
    step3.className = 'step';
  } else {
    clearTimeout(loadingStepTimer);
  }
}

function animateLoadingSteps() {
  // Step 2 activates after 1.5s
  loadingStepTimer = setTimeout(() => {
    step1.className = 'step done';
    step2.className = 'step active';

    // Step 3 activates after 3.5s
    loadingStepTimer = setTimeout(() => {
      step2.className = 'step done';
      step3.className = 'step active';
    }, 2000);
  }, 1500);
}

// ─── Error Handling ───────────────────────────────────────────────────────────

function showError(msg) {
  errorText.textContent = msg;
  errorBanner.hidden = false;
  errorBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
function hideError() {
  errorBanner.hidden = true;
}
errorClose.addEventListener('click', hideError);

// ─── Dashboard Rendering ──────────────────────────────────────────────────────

/**
 * Main render function — populates the entire results dashboard
 * @param {Object} data - Analysis data from the AI
 */
function renderDashboard(analysisData) {
  console.log("DEBUG: renderDashboard called with data:", analysisData);
  data = analysisData; // Store globally for job search
  // Score card
  renderScore(analysisData.score, analysisData.score_label, analysisData.score_message);

  // Experience level badge
  if (analysisData.experience_level) {
    experienceBadge.textContent = analysisData.experience_level;
  }

  // Top strength highlight
  if (analysisData.top_strength) {
    topStrength.textContent = analysisData.top_strength;
  }

  // Skills
  renderTags('skillsTags', analysisData.skills || []);
  renderTags('softSkillsTags', analysisData.soft_skills || []);

  // Lists
  renderList('strengthsList', analysisData.strengths || []);
  renderList('weaknessesList', analysisData.weaknesses || []);
  renderList('missingList', analysisData.missing_sections || []);

  // Recommendations (special card layout)
  renderRecommendations(analysisData.recommendations || []);

  // Job suggestions
  renderTags('jobsTags', analysisData.job_suggestions || []);

  // Show the dashboard
  document.getElementById('uploadSection').hidden = true;
  resultsSection.hidden = false;
  resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

  // Show job search section after a brief delay
  setTimeout(() => {
    showJobSearchSection();
  }, 1000);
}

/**
 * Renders the score card with animated number and progress bar
 */
function renderScore(score, label, message) {
  const clampedScore = Math.min(100, Math.max(0, score));

  // Determine color based on score
  let barColor, badgeBg;
  if (clampedScore >= 76) {
    barColor = 'linear-gradient(90deg, #A5F3FC, #67E8F9)';
    badgeBg  = 'rgba(167, 243, 208, 0.25)';
    scoreBadge.style.borderColor = '#A7F3D0';
  } else if (clampedScore >= 50) {
    barColor = 'linear-gradient(90deg, #FDE68A, #FCD34D)';
    badgeBg  = 'rgba(253, 230, 138, 0.25)';
    scoreBadge.style.borderColor = '#FDE68A';
  } else {
    barColor = 'linear-gradient(90deg, #FCA5A5, #F87171)';
    badgeBg  = 'rgba(252, 165, 165, 0.25)';
    scoreBadge.style.borderColor = '#FCA5A5';
  }

  scoreBarFill.style.background = barColor;
  scoreBadge.style.background = badgeBg;
  scoreBadge.textContent = label || 'Good';
  scoreMessage.textContent = message || '';

  // Animate the score number counting up
  animateCounter(scoreNumber, 0, clampedScore, 1200);

  // Animate bar after brief delay
  requestAnimationFrame(() => {
    setTimeout(() => {
      scoreBarFill.style.width = `${clampedScore}%`;
    }, 100);
  });
}

/**
 * Animates a number counting up
 */
function animateCounter(el, from, to, duration) {
  const start = performance.now();
  const update = (now) => {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    // Ease out cubic
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(from + (to - from) * eased);
    if (progress < 1) requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

/**
 * Renders pill tags into a container
 * @param {string} containerId - The container element ID
 * @param {string[]} items - Array of tag text strings
 */
function renderTags(containerId, items) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  if (!items.length) {
    container.innerHTML = '<span style="color:var(--muted);font-size:0.85rem;">None identified</span>';
    return;
  }

  items.forEach((item) => {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = item;
    container.appendChild(tag);
  });
}

/**
 * Renders a bullet list into an <ul> element
 * @param {string} listId - The <ul> element ID
 * @param {string[]} items - Array of list item strings
 */
function renderList(listId, items) {
  const list = document.getElementById(listId);
  list.innerHTML = '';

  if (!items.length) {
    list.innerHTML = '<li style="color:var(--muted);font-size:0.85rem;">None identified</li>';
    return;
  }

  items.forEach((item) => {
    const li = document.createElement('li');
    li.textContent = item;
    list.appendChild(li);
  });
}

/**
 * Renders recommendations as numbered mini-cards
 */
function renderRecommendations(items) {
  const container = document.getElementById('recsList');
  container.innerHTML = '';

  if (!items.length) {
    container.innerHTML = '<p style="color:var(--muted);font-size:0.85rem;">No recommendations generated.</p>';
    return;
  }

  items.forEach((item, i) => {
    const card = document.createElement('div');
    card.className = 'rec-item';

    const num = document.createElement('span');
    num.className = 'rec-num';
    num.textContent = i + 1;

    const text = document.createElement('span');
    text.textContent = item;

    card.appendChild(num);
    card.appendChild(text);
    container.appendChild(card);
  });
}

// ─── Job Search Elements ──────────────────────────────────────────

const jobSearchSection = document.getElementById('jobSearchSection');
const searchJobsBtn    = document.getElementById('searchJobsBtn');
const jobLocation      = document.getElementById('jobLocation');
const jobResults       = document.getElementById('jobResults');
const jobList          = document.getElementById('jobList');
const jobLoading       = document.getElementById('jobLoading');

// ─── Job Search Flow ───────────────────────────────────────────────

searchJobsBtn.addEventListener('click', async () => {
  console.log("DEBUG: Search Jobs button clicked");
  console.log("DEBUG: Current data object:", data);
  const skills = data.skills || [];
  const location = jobLocation.value.trim() || 'France';
  const experienceLevel = data.experience_level || 'Mid-Level';

  console.log("DEBUG: Extracted values - skills:", skills, "location:", location, "experienceLevel:", experienceLevel);

  if (!skills || skills.length === 0) {
    console.warn("DEBUG: No skills found in CV analysis data");
    showError("No skills detected in your CV. Please analyze your CV first.");
    return;
  }

  await searchJobs(skills, location, experienceLevel);
});

// ─── Job Search Function ────────────────────────────────────────────

async function searchJobs(skills, location, experienceLevel) {
  console.log("DEBUG: Frontend - Starting job search", { skills, location, experienceLevel });
  hideError();
  showJobLoading(true);

  try {
    console.log("DEBUG: Frontend - Making API call to /search-jobs");
    const response = await fetch('/search-jobs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        skills,
        location,
        experience_level: experienceLevel,
      }),
    });

    console.log("DEBUG: Frontend - API response status:", response.status);

    const result = await response.json();
    console.log("DEBUG: Frontend - API response data:", result);

    if (!response.ok || !result.success) {
      throw new Error(result.error || 'Job search failed.');
    }

    renderJobResults(result.jobs);
  } catch (err) {
    console.error("DEBUG: Frontend - Job search error:", err);
    showError(err.message || 'Job search failed. Please try again.');
  } finally {
    showJobLoading(false);
  }
}

// ─── Job UI Functions ───────────────────────────────────────────────

function showJobLoading(show) {
  jobLoading.hidden = !show;
  if (show) {
    jobResults.hidden = true;
  }
}

function renderJobResults(jobs) {
  console.log("DEBUG: renderJobResults called with", jobs ? jobs.length : 0, "jobs");
  console.log("DEBUG: Jobs data:", jobs);

  jobList.innerHTML = '';

  if (!jobs || jobs.length === 0) {
    console.log("DEBUG: No jobs to display");
    jobList.innerHTML = '<p style="color:var(--muted);text-align:center;padding:32px;">No job offers found. Try adjusting your location or skills.</p>';
    jobResults.hidden = false;
    return;
  }

  jobs.forEach(job => {
    const jobItem = document.createElement('div');
    jobItem.className = 'job-item';

    const applyButton = job.apply_url && job.apply_url !== "#" ?
      `<a href="${job.apply_url}" target="_blank" class="apply-btn">Apply Now →</a>` :
      '';

    const sourceBadge = job.source ?
      `<span class="job-source">via ${job.source}</span>` :
      '';

    jobItem.innerHTML = `
      <div class="job-item-header">
        <div>
          <h3 class="job-title">${job.title}</h3>
          <p class="job-company">${job.company} ${sourceBadge}</p>
        </div>
        <div class="job-header-right">
          <span class="job-match-score">🎯 ${job.match_score}% match</span>
          ${applyButton}
        </div>
      </div>

      <div class="job-meta">
        <span>📍 ${job.location}</span>
        <span>💰 ${job.salary}</span>
        <span>📅 ${job.posted_date}</span>
      </div>

      <p class="job-description">${job.description}</p>

      <div class="job-skills">
        ${job.skills_required.slice(0, 5).map(skill =>
          `<span class="job-skill-tag">${skill}</span>`
        ).join('')}
      </div>
    `;

    jobList.appendChild(jobItem);
  });

  jobResults.hidden = false;
  console.log("DEBUG: Job results section should now be visible");
}

// ─── Show Job Search Section ────────────────────────────────────────

function showJobSearchSection() {
  console.log("DEBUG: Showing job search section");
  jobSearchSection.hidden = false;
  jobSearchSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  console.log("DEBUG: Job search section should now be visible");
}

// ─── Reset Button ─────────────────────────────────────────────────────────────

resetBtn.addEventListener('click', () => {
  resultsSection.hidden = true;
  jobSearchSection.hidden = true;
  document.getElementById('uploadSection').hidden = false;
  resetFileState();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ─── Initial UI State ─────────────────────────────────────────────────────────

window.addEventListener('DOMContentLoaded', () => {
  loadingOverlay.hidden = true;
  errorBanner.hidden = true;
  resultsSection.hidden = true;
  jobSearchSection.hidden = true;
  analyzeBtn.disabled = true;
});
