import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { expenseCategories, paymentMethods } from '../utils/budget';
import { todayISO } from '../../../utils/date';

const emptyForm = {
  amount: '',
  category: 'food',
  description: '',
  date: todayISO(),
  paymentMethod: 'upi',
};

const ExpenseModal = ({ expense, preset, onClose, onSave }) => {
  const initialForm = useMemo(() => ({ ...emptyForm, ...(expense || preset || {}) }), [expense, preset]);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const update = (patch) => {
    setForm((current) => ({ ...current, ...patch }));
    setError('');
  };

  const submit = () => {
    const amount = Number(form.amount);
    if (!amount || amount <= 0) {
      setError('Enter a valid expense amount.');
      return;
    }
    onSave({ ...form, amount });
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/50 flex items-end sm:items-center justify-center p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="expense-title" className="bg-white rounded-t-[32px] sm:rounded-[32px] shadow-2xl w-full max-w-xl p-6">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 id="expense-title" className="text-2xl font-bold text-gray-900">{expense ? 'Edit expense' : 'Add expense'}</h2>
            <p className="text-sm text-gray-500 mt-1">Only confirmed spending changes your remaining budget.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500" aria-label="Close expense form">
            <X size={20} />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="bg-[#f5f6f8] rounded-2xl px-4 py-3">
            <span className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Amount</span>
            <input type="number" min="1" value={form.amount} onChange={(event) => update({ amount: event.target.value })} className="w-full bg-transparent outline-none font-bold text-gray-900" placeholder="1250" />
          </label>
          <label className="bg-[#f5f6f8] rounded-2xl px-4 py-3">
            <span className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Category</span>
            <select value={form.category} onChange={(event) => update({ category: event.target.value })} className="w-full bg-transparent outline-none font-bold text-gray-900">
              {expenseCategories.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}
            </select>
          </label>
          <label className="bg-[#f5f6f8] rounded-2xl px-4 py-3 sm:col-span-2">
            <span className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Description / note</span>
            <input value={form.description} onChange={(event) => update({ description: event.target.value })} className="w-full bg-transparent outline-none font-bold text-gray-900" placeholder="Dinner at Chokhi Dhani" />
          </label>
          <label className="bg-[#f5f6f8] rounded-2xl px-4 py-3">
            <span className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Date</span>
            <input type="date" value={form.date} onChange={(event) => update({ date: event.target.value })} className="w-full bg-transparent outline-none font-bold text-gray-900" />
          </label>
          <label className="bg-[#f5f6f8] rounded-2xl px-4 py-3">
            <span className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Payment method</span>
            <select value={form.paymentMethod} onChange={(event) => update({ paymentMethod: event.target.value })} className="w-full bg-transparent outline-none font-bold text-gray-900">
              {paymentMethods.map((method) => <option key={method.id} value={method.id}>{method.label}</option>)}
            </select>
          </label>
        </div>

        {error && <p className="text-red-600 text-sm font-semibold mt-3">{error}</p>}

        <div className="flex justify-end gap-3 mt-6">
          <button type="button" onClick={onClose} className="px-5 py-3 rounded-full border border-gray-200 font-semibold hover:bg-gray-50">Cancel</button>
          <button type="button" onClick={submit} className="px-5 py-3 rounded-full bg-[#0055FF] text-white font-semibold hover:bg-blue-700">{expense ? 'Save expense' : 'Add expense'}</button>
        </div>
      </section>
    </div>
  );
};

export default ExpenseModal;
