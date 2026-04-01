'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface WorkforceData {
  total: number;
  portfolio_count: number;
  role_count: number;
  seniority_chart: {
    labels: string[];
    data: number[];
  };
  portfolio_chart: {
    labels: string[];
    data: number[];
  };
  role_chart: {
    labels: string[];
    data: number[];
  };
  people_by_role: any[];
}

export default function WorkforcePage() {
  const [data, setData] = useState<WorkforceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [portfolioFilter, setPortfolioFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');

  useEffect(() => {
    fetchData();
  }, [portfolioFilter, roleFilter]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (portfolioFilter !== 'all') params.set('portfolio', portfolioFilter);
      if (roleFilter !== 'all') params.set('role', roleFilter);
      
      const response = await fetch(`/api/workforce/workforce-data?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch data');
      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const renderChart = (title: string, labels: string[], chartData: number[], color: string = '#0070c0') => {
    if (!labels.length || !chartData.length) return null;
    const max = Math.max(...chartData);
    
    return (
      <div className="chart-area">
        <h3 className="text-lg font-semibold mb-4">{title}</h3>
        <div className="space-y-2">
          {labels.map((label, i) => (
            <div key={label} className="flex items-center gap-3">
              <span className="w-40 text-sm truncate">{label}</span>
              <div className="flex-1 bg-gray-200 rounded-full h-4">
                <div 
                  className="h-4 rounded-full transition-all"
                  style={{ 
                    width: `${(chartData[i] / max) * 100}%`,
                    backgroundColor: color 
                  }}
                />
              </div>
              <span className="w-12 text-sm text-right font-medium">{chartData[i]}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <span className="text-gray-600">Loading...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
        Error: {error}
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Workforce Management</h1>
        <Link href="/dashboard" className="text-blue-600 hover:text-blue-700 text-sm">
          ← Back to Dashboard
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Total Employees</h3>
          <p className="text-3xl font-bold text-blue-600">{data.total.toLocaleString()}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Portfolios</h3>
          <p className="text-3xl font-bold text-blue-600">{data.portfolio_count}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">Job Roles</h3>
          <p className="text-3xl font-bold text-blue-600">{data.role_count}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm text-gray-500 mb-2">FTE</h3>
          <p className="text-3xl font-bold text-blue-600">{data.total.toLocaleString()}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow flex gap-4">
        <div className="w-64">
          <label className="block text-sm font-medium text-gray-700 mb-1">Portfolio</label>
          <select
            value={portfolioFilter}
            onChange={(e) => setPortfolioFilter(e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Portfolios</option>
            {data.portfolio_chart.labels.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div className="w-64">
          <label className="block text-sm font-medium text-gray-700 mb-1">Job Role</label>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Roles</option>
            {data.role_chart.labels.map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          {renderChart('By Seniority', data.seniority_chart.labels, data.seniority_chart.data, '#00b050')}
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          {renderChart('By Portfolio', data.portfolio_chart.labels, data.portfolio_chart.data, '#0070c0')}
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        {renderChart('By Job Role', data.role_chart.labels, data.role_chart.data, '#7030a0')}
      </div>

      {/* Data Table */}
      {data.people_by_role && data.people_by_role.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow overflow-hidden">
          <h3 className="text-lg font-semibold mb-4">People by Role</h3>
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-600">Role</th>
                <th className="px-4 py-2 text-right text-sm font-medium text-gray-600">Count</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {data.people_by_role.map((item: any, i: number) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-4 py-2">{item.role}</td>
                  <td className="px-4 py-2 text-right">{item.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
