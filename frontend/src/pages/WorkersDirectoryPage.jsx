import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Map, LayoutGrid, X, Navigation } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import WorkerCard from '../components/WorkerCard';
import WorkerMap from '../components/WorkerMap';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/api';

export default function WorkersDirectoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    category: searchParams.get('category') || 'all',
    city: searchParams.get('city') || '',
    skills: searchParams.get('skills') || '',
    maxRate: searchParams.get('maxRate') || '',
    minRating: searchParams.get('minRating') || '',
    minExperience: searchParams.get('minExperience') || '',
    available: searchParams.get('available') === 'true',
    sort: searchParams.get('sort') || 'rating',
    lat: '',
    lng: '',
  });

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.categories || [])).catch(() => {});
  }, []);

  const fetchWorkers = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '12', sort: filters.sort });
      if (filters.q) params.set('q', filters.q);
      if (filters.category && filters.category !== 'all') params.set('category', filters.category);
      if (filters.city) params.set('city', filters.city);
      if (filters.skills) params.set('skills', filters.skills);
      if (filters.maxRate) params.set('maxRate', filters.maxRate);
      if (filters.minRating) params.set('minRating', filters.minRating);
      if (filters.minExperience) params.set('minExperience', filters.minExperience);
      if (filters.available) params.set('available', 'true');
      if (filters.lat && filters.lng) {
        params.set('lat', filters.lat);
        params.set('lng', filters.lng);
      }

      const { data } = await api.get(`/workers?${params.toString()}`);
      setWorkers(data.workers || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch {
      setWorkers([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchWorkers(1);
  }, [fetchWorkers]);

  const handleUseLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFilters((p) => ({
          ...p,
          lat: String(pos.coords.latitude),
          lng: String(pos.coords.longitude),
          sort: 'nearby',
        }));
      },
      () => {}
    );
  };

  const resetFilters = () => {
    setFilters({ q: '', category: 'all', city: '', skills: '', maxRate: '', minRating: '', minExperience: '', available: false, sort: 'rating', lat: '', lng: '' });
    setSearchParams({});
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900">Find Trusted Workers</h1>
            <p className="mt-1 text-sm text-slate-500">Showing {pagination.total} admin-verified professional{pagination.total === 1 ? '' : 's'}</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleUseLocation} className="btn-secondary !py-2 text-xs"><Navigation className="h-3.5 w-3.5" /> Nearby Me</button>
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
              <button onClick={() => setViewMode('grid')} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${viewMode === 'grid' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}><LayoutGrid className="h-3.5 w-3.5" /> Grid</button>
              <button onClick={() => setViewMode('map')} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${viewMode === 'map' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}><Map className="h-3.5 w-3.5" /> Map</button>
            </div>
            <button onClick={() => setShowFilters((v) => !v)} className="btn-secondary !py-2 text-xs lg:hidden"><SlidersHorizontal className="h-3.5 w-3.5" /> Filters</button>
          </div>
        </div>

        <div className="card mt-6 p-4">
          <div className="grid gap-3 md:grid-cols-4">
            <div className="relative md:col-span-2">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={filters.q} onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value }))} placeholder="Search name, skill, service..." className="input-field pl-10" />
            </div>
            <input value={filters.city} onChange={(e) => setFilters((p) => ({ ...p, city: e.target.value }))} placeholder="City (e.g. Bengaluru)" className="input-field" />
            <select value={filters.sort} onChange={(e) => setFilters((p) => ({ ...p, sort: e.target.value }))} className="input-field">
              <option value="rating">Highest Rated</option>
              <option value="rate_asc">Price: Low to High</option>
              <option value="rate_desc">Price: High to Low</option>
              <option value="experience">Most Experienced</option>
              <option value="jobs">Most Completed Jobs</option>
              {filters.lat && <option value="nearby">Nearest First</option>}
            </select>
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            <button onClick={() => setFilters((p) => ({ ...p, category: 'all' }))} className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${filters.category === 'all' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>All Categories</button>
            {categories.map((c) => (
              <button key={c.id} onClick={() => setFilters((p) => ({ ...p, category: c.slug }))} className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${filters.category === c.slug ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>{c.name}</button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <aside className={`${showFilters ? 'block' : 'hidden'} lg:col-span-3 lg:block`}>
            <div className="card sticky top-20 space-y-4 p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Filters</h3>
                <button onClick={resetFilters} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"><X className="h-3 w-3" /> Reset</button>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Skills</label>
                <input value={filters.skills} onChange={(e) => setFilters((p) => ({ ...p, skills: e.target.value }))} placeholder="e.g. Wiring, Leak Repair" className="input-field !py-2 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Max Hourly Rate (INR)</label>
                <input type="number" value={filters.maxRate} onChange={(e) => setFilters((p) => ({ ...p, maxRate: e.target.value }))} placeholder="e.g. 600" className="input-field !py-2 text-xs" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Minimum Rating</label>
                <select value={filters.minRating} onChange={(e) => setFilters((p) => ({ ...p, minRating: e.target.value }))} className="input-field !py-2 text-xs">
                  <option value="">Any rating</option>
                  <option value="4.5">4.5+ stars</option>
                  <option value="4">4.0+ stars</option>
                  <option value="3">3.0+ stars</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Minimum Experience</label>
                <select value={filters.minExperience} onChange={(e) => setFilters((p) => ({ ...p, minExperience: e.target.value }))} className="input-field !py-2 text-xs">
                  <option value="">Any experience</option>
                  <option value="2">2+ years</option>
                  <option value="5">5+ years</option>
                  <option value="8">8+ years</option>
                </select>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input type="checkbox" checked={filters.available} onChange={(e) => setFilters((p) => ({ ...p, available: e.target.checked }))} className="h-4 w-4 rounded border-slate-300 text-blue-600" />
                Available right now only
              </label>
            </div>
          </aside>

          <div className="lg:col-span-9">
            {loading ? (
              <LoadingSpinner text="Finding verified professionals..." />
            ) : viewMode === 'map' ? (
              <div className="space-y-4">
                <WorkerMap workers={workers} height="520px" />
                <div className="grid gap-4 sm:grid-cols-2">
                  {workers.slice(0, 4).map((w) => <WorkerCard key={w.id} worker={w} />)}
                </div>
              </div>
            ) : workers.length === 0 ? (
              <div className="card p-12 text-center">
                <p className="text-base font-bold text-slate-800">No workers matched your filters</p>
                <button onClick={resetFilters} className="btn-primary mt-4">Reset Filters</button>
              </div>
            ) : (
              <>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {workers.map((w) => <WorkerCard key={w.id} worker={w} />)}
                </div>
                {pagination.pages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-2">
                    {Array.from({ length: pagination.pages }).map((_, idx) => (
                      <button key={idx} onClick={() => fetchWorkers(idx + 1)} className={`h-9 w-9 rounded-xl text-xs font-bold ${pagination.page === idx + 1 ? 'bg-blue-600 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>{idx + 1}</button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
