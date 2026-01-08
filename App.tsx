
import React, { useState, useRef } from 'react';
import { JobListing, SearchCriteria, DashboardStats } from './types';
import { fetchLiveJobs } from './services/geminiService';
import StatsCard from './components/StatsCard';
import SearchFilters from './components/SearchFilters';
import JobCard from './components/JobCard';

const App: React.FC = () => {
  const [criteria, setCriteria] = useState<SearchCriteria>({
    role: 'Frontend Developer',
    skills: 'React, Tailwind, TypeScript',
    experienceLevel: '1 to 3 years of experience',
    location: 'India',
    jobType: 'Full-time',
    postedWithin: 'Last 24 Hours',
  });

  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [profileImage, setProfileImage] = useState<string>('https://api.dicebear.com/7.x/avataaars/svg?seed=marketing');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stats: DashboardStats = {
    totalJobsScraped: jobs.length,
  };

  const handleCriteriaChange = (key: keyof SearchCriteria, value: any) => {
    setCriteria(prev => ({ ...prev, [key]: value }));
  };

  const updateJobStatus = (id: string, status: JobListing['status']) => {
    setJobs(prev => prev.map(job => job.id === id ? { ...job, status } : job));
  };

  const performScrape = async () => {
    setIsLoading(true);
    setJobs([]); 
    try {
      const results = await fetchLiveJobs(criteria);
      setJobs(results);
    } catch (err) {
      console.error("Scrape failed", err);
    } finally {
      setIsLoading(false);
    }
  };

  const downloadCSV = () => {
    if (jobs.length === 0) return;
    const headers = ['Title', 'Company', 'Source', 'Location', 'URL', 'Hours Ago'];
    const rows = jobs.map(j => [
      `"${j.title.replace(/"/g, '""')}"`,
      `"${j.company.replace(/"/g, '""')}"`,
      `"${j.source.replace(/"/g, '""')}"`,
      `"${j.location.replace(/"/g, '""')}"`,
      `"${j.url.replace(/"/g, '""')}"`,
      `"${j.postedHoursAgo}"`
    ]);
    const csvString = headers.join(",") + "\n" + rows.map(e => e.join(",")).join("\n");
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `job_radar_report_24h_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setProfileImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-['Inter'] selection:bg-purple-200">
      <header className="bg-white border-b border-purple-100 sticky top-0 z-50 backdrop-blur-md shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 sky-gradient rounded-xl flex items-center justify-center shadow-lg shadow-sky-100">
              <i className="fa-solid fa-satellite-dish text-white text-lg"></i>
            </div>
            <h1 className="text-xl font-black tracking-tighter uppercase text-sky-900">Job Radar</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <input type="file" ref={fileInputRef} onChange={handlePhotoUpload} className="hidden" accept="image/*" />
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="w-10 h-10 rounded-full ring-2 ring-purple-100 overflow-hidden cursor-pointer hover:ring-purple-300 transition-all bg-purple-50"
            >
              <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto w-full px-6 py-8 flex-grow">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="md:col-span-1">
             <StatsCard label="Fresh Jobs (Last 24H)" value={stats.totalJobsScraped} icon="fa-clock-rotate-left" />
          </div>
        </div>

        <div className="purple-section rounded-3xl p-8 mb-10 shadow-sm border border-purple-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-purple-900 flex items-center text-sm">
              <span className="w-8 h-8 rounded-lg bg-white/70 text-purple-600 flex items-center justify-center mr-3 border border-purple-200 shadow-sm">
                <i className="fa-solid fa-bolt-lightning text-xs"></i>
              </span>
              Real-Time 24H Search Bot
            </h3>
          </div>

          <SearchFilters
            criteria={criteria}
            onCriteriaChange={handleCriteriaChange}
            onSearch={performScrape}
            isLoading={isLoading}
          />
        </div>

        <div className="w-full">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-4">
              <h4 className="font-black text-sky-800 uppercase tracking-widest text-[10px] flex items-center">
                <i className="fa-solid fa-tower-broadcast mr-3 text-sky-500 animate-pulse"></i>
                Apply-Ready Links (Last 24H Only)
              </h4>
              {jobs.length > 0 && (
                <span className="bg-sky-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow-sm flex items-center animate-in fade-in zoom-in">
                  <i className="fa-solid fa-circle-check mr-1.5 text-[8px]"></i>
                  {jobs.length} VERIFIED RECENT POSTS
                </span>
              )}
            </div>
            <button 
              onClick={downloadCSV}
              disabled={jobs.length === 0}
              className="flex items-center space-x-2 text-[9px] font-black uppercase tracking-widest text-white sky-gradient px-4 py-2.5 rounded-xl hover:shadow-lg transition-all disabled:opacity-30 active:scale-95"
            >
              <i className="fa-solid fa-file-export"></i>
              <span>Download Report</span>
            </button>
          </div>

          {isLoading ? (
            <div className="sky-section rounded-3xl border-2 border-dashed p-24 flex flex-col items-center justify-center">
              <div className="w-16 h-16 border-4 border-sky-100 border-t-sky-500 rounded-full animate-spin shadow-lg shadow-sky-50"></div>
              <p className="font-black text-sky-900 uppercase tracking-tighter mt-6 text-lg text-center leading-none">Deep Scanning Portals...</p>
              <p className="text-[10px] text-sky-600 mt-3 font-bold uppercase tracking-widest text-center px-10 leading-relaxed max-w-lg">
                STRICTLY AGGREGATING JOBS POSTED IN THE LAST 24 HOURS FROM LINKEDIN, NAUKRI, INDEED, AND MNC CAREER SITES.
              </p>
            </div>
          ) : jobs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {jobs.map(job => (
                <JobCard key={job.id} job={job} onUpdateStatus={updateJobStatus} />
              ))}
            </div>
          ) : (
            <div className="sky-section rounded-3xl border-2 border-dashed p-24 text-center">
              <div className="w-14 h-14 bg-sky-50 rounded-2xl flex items-center justify-center text-sky-300 mx-auto mb-4 border border-sky-100">
                <i className="fa-solid fa-magnifying-glass text-xl"></i>
              </div>
              <p className="font-bold text-sky-700 text-sm">No new job postings in the last 24 hours.</p>
              <p className="text-[10px] text-sky-500 mt-1 font-medium italic">The bot is filtering out everything older than 24h to ensure max relevance.</p>
            </div>
          )}
        </div>
      </main>

      <footer className="bg-white border-t border-purple-50 py-10 mt-10">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-[9px] font-black text-purple-300 uppercase tracking-[0.4em]">
            Job Radar Pro • Strictly 24H Fresh Direct Links
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
