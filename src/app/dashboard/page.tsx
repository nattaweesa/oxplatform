'use client';

import { useEffect, useState } from 'react';
import { dashboardAPI, demandsAPI, employeesAPI, DashboardKPI, DashboardSummary } from '@/lib/api';

interface AgingMetric {
  label: string;
  value: string;
}

interface AgingDistribution {
  status: string;
  label: string;
  count: number;
  percentage: number;
}

interface AgingData {
  metrics: AgingMetric[];
  distribution: AgingDistribution[];
  total_active: number;
  [key: string]: any;
}

interface ApprovalSLA {
  compliance_rate: number;
  pending_count: number;
  breach_risk_count: number;
}

export default function DashboardPage() {
  const [kpis, setKpis] = useState<DashboardKPI[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [aging, setAging] = useState<AgingData | null>(null);
  const [approvalSLA, setApprovalSLA] = useState<ApprovalSLA | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<string>('');

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        console.log('Fetching dashboard data...');
        setDebugInfo('Fetching dashboard data...');
        
        // Fetch all data in parallel with timeout
        const fetchWithTimeout = async (fn: () => Promise<any>, name: string) => {
          try {
            const result = await Promise.race([
              fn(),
              new Promise((_, reject) => setTimeout(() => reject(new Error(`${name} timeout`)), 10000))
            ]);
            console.log(`${name} success:`, result);
            return result;
          } catch (err: any) {
            console.error(`${name} error:`, err);
            return { error: err.message };
          }
        };

        const [execData, agingData, slaData, demandsData] = await Promise.all([
          fetchWithTimeout(() => dashboardAPI.executive(), 'Executive'),
          fetchWithTimeout(() => dashboardAPI.aging(), 'Aging'),
          fetchWithTimeout(() => dashboardAPI.approvalSLA(), 'ApprovalSLA'),
          fetchWithTimeout(() => demandsAPI.list(), 'Demands'),
        ]);
        
        console.log('All data fetched:', { execData, agingData, slaData, demandsData });
        setDebugInfo(`Executive: ${execData.error || 'OK'}, Aging: ${agingData.error || 'OK'}, SLA: ${slaData.error || 'OK'}, Demands: ${demandsData.error || 'OK'}`);

        // Handle executive data
        if (!execData.error) {
          setKpis(execData.kpis || []);
          setSummary(execData.summary || null);
        } else {
          // Use fallback data if API fails
          setKpis([
            { label: 'Total Demands', value: String(demandsData.total || 0), trend: 'up' },
            { label: 'Fulfillment Rate', value: '0%', trend: 'neutral' },
            { label: 'Avg Utilization', value: '0%', trend: 'neutral' },
            { label: 'Pending Approvals', value: '0', trend: 'neutral' },
          ]);
        }

        // Handle aging data
        if (!agingData.error) {
          setAging(agingData);
        } else {
          setAging({
            metrics: [],
            distribution: [],
            total_active: demandsData.total || 0,
          });
        }

        // Handle SLA data
        if (!slaData.error) {
          setApprovalSLA(slaData);
        } else {
          setApprovalSLA({
            compliance_rate: 100,
            pending_count: 0,
            breach_risk_count: 0,
          });
        }
        
      } catch (err: any) {
        console.error('Dashboard error:', err);
        setError(err.message || 'Failed to load dashboard');
        setDebugInfo(`Error: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <div className="text-gray-600 mb-4">Loading dashboard...</div>
        <div className="text-xs text-gray-400">{debugInfo}</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
        <div className="font-bold">Error:</div>
        <div>{error}</div>
        <div className="text-xs mt-2 text-gray-500">{debugInfo}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <div className="text-xs text-gray-400">{debugInfo}</div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpis.length > 0 ? kpis.map((kpi, index) => (
          <div key={index} className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">{kpi.label}</div>
            <div className="mt-2 flex items-baseline">
              <span className="text-3xl font-semibold text-gray-900">{kpi.value}</span>
              {kpi.change && (
                <span className={`ml-2 text-sm ${kpi.trend === 'up' ? 'text-green-600' : kpi.trend === 'down' ? 'text-red-600' : 'text-gray-500'}`}>
                  {kpi.change}
                </span>
              )}
            </div>
          </div>
        )) : (
          <div className="col-span-4 bg-gray-100 rounded-lg p-6 text-center text-gray-500">
            No KPI data available
          </div>
        )}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Demand Aging */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Demand Aging</h2>
          {aging && aging.total_active > 0 ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Total Active Demands</span>
                <span className="text-lg font-semibold text-gray-900">{aging.total_active}</span>
              </div>
              
              {aging.distribution && aging.distribution.length > 0 ? (
                <div className="space-y-2">
                  {aging.distribution.slice(0, 5).map((item) => (
                    <div key={item.status}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600">{item.label}</span>
                        <span className="font-medium text-gray-900">{item.count}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-gray-500 text-sm">No distribution data</div>
              )}
            </div>
          ) : (
            <div className="text-gray-500 text-sm">No active demands</div>
          )}
        </div>

        {/* Approval SLA */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Approval SLA</h2>
          {approvalSLA ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Compliance Rate</span>
                <span className={`text-lg font-semibold ${approvalSLA.compliance_rate >= 90 ? 'text-green-600' : 'text-yellow-600'}`}>
                  {approvalSLA.compliance_rate}%
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Pending Approvals</span>
                <span className="text-lg font-semibold text-gray-900">{approvalSLA.pending_count}</span>
              </div>
              
              {approvalSLA.breach_risk_count > 0 && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-red-600">Breach Risk</span>
                  <span className="text-lg font-semibold text-red-600">{approvalSLA.breach_risk_count}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="text-gray-500 text-sm">No SLA data</div>
          )}
        </div>
      </div>

      {/* Summary Stats */}
      {summary ? (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Platform Summary</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">{summary.total_demands}</div>
              <div className="text-sm text-gray-500">Total Demands</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600">{summary.fulfillment_rate}%</div>
              <div className="text-sm text-gray-500">Fulfillment Rate</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600">{summary.avg_utilization}%</div>
              <div className="text-sm text-gray-500">Avg Utilization</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-orange-600">{summary.pending_approvals}</div>
              <div className="text-sm text-gray-500">Pending Approvals</div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-gray-100 rounded-lg p-6 text-center text-gray-500">
          No summary data available
        </div>
      )}
    </div>
  );
}
