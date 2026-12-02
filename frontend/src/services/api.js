import axios from 'axios';
import toast from 'react-hot-toast';

const HOSTED_API_BASE_URL = process.env.REACT_APP_API_URL || 'https://charters-business-admin.onrender.com/api';
const LOCAL_API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

/**
 * The URL of the main Charter Business application where SSO redirects lead.
 */
export const MAIN_APP_URL = (typeof window !== 'undefined' && 
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
    ? 'http://localhost:3000'
    : (process.env.REACT_APP_MAIN_APP_URL || 'https://charters-business.vercel.app');

const resolveApiBaseUrl = () => {
  if (typeof window !== 'undefined') {
    const hostname = String(window.location?.hostname || '').toLowerCase();
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return LOCAL_API_BASE_URL;
    }
  }

  return HOSTED_API_BASE_URL.replace(/\/$/, '');
};

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 30000
});

const readSessionToken = () => {
  if (typeof window === 'undefined') {
    return '';
  }

  try {
    return String(sessionStorage.getItem('token') || '').trim();
  } catch {
    return '';
  }
};

export const setApiAuthToken = (token) => {
  const normalized = String(token || '').trim();

  if (!normalized) {
    delete api.defaults.headers.common.Authorization;
    return;
  }

  api.defaults.headers.common.Authorization = `Bearer ${normalized}`;
};

export const clearApiAuthToken = () => {
  delete api.defaults.headers.common.Authorization;
};

const bootToken = readSessionToken();
if (bootToken) {
  setApiAuthToken(bootToken);
}

// Request interceptor - attach token
api.interceptors.request.use(
  (config) => {
    const existingAuthHeader = config.headers?.Authorization || config.headers?.authorization;
    if (existingAuthHeader) {
      return config;
    }

    const token = readSessionToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle global errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || 'Something went wrong';
    const requestUrl = error.config?.url || '';
    const skipAuthRedirect = Boolean(error.config?.skipAuthRedirect);

    const isAuthRequest = ['/auth/login', '/auth/register', '/admin/auth/login', '/auth/exchange-code'].some((path) => requestUrl.includes(path));

    if (error.response?.status === 401 && !isAuthRequest && !skipAuthRedirect) {
      sessionStorage.removeItem('token');
      clearApiAuthToken();
      window.location.href = '/login';
      return Promise.reject(error);
    }

    if (error.response?.status === 429 && !requestUrl.includes('/profile-branding/github/fetch')) {
      toast.error('Too many requests. Please slow down.');
    } else if (error.response?.status >= 500) {
      toast.error('Server error. Please try again later.');
    }

    return Promise.reject({ ...error, message });
  }
);

export default api;


// Profile Branding Service
export const profileService = {
  getScore:           ()       => api.get('/profile-branding/score'),
  calculateScore:     ()       => api.post('/profile-branding/calculate'),
  getScoreHistory:    ()       => api.get('/profile-branding/score-history'),
  updateWebsite:      (data)   => api.put('/profile-branding/personal-website', data),
  updateLinkedIn:     (data)   => api.put('/profile-branding/linkedin', data),
  scrapeLinkedIn:     (data)   => api.post('/profile-branding/linkedin/scrape', data),
  getScrapeJob:       (jobId)   => api.get(`/profile-branding/linkedin/scrape/${jobId}`),
  fetchGitHub:        (data)   => api.post('/profile-branding/github/fetch', data),
  analyzeYouTube:     (data)   => api.post('/profile-branding/youtube/analyze', data),
  updateNetworking:   (data)   => api.put('/profile-branding/networking', data),
  addCertification:   (data)   => api.post('/profile-branding/certifications', data),
  deleteCertification:(id)     => api.delete(`/profile-branding/certifications/${id}`),
  addCourse:          (data)   => api.post('/profile-branding/courses', data),
  deleteCourse:       (id)     => api.delete(`/profile-branding/courses/${id}`),
  addPublication:     (data)   => api.post('/profile-branding/publications', data),
  deletePublication:  (id)     => api.delete(`/profile-branding/publications/${id}`),
  completeSuggestion: (id)     => api.put(`/profile-branding/suggestions/${id}/complete`)
};

// AI Services
export const aiService = {
  improveHeadline:    (data)   => api.post('/ai-services/improve-headline', data),
  improveAbout:       (data)   => api.post('/ai-services/improve-about', data),
  checkGrammar:       (data)   => api.post('/ai-services/check-grammar', data),
  generateSuggestions:(data)   => api.post('/ai-services/generate-suggestions', data),
  extractCertificateText:(file) => {
    const form = new FormData();
    form.append('certificate', file);
    return api.post('/ai-services/extract-certificate-text', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  parseResume:        (file)   => {
    const form = new FormData();
    form.append('resume', file);
    return api.post('/ai-services/parse-resume', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  analyzeProfilePicture:(file) => {
    const form = new FormData();
    form.append('profilePicture', file);
    return api.post('/ai-services/analyze-profile-picture', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  }
};

export const aiInterviewService = {
  getHealth: () => requestWithFallback(
    [
      () => api.get('/ai-interview/health'),
      () => api.get('/interview/health')
    ],
    'AI interview health endpoint is not available on this backend.'
  ),

  getToken: (roomId) => requestWithFallback(
    [
      () => api.get('/ai-interview/token', { params: { roomId } }),
      () => api.get('/interview/token', { params: { roomId } }),
      () => api.post('/ai-interview/token', { roomId }),
      () => api.post('/interview/token', { roomId })
    ],
    'AI interview token endpoint is not available on this backend.'
  ),

  scoreLanguage: (text) => requestWithFallback(
    [
      () => api.post('/ai-interview/score-language', { text }),
      () => api.post('/interview/score-language', { text })
    ],
    'AI interview language scoring endpoint is not available on this backend.'
  )
};

const isNotFound = (error) => error?.response?.status === 404;

const requestWithFallback = async (requests, fallbackMessage) => {
  let lastError = null;

  for (const request of requests) {
    try {
      return await request();
    } catch (error) {
      lastError = error;
      if (!isNotFound(error)) {
        throw error;
      }
    }
  }

  const message = lastError?.response?.data?.message || lastError?.message || fallbackMessage;
  throw new Error(message);
};

const toArray = (value) => (Array.isArray(value) ? value : []);

const getCollectionFromResponse = (response, keys = []) => {
  const payload = response?.data || {};

  for (const key of keys) {
    if (Array.isArray(payload[key])) {
      return payload[key];
    }
  }

  const inner = payload.data;
  if (inner && typeof inner === 'object') {
    for (const key of keys) {
      if (Array.isArray(inner[key])) {
        return inner[key];
      }
    }
  }

  return Array.isArray(payload) ? payload : [];
};

const getObjectFromResponse = (response, keys = []) => {
  const payload = response?.data || {};
  for (const key of keys) {
    if (payload[key] && typeof payload[key] === 'object' && !Array.isArray(payload[key])) {
      return payload[key];
    }
  }

  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    return payload;
  }

  return null;
};

export const recruitmentAdminService = {
  getJobPostings: async ({ scope = 'all' } = {}) => {
    const requests = scope === 'mine'
      ? [
          () => api.get('/admin/jobs/my-postings'),
          () => api.get('/admin/jobs'),
        ]
      : [
          () => api.get('/admin/jobs'),
          () => api.get('/admin/jobs/my-postings'),
        ];

    const response = await requestWithFallback(
      requests,
      'Job postings endpoint is not available on this backend.'
    );

    return toArray(getCollectionFromResponse(response, ['jobPostings', 'jobs', 'data']));
  },

  getMyJobPostings: async () => recruitmentAdminService.getJobPostings({ scope: 'mine' }),

  getJobById: async (id) => {
    const response = await requestWithFallback(
      [
        () => api.get(`/admin/jobs/${id}`),
        () => api.get(`/jobs/${id}`)
      ],
      'Job details endpoint is not available on this backend.'
    );

    return getObjectFromResponse(response, ['jobPosting', 'job', 'data']);
  },

  createJobPosting: (payload) => requestWithFallback(
    [
      () => api.post('/admin/jobs', payload),
      () => api.post('/jobs', payload)
    ],
    'Create job endpoint is not available on this backend.'
  ),

  updateJobPosting: (id, payload) => requestWithFallback(
    [
      () => api.put(`/admin/jobs/${id}`, payload),
      () => api.patch(`/admin/jobs/${id}`, payload),
      () => api.put(`/jobs/${id}`, payload),
      () => api.patch(`/jobs/${id}`, payload)
    ],
    'Update job endpoint is not available on this backend.'
  ),

  deleteJobPosting: (id) => requestWithFallback(
    [
      () => api.delete(`/admin/jobs/${id}`),
      () => api.delete(`/jobs/${id}`)
    ],
    'Delete job endpoint is not available on this backend.'
  ),

  getApplicationsForJob: async (jobId, params = {}) => {
    const response = await requestWithFallback(
      [
        () => api.get(`/admin/jobs/${jobId}/applications`, { params }),
        () => api.get(`/jobs/${jobId}/applications`, { params })
      ],
      'Job applications endpoint is not available on this backend.'
    );

    return toArray(getCollectionFromResponse(response, ['applications', 'jobApplications', 'data']));
  },

  getInternshipPostings: async ({ scope = 'all' } = {}) => {
    const requests = scope === 'mine'
      ? [
          () => api.get('/admin/internships/my-postings'),
          () => api.get('/admin/internships'),
        ]
      : [
          () => api.get('/admin/internships'),
          () => api.get('/admin/internships/my-postings'),
        ];

    const response = await requestWithFallback(
      requests,
      'Internship postings endpoint is not available on this backend.'
    );

    return toArray(getCollectionFromResponse(response, ['internshipPostings', 'internships', 'data']));
  },

  getMyInternshipPostings: async () => recruitmentAdminService.getInternshipPostings({ scope: 'mine' }),

  getInternshipById: async (id) => {
    const response = await requestWithFallback(
      [
        () => api.get(`/admin/internships/${id}`),
        () => api.get(`/internships/${id}`)
      ],
      'Internship details endpoint is not available on this backend.'
    );

    return getObjectFromResponse(response, ['internshipPosting', 'internship', 'data']);
  },

  createInternshipPosting: (payload) => requestWithFallback(
    [
      () => api.post('/admin/internships', payload),
      () => api.post('/internships', payload)
    ],
    'Create internship endpoint is not available on this backend.'
  ),

  updateInternshipPosting: (id, payload) => requestWithFallback(
    [
      () => api.put(`/admin/internships/${id}`, payload),
      () => api.patch(`/admin/internships/${id}`, payload),
      () => api.put(`/internships/${id}`, payload),
      () => api.patch(`/internships/${id}`, payload)
    ],
    'Update internship endpoint is not available on this backend.'
  ),

  deleteInternshipPosting: (id) => requestWithFallback(
    [
      () => api.delete(`/admin/internships/${id}`),
      () => api.delete(`/internships/${id}`)
    ],
    'Delete internship endpoint is not available on this backend.'
  ),

  getApplicationsForInternship: async (internshipId, params = {}) => {
    const response = await requestWithFallback(
      [
        () => api.get(`/admin/internships/${internshipId}/applications`, { params }),
        () => api.get(`/internships/${internshipId}/applications`, { params })
      ],
      'Internship applications endpoint is not available on this backend.'
    );

    return toArray(getCollectionFromResponse(response, ['applications', 'internshipApplications', 'data']));
  },

  updateApplicationStatus: (applicationId, status) => requestWithFallback(
    [
      () => api.patch(`/admin/applications/${applicationId}/status`, { status }),
      () => api.put(`/admin/applications/${applicationId}/status`, { status }),
      () => api.patch(`/applications/${applicationId}/status`, { status }),
      () => api.put(`/applications/${applicationId}/status`, { status })
    ],
    'Update application status endpoint is not available on this backend.'
  ),

  getBlogs: async (params = {}) => {
    const response = await requestWithFallback(
      [
        () => api.get('/admin/blogs', { params }),
      ],
      'Blogs endpoint is not available on this backend.'
    );
    return toArray(getCollectionFromResponse(response, ['blogs', 'data']));
  },

  updateBlogStatus: (id, status) => requestWithFallback(
    [
      () => api.patch(`/admin/blogs/${id}/status`, { status }),
    ],
    'Update blog status endpoint is not available on this backend.'
  ),

  manuallyGenerateBlog: () => requestWithFallback(
    [
      () => api.post('/admin/blogs/generate'),
    ],
    'Generate blog endpoint is not available on this backend.'
  )
};

const contactEnquiriesPath = '/contact-enquiries';

export const contactEnquiryService = {
  getAll: async (params) => (await api.get(contactEnquiriesPath, { params })).data.data,
  getById: async (id) => (await api.get(`${contactEnquiriesPath}/${id}`)).data.data,
  updateStatus: async (id, status) => (
    await api.put(`${contactEnquiriesPath}/${id}/status`, { status })
  ).data.data,
  delete: async (id) => (await api.delete(`${contactEnquiriesPath}/${id}`)).data.data,
  getStats: async () => (await api.get(`${contactEnquiriesPath}/stats`)).data.data
};
