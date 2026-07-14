import { useState } from 'react';
import { UserPlus, Mail, User, ShieldCheck } from 'lucide-react';
import { DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';

export const AddAdminModal = ({ data }: { data: any }) => {
  const { handleAddAdmin, closeModal } = data;
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Support Specialist');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) return;
    handleAddAdmin({ name, email, role });
    closeModal();
  };

  return (
    <>
      <DialogHeader className="mb-4">
        <DialogTitle className="flex items-center gap-2 text-lg font-bold">
          <UserPlus className="h-5 w-5 text-emerald-500" />
          Create Admin User
        </DialogTitle>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Full Name</label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sokha Chhuon"
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Email Address</label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sokha@rtn-taxi.com"
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Assign Role</label>
          <div className="relative">
            <ShieldCheck className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm font-semibold outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900"
            >
              <option value="Super Admin">Super Admin</option>
              <option value="Support Specialist">Support Specialist</option>
              <option value="Safety Dispatcher">Safety Dispatcher</option>
              <option value="Marketing Associate">Marketing Associate</option>
            </select>
          </div>
        </div>

        <div className="pt-4">
          <Button type="submit" className="w-full">
            Create User Account
          </Button>
        </div>
      </form>
    </>
  );
};
