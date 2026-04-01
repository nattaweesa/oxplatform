'use client';

import { useEffect, useState } from 'react';

interface IBMDTDashboard {
  headcount: any[];
  fte_baseline: any[];
  new_billing: any[];
  rolloff: any[];
  billing: any;
  project_info: any;
}

export default function IBMDTPage() {
  const [data, setData] = useState<IBMDTDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/api/ibm-dt/dashboard');
        if (!response.ok) throw new Error('Failed to fetch data');
        const result = await response.json();
        setData(result);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <span className="text-gray-600">Loading IBMDT Dashboard...</span>
    </div>
  );

  if (error) return (
    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
      Error: {error}
    </div>
  );

  if (!data) return null;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-blue-900 text-white rounded-lg p-6">
        <h1 className="text-2xl font-bold">1.1 IBMDT Current Supply</h1>
        <p className="text-blue-200 mt-1">{data.project_info?.project_name}</p>
        <p className="text-blue-300 text-sm">{data.project_info?.client_name}</p>
      </div>

      {/* Monthly Headcount Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="bg-blue-800 text-white px-4 py-3">
          <h2 className="font-semibold">Monthly Headcount & Staffing Movements</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-3 py-2 text-left">Month</th>
                <th className="px-3 py-2 text-left">FY</th>
                <th className="px-3 py-2 text-center">Total HC</th>
                <th className="px-3 py-2 text-center">Roll Off</th>
                <th className="px-3 py-2 text-center">Roll In</th>
                <th className="px-3 py-2 text-center">Net</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.headcount.map((row: any, i: number) => (
                <tr key={row.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-3 py-2">{new Date(row.month).toLocaleDateString('en-US', { month: 'short', year: '2-digit' })}</td>
                  <td className="px-3 py-2">{row.fiscal_year} {row.fiscal_quarter}</td>
                  <td className="px-3 py-2 text-center font-semibold">{row.total_headcount}</td>
                  <td className="px-3 py-2 text-center text-red-600">{row.roll_off > 0 ? `-${row.roll_off}` : row.roll_off}</td>
                  <td className="px-3 py-2 text-center text-green-600">+{row.roll_in}</td>
                  <td className="px-3 py-2 text-center">{row.net_change >= 0 ? `+${row.net_change}` : row.net_change}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FTE Baseline & Targets */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="bg-blue-800 text-white px-4 py-3">
          <h2 className="font-semibold">FTE Baseline & Targets</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-3 py-2 text-left">FY / Quarter</th>
                <th className="px-3 py-2 text-center">Company Baseline FTE</th>
                <th className="px-3 py-2 text-center">Quarterly Baseline (new)</th>
                <th className="px-3 py-2 text-center">Variation</th>
                <th className="px-3 py-2 text-center">Allowed Extra FTE (10%)</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.fte_baseline.map((row: any, i: number) => (
                <tr key={row.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-3 py-2 font-medium">{row.fiscal_year} {row.fiscal_quarter}</td>
                  <td className="px-3 py-2 text-center">{row.company_baseline_fte}</td>
                  <td className="px-3 py-2 text-center">{row.quarterly_baseline_fte}</td>
                  <td className="px-3 py-2 text-center">{row.variation_pct > 0 ? `${row.variation_pct}%` : '-'}</td>
                  <td className="px-3 py-2 text-center font-semibold">{row.allowed_extra_fte}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Two Column Layout for Bottom Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* New Billing Headcount */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="bg-blue-800 text-white px-4 py-3">
            <h2 className="font-semibold">New Billing Headcount</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-3 py-2 text-left">No.</th>
                <th className="px-3 py-2 text-left">Resource Name</th>
                <th className="px-3 py-2 text-left">Role Group</th>
                <th className="px-3 py-2 text-left">Project/Plan</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.new_billing.map((row: any, i: number) => (
                <tr key={row.id} className="hover:bg-gray-50">
                  <td className="px-3 py-2">{i + 1}</td>
                  <td className="px-3 py-2">{row.resource_name}</td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-1 rounded text-xs ${
                      row.role_group === 'QA' ? 'bg-purple-100 text-purple-700' :
                      row.role_group === 'DevSecOps' ? 'bg-blue-100 text-blue-700' :
                      row.role_group === 'Architect' ? 'bg-orange-100 text-orange-700' :
                      'bg-green-100 text-green-700'
                    }`}>
                      {row.role_group}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs">{row.project_plan}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Roll Off Breakdown */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="bg-blue-800 text-white px-4 py-3">
            <h2 className="font-semibold">Roll Off Breakdown (Latest Month)</h2>
          </div>
          <div className="p-4">
            {data.rolloff.length > 0 ? (
              <table className="w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-3 py-2 text-left">Reason</th>
                    <th className="px-3 py-2 text-right">Count</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.rolloff.map((row: any) => (
                    <tr key={row.id}>
                      <td className="px-3 py-2">{row.reason}</td>
                      <td className="px-3 py-2 text-right font-semibold">{row.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-gray-500">No rolloff data</p>
            )}
          </div>
        </div>
      </div>

      {/* FTE Billing Detail */}
      {data.billing && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="bg-blue-800 text-white px-4 py-3">
            <h2 className="font-semibold">FTE Billing Detail - {new Date(data.billing.month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h2>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div>
                <p className="text-sm text-gray-500">FTE Base Amount</p>
                <p className="text-xl font-semibold">{formatCurrency(data.billing.fte_base_amount)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Previous Adjustment</p>
                <p className="text-xl font-semibold">{formatCurrency(data.billing.previous_adjustment)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">COLA Factor ({data.billing.cola_factor_pct}%)</p>
                <p className="text-xl font-semibold text-green-600">+{formatCurrency(data.billing.cola_amount)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Gross Total</p>
                <p className="text-xl font-semibold">{formatCurrency(data.billing.gross_total)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Less Discount ({data.billing.discount_pct}%)</p>
                <p className="text-xl font-semibold text-red-600">-{formatCurrency(data.billing.discount_amount)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 font-bold">Net Amount</p>
                <p className="text-2xl font-bold text-blue-600">{formatCurrency(data.billing.net_amount)}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="flex justify-between items-center text-sm text-gray-500">
        <div className="flex items-center gap-4">
          <span>IBM Digital Talent for Business</span>
          <span>|</span>
          <span>Krungthai Bank</span>
        </div>
        <span>Page 3</span>
      </div>
    </div>
  );
}
