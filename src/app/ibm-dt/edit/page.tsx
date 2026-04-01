'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';

export default function IBMDTEditPage() {
  const [activeTab, setActiveTab] = useState('headcount');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [headcount, setHeadcount] = useState<any[]>([]);
  const [fteBaseline, setFteBaseline] = useState<any[]>([]);
  const [newBilling, setNewBilling] = useState<any[]>([]);
  const [rolloff, setRolloff] = useState<any[]>([]);
  const [billing, setBilling] = useState<any[]>([]);
  const [formData, setFormData] = useState<any>({});
  const [editId, setEditId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [hc, fte, nb, ro, b] = await Promise.all([
        fetch('/api/ibm-dt/headcount').then((r: Response) => r.json()),
        fetch('/api/ibm-dt/fte-baseline').then((r: Response) => r.json()),
        fetch('/api/ibm-dt/new-billing').then((r: Response) => r.json()),
        fetch('/api/ibm-dt/rolloff').then((r: Response) => r.json()),
        fetch('/api/ibm-dt/billing').then((r: Response) => r.ok ? r.json() : null),
      ]);
      setHeadcount(hc.data || []);
      setFteBaseline(fte.data || []);
      setNewBilling(nb.data || []);
      setRolloff(ro.data || []);
      if (b) setBilling([b]);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const showMsg = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const endpoints: Record<string, string> = {
        'headcount': '/api/ibm-dt/crud/headcount',
        'fte-baseline': '/api/ibm-dt/crud/fte-baseline',
        'new-billing': '/api/ibm-dt/crud/new-billing',
        'rolloff': '/api/ibm-dt/crud/rolloff',
        'billing': '/api/ibm-dt/crud/billing',
      };
      let url = endpoints[activeTab] || '';
      const method = editId ? 'PUT' : 'POST';
      if (editId) url += '/' + editId;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (!res.ok) throw new Error('Failed');
      showMsg('success', 'Saved successfully!');
      setIsEditing(false);
      setEditId(null);
      setFormData({});
      fetchData();
    } catch { showMsg('error', 'Failed to save'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (type: string, id: string) => {
    if (!confirm('Delete this record?')) return;
    try {
      const res = await fetch('/api/ibm-dt/crud/' + type + '/' + id, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      showMsg('success', 'Deleted!');
      fetchData();
    } catch { showMsg('error', 'Delete failed'); }
  };

  const startEdit = (type: string, data: any) => {
    setEditId(data.id);
    setFormData(data);
    setIsEditing(true);
  };

  const startNew = () => {
    setEditId(null);
    if (activeTab === 'headcount') setFormData({ month: '', fiscal_year: 'Y4', fiscal_quarter: 'Q1', total_headcount: 0, roll_off: 0, roll_in: 0, net_change: 0 });
    else if (activeTab === 'fte-baseline') setFormData({ fiscal_year: 'Y4', fiscal_quarter: 'Q1', company_baseline_fte: 0, quarterly_baseline_fte: 0, variation_pct: 0, allowed_extra_fte: 0 });
    else if (activeTab === 'new-billing') setFormData({ resource_name: '', role_group: '', project_plan: '', billing_start_date: '' });
    else if (activeTab === 'rolloff') setFormData({ month: '', reason: 'Resigned', count: 0 });
    else if (activeTab === 'billing') setFormData({ month: '', fte_base_amount: 0, previous_adjustment: 0, cola_factor_pct: 0, cola_amount: 0, gross_total: 0, discount_pct: 15, discount_amount: 0, net_amount: 0 });
    setIsEditing(true);
  };

  const updateForm = (key: string, value: any) => setFormData({ ...formData, [key]: value });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <span>Loading...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">IBMDT Data Management</h1>
          <p className="text-sm text-gray-500">Edit IBMDT operational data</p>
        </div>
        <Link href="/ibm-dt" className="text-blue-600 hover:text-blue-700 text-sm">Back to Dashboard</Link>
      </div>

      {message && (
        <div className={'px-4 py-3 rounded ' + (message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200')}>
          {message.text}
        </div>
      )}

      <div className="border-b border-gray-200">
        <nav className="flex -mb-px space-x-4">
          {['headcount', 'fte-baseline', 'new-billing', 'rolloff', 'billing'].map((tab: string) => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab); setIsEditing(false); }}
              className={'py-2 px-4 text-sm font-medium border-b-2 ' + (activeTab === tab ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700')}
            >
              {tab.replace('-', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
            </button>
          ))}
        </nav>
      </div>

      {isEditing && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">{(editId ? 'Edit' : 'Add New') + ' ' + activeTab.replace('-', ' ')}</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {activeTab === 'headcount' && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1">Month (YYYY-MM-DD)</label>
                  <input type="text" value={formData.month || ''} onChange={(e: any) => updateForm('month', e.target.value)} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Fiscal Year</label>
                  <input type="text" value={formData.fiscal_year || ''} onChange={(e: any) => updateForm('fiscal_year', e.target.value)} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Quarter</label>
                  <input type="text" value={formData.fiscal_quarter || ''} onChange={(e: any) => updateForm('fiscal_quarter', e.target.value)} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Total HC</label>
                  <input type="number" value={formData.total_headcount || 0} onChange={(e: any) => updateForm('total_headcount', parseInt(e.target.value))} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Roll Off</label>
                  <input type="number" value={formData.roll_off || 0} onChange={(e: any) => updateForm('roll_off', parseInt(e.target.value))} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Roll In</label>
                  <input type="number" value={formData.roll_in || 0} onChange={(e: any) => updateForm('roll_in', parseInt(e.target.value))} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Net Change</label>
                  <input type="number" value={formData.net_change || 0} onChange={(e: any) => updateForm('net_change', parseInt(e.target.value))} className="w-full border rounded px-3 py-2" />
                </div>
              </>
            )}
            {activeTab === 'fte-baseline' && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1">Fiscal Year</label>
                  <input type="text" value={formData.fiscal_year || ''} onChange={(e: any) => updateForm('fiscal_year', e.target.value)} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Quarter</label>
                  <input type="text" value={formData.fiscal_quarter || ''} onChange={(e: any) => updateForm('fiscal_quarter', e.target.value)} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Company Baseline</label>
                  <input type="number" value={formData.company_baseline_fte || 0} onChange={(e: any) => updateForm('company_baseline_fte', parseInt(e.target.value))} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Quarterly Baseline</label>
                  <input type="number" value={formData.quarterly_baseline_fte || 0} onChange={(e: any) => updateForm('quarterly_baseline_fte', parseInt(e.target.value))} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Variation %</label>
                  <input type="number" step="0.1" value={formData.variation_pct || 0} onChange={(e: any) => updateForm('variation_pct', parseFloat(e.target.value))} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Allowed Extra FTE</label>
                  <input type="number" value={formData.allowed_extra_fte || 0} onChange={(e: any) => updateForm('allowed_extra_fte', parseInt(e.target.value))} className="w-full border rounded px-3 py-2" />
                </div>
              </>
            )}
            {activeTab === 'new-billing' && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1">Resource Name</label>
                  <input type="text" value={formData.resource_name || ''} onChange={(e: any) => updateForm('resource_name', e.target.value)} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Role Group</label>
                  <select value={formData.role_group || ''} onChange={(e: any) => updateForm('role_group', e.target.value)} className="w-full border rounded px-3 py-2">
                    <option value="">Select</option>
                    <option value="QA">QA</option>
                    <option value="Architect">Architect</option>
                    <option value="APM">APM</option>
                    <option value="Data">Data</option>
                    <option value="DevSecOps">DevSecOps</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Project/Plan</label>
                  <input type="text" value={formData.project_plan || ''} onChange={(e: any) => updateForm('project_plan', e.target.value)} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Billing Start (YYYY-MM-DD)</label>
                  <input type="text" value={formData.billing_start_date || ''} onChange={(e: any) => updateForm('billing_start_date', e.target.value)} className="w-full border rounded px-3 py-2" />
                </div>
              </>
            )}
            {activeTab === 'rolloff' && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1">Month (YYYY-MM-DD)</label>
                  <input type="text" value={formData.month || ''} onChange={(e: any) => updateForm('month', e.target.value)} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Reason</label>
                  <select value={formData.reason || 'Resigned'} onChange={(e: any) => updateForm('reason', e.target.value)} className="w-full border rounded px-3 py-2">
                    <option value="Resigned">Resigned</option>
                    <option value="Redeploy">Redeploy</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Count</label>
                  <input type="number" value={formData.count || 0} onChange={(e: any) => updateForm('count', parseInt(e.target.value))} className="w-full border rounded px-3 py-2" />
                </div>
              </>
            )}
            {activeTab === 'billing' && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1">Month (YYYY-MM-DD)</label>
                  <input type="text" value={formData.month || ''} onChange={(e: any) => updateForm('month', e.target.value)} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">FTE Base Amount</label>
                  <input type="number" value={formData.fte_base_amount || 0} onChange={(e: any) => updateForm('fte_base_amount', parseFloat(e.target.value))} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">COLA %</label>
                  <input type="number" step="0.001" value={formData.cola_factor_pct || 0} onChange={(e: any) => updateForm('cola_factor_pct', parseFloat(e.target.value))} className="w-full border rounded px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Discount %</label>
                  <input type="number" step="0.1" value={formData.discount_pct || 0} onChange={(e: any) => updateForm('discount_pct', parseFloat(e.target.value))} className="w-full border rounded px-3 py-2" />
                </div>
              </>
            )}
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={handleSave} disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50">{saving ? 'Saving...' : 'Save'}</button>
            <button onClick={() => setIsEditing(false)} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300">Cancel</button>
          </div>
        </div>
      )}

      {!isEditing && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {activeTab === 'headcount' && (
            <div>
              <div className="px-4 py-3 border-b flex justify-between">
                <h3 className="font-semibold">Monthly Headcount</h3>
                <button onClick={startNew} className="px-3 py-1 bg-blue-600 text-white text-sm rounded">+ Add</button>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left">Month</th>
                    <th className="px-4 py-2 text-left">FY/Q</th>
                    <th className="px-4 py-2 text-center">HC</th>
                    <th className="px-4 py-2 text-center">-</th>
                    <th className="px-4 py-2 text-center">+</th>
                    <th className="px-4 py-2 text-center">Net</th>
                    <th className="px-4 py-2 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {headcount.map((r: any) => (
                    <tr key={r.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2">{r.month}</td>
                      <td className="px-4 py-2">{r.fiscal_year} {r.fiscal_quarter}</td>
                      <td className="px-4 py-2 text-center font-semibold">{r.total_headcount}</td>
                      <td className="px-4 py-2 text-center text-red-600">-{r.roll_off}</td>
                      <td className="px-4 py-2 text-center text-green-600">+{r.roll_in}</td>
                      <td className="px-4 py-2 text-center">+{r.net_change}</td>
                      <td className="px-4 py-2 text-center">
                        <button onClick={() => startEdit('headcount', r)} className="text-blue-600 mr-2">Edit</button>
                        <button onClick={() => handleDelete('headcount', r.id)} className="text-red-600">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {activeTab === 'fte-baseline' && (
            <div>
              <div className="px-4 py-3 border-b flex justify-between">
                <h3 className="font-semibold">FTE Baseline</h3>
                <button onClick={startNew} className="px-3 py-1 bg-blue-600 text-white text-sm rounded">+ Add</button>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left">FY/Q</th>
                    <th className="px-4 py-2 text-center">Company</th>
                    <th className="px-4 py-2 text-center">Quarterly</th>
                    <th className="px-4 py-2 text-center">Variation</th>
                    <th className="px-4 py-2 text-center">Allowed</th>
                    <th className="px-4 py-2 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {fteBaseline.map((r: any) => (
                    <tr key={r.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2 font-medium">{r.fiscal_year} {r.fiscal_quarter}</td>
                      <td className="px-4 py-2 text-center">{r.company_baseline_fte}</td>
                      <td className="px-4 py-2 text-center font-semibold">{r.quarterly_baseline_fte}</td>
                      <td className="px-4 py-2 text-center">{r.variation_pct > 0 ? r.variation_pct + '%' : '-'}</td>
                      <td className="px-4 py-2 text-center">{r.allowed_extra_fte}</td>
                      <td className="px-4 py-2 text-center">
                        <button onClick={() => startEdit('fte-baseline', r)} className="text-blue-600 mr-2">Edit</button>
                        <button onClick={() => handleDelete('fte-baseline', r.id)} className="text-red-600">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {activeTab === 'new-billing' && (
            <div>
              <div className="px-4 py-3 border-b flex justify-between">
                <h3 className="font-semibold">New Billing Resources</h3>
                <button onClick={startNew} className="px-3 py-1 bg-blue-600 text-white text-sm rounded">+ Add</button>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left">Name</th>
                    <th className="px-4 py-2 text-left">Role</th>
                    <th className="px-4 py-2 text-left">Project</th>
                    <th className="px-4 py-2 text-left">Start</th>
                    <th className="px-4 py-2 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {newBilling.map((r: any) => (
                    <tr key={r.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2">{r.resource_name}</td>
                      <td className="px-4 py-2"><span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">{r.role_group}</span></td>
                      <td className="px-4 py-2">{r.project_plan}</td>
                      <td className="px-4 py-2">{r.billing_start_date}</td>
                      <td className="px-4 py-2 text-center">
                        <button onClick={() => startEdit('new-billing', r)} className="text-blue-600 mr-2">Edit</button>
                        <button onClick={() => handleDelete('new-billing', r.id)} className="text-red-600">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {activeTab === 'rolloff' && (
            <div>
              <div className="px-4 py-3 border-b flex justify-between">
                <h3 className="font-semibold">Roll Off Breakdown</h3>
                <button onClick={startNew} className="px-3 py-1 bg-blue-600 text-white text-sm rounded">+ Add</button>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left">Month</th>
                    <th className="px-4 py-2 text-left">Reason</th>
                    <th className="px-4 py-2 text-center">Count</th>
                    <th className="px-4 py-2 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rolloff.map((r: any) => (
                    <tr key={r.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2">{r.month}</td>
                      <td className="px-4 py-2">{r.reason}</td>
                      <td className="px-4 py-2 text-center font-semibold">{r.count}</td>
                      <td className="px-4 py-2 text-center">
                        <button onClick={() => startEdit('rolloff', r)} className="text-blue-600 mr-2">Edit</button>
                        <button onClick={() => handleDelete('rolloff', r.id)} className="text-red-600">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {activeTab === 'billing' && (
            <div>
              <div className="px-4 py-3 border-b flex justify-between">
                <h3 className="font-semibold">FTE Billing</h3>
                <button onClick={startNew} className="px-3 py-1 bg-blue-600 text-white text-sm rounded">+ Add</button>
              </div>
              {billing.length > 0 ? (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left">Month</th>
                      <th className="px-4 py-2 text-right">FTE Base</th>
                      <th className="px-4 py-2 text-right">COLA %</th>
                      <th className="px-4 py-2 text-right">Net</th>
                      <th className="px-4 py-2 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {billing.map((r: any) => (
                      <tr key={r.id} className="hover:bg-gray-50">
                        <td className="px-4 py-2">{r.month}</td>
                        <td className="px-4 py-2 text-right">{r.fte_base_amount.toLocaleString()}</td>
                        <td className="px-4 py-2 text-right">{r.cola_factor_pct}%</td>
                        <td className="px-4 py-2 text-right font-semibold">{r.net_amount.toLocaleString()}</td>
                        <td className="px-4 py-2 text-center">
                          <button onClick={() => startEdit('billing', r)} className="text-blue-600 mr-2">Edit</button>
                          <button onClick={() => handleDelete('billing', r.id)} className="text-red-600">Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : <div className="p-4 text-gray-500">No billing data</div>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
