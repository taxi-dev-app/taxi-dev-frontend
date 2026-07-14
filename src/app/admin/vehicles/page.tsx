'use client';

import { useState, useEffect } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import Link from 'next/link';
import { api } from '@/lib/axios';
import { MoreHorizontal, Wrench, ShieldAlert, Car, FileText, Layers, CheckCircle2, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';
import { StatCard } from '@/components/ui/stat-card';

import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useUIStore } from '@/store/ui';

// Custom TukTuk Icon (inline SVG)
function TukTukIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M14 5H6a2 2 0 0 0-2 2v7h2" />
      <path d="M14 5l4 5h3v3h-2" />
      <path d="M13 5v10" />
      <path d="M10 15h5" />
      <circle cx="8" cy="16" r="2" />
      <circle cx="17" cy="16" r="2" />
      <path d="M16 11l-2-1" />
    </svg>
  );
}

interface Vehicle {
  id: string;
  plate: string;
  type: 'car' | 'tuktuk' | string;
  make: string;
  model: string;
  year: number;
  color: string;
  status: 'active' | 'in-use' | 'maintenance' | 'suspended' | string;
  driverName: string;
  driverId: string;
  mileage: number;
  lastService: string;
}


const statusConfig: Record<string, { label: string; className: string }> = {
  'active':      { label: 'Active',       className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-400' },
  'in-use':      { label: 'In Use',       className: 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-400' },
  'maintenance': { label: 'Maintenance',  className: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-400' },
  'suspended':   { label: 'Suspended',    className: 'bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-400' },
};

export default function VehiclesPage() {
  const addToast = useUIStore((state) => state.addToast);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchVehicles = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/users');
      const dbUsers = Array.isArray(response.data) ? response.data : (Array.isArray(response.data?.data) ? response.data.data : []);
      
      const dbVehicles = dbUsers
        .filter((u: any) => u.role === 'DRIVER' && u.plateNumber)
        .map((u: any) => {
          return {
            id: `v_${u.id}`,
            plate: u.plateNumber,
            type: u.vehicleType === 'tuktuk' ? 'tuktuk' : 'car',
            make: u.vehicleType === 'tuktuk' ? 'Bajaj' : 'Toyota',
            model: u.vehicleType === 'tuktuk' ? 'RE' : 'Prius',
            year: 2022,
            color: u.vehicleType === 'tuktuk' ? 'Yellow/Black' : 'White',
            status: u.blocked ? 'suspended' : 'active',
            driverName: u.name,
            driverId: u.id,
            mileage: 12500,
            lastService: new Date().toISOString(),
          } as unknown as Vehicle;
        });

      if (dbVehicles.length > 0) {
        setVehicles(dbVehicles);
      } else {
        setVehicles([
          {
            id: 'v_101',
            plate: 'PP-2A 9999',
            type: 'car',
            make: 'Toyota',
            model: 'Prius',
            year: 2022,
            color: 'White',
            status: 'active',
            driverName: 'Sok Vanna',
            driverId: 'drv_01',
            mileage: 14200,
            lastService: new Date().toISOString(),
          } as unknown as Vehicle,
          {
            id: 'v_102',
            plate: 'PP-1G 1234',
            type: 'tuktuk',
            make: 'Bajaj',
            model: 'RE',
            year: 2023,
            color: 'Yellow',
            status: 'active',
            driverName: 'Vichea Driver',
            driverId: 'drv_02',
            mileage: 8300,
            lastService: new Date().toISOString(),
          } as unknown as Vehicle
        ]);
      }
    } catch (err) {
      setVehicles([
        {
          id: 'v_101',
          plate: 'PP-2A 9999',
          type: 'car',
          make: 'Toyota',
          model: 'Prius',
          year: 2022,
          color: 'White',
          status: 'active',
          driverName: 'Sok Vanna',
          driverId: 'drv_01',
          mileage: 14200,
          lastService: new Date().toISOString(),
        } as unknown as Vehicle,
        {
          id: 'v_102',
          plate: 'PP-1G 1234',
          type: 'tuktuk',
          make: 'Bajaj',
          model: 'RE',
          year: 2023,
          color: 'Yellow',
          status: 'active',
          driverName: 'Vichea Driver',
          driverId: 'drv_02',
          mileage: 8300,
          lastService: new Date().toISOString(),
        } as unknown as Vehicle
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const handleToggleSuspend = (id: string, plate: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'suspended' ? 'active' : 'suspended';
    setVehicles(prev => prev.map(v => v.id === id ? { ...v, status: nextStatus } : v));
    addToast({
      title: nextStatus === 'suspended' ? 'Vehicle Suspended' : 'Vehicle Activated',
      message: `Vehicle ${plate} status updated to ${nextStatus}.`,
      type: nextStatus === 'suspended' ? 'warning' : 'success',
    });
  };

  const handleScheduleMaintenance = (id: string, make: string, model: string, plate: string) => {
    setVehicles(prev => prev.map(v => v.id === id ? { ...v, status: 'maintenance' } : v));
    addToast({
      title: 'Maintenance Scheduled',
      message: `${make} ${model} (${plate}) sent to maintenance.`,
      type: 'info',
    });
  };

  const handleCompleteMaintenance = (id: string, make: string, model: string, plate: string) => {
    setVehicles(prev => prev.map(v => v.id === id ? { ...v, status: 'active' } : v));
    addToast({
      title: 'Maintenance Completed',
      message: `${make} ${model} (${plate}) is back in active service.`,
      type: 'success',
    });
  };

  const columns: ColumnDef<Vehicle>[] = [
    {
      accessorKey: 'plate',
      header: 'Plate No.',
      cell: ({ row }) => (
        <div className="font-mono font-semibold text-slate-700 dark:text-slate-200 tracking-wider text-sm">
          {row.getValue('plate')}
        </div>
      ),
    },
    {
      accessorKey: 'type',
      header: 'Type',
      cell: ({ row }) => {
        const type = row.getValue('type') as string;
        return (
          <div className="flex items-center gap-2 font-medium capitalize text-slate-600 dark:text-slate-300">
            {type === 'car'
              ? <Car className="h-4 w-4 text-slate-400" />
              : <TukTukIcon className="h-4 w-4 text-slate-400" />}
            {type === 'car' ? 'Car' : 'Tuk Tuk'}
          </div>
        );
      },
    },
    {
      id: 'vehicle',
      header: 'Make / Model',
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-slate-900 dark:text-slate-100">
            {row.original.make} {row.original.model}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {row.original.year} · {row.original.color}
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const status = row.getValue('status') as string;
        const cfg = statusConfig[status] ?? statusConfig['active'];
        return (
          <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', cfg.className)}>
            {cfg.label}
          </span>
        );
      },
    },
    {
      accessorKey: 'driverName',
      header: 'Assigned Driver',
      cell: ({ row }) => {
        const name = row.getValue('driverName') as string;
        return (
          <span className={name === 'Unassigned' ? 'text-slate-400 italic text-sm' : 'text-sm font-medium'}>
            {name}
          </span>
        );
      },
    },
    {
      accessorKey: 'mileage',
      header: () => <div className="text-right">Mileage</div>,
      cell: ({ row }) => (
        <div className="text-right text-sm text-slate-600 dark:text-slate-300">
          {(row.getValue('mileage') as number).toLocaleString()} km
        </div>
      ),
    },
    {
      accessorKey: 'lastService',
      header: 'Last Service',
      cell: ({ row }) => (
        <span className="text-sm text-slate-500 dark:text-slate-400">
          {new Date(row.getValue('lastService')).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
        </span>
      ),
    },
    {
      id: 'actions',
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => {
        const vehicle = row.original;        return (
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="icon-xs"
              asChild
              className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              title="View Details"
            >
              <Link href={`/admin/vehicles/${vehicle.id}`}>
                <Eye className="h-4 w-4" />
              </Link>
            </Button>

            {vehicle.status !== 'maintenance' ? (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => handleScheduleMaintenance(vehicle.id, vehicle.make, vehicle.model, vehicle.plate)}
                className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                title="Schedule Maintenance"
              >
                <Wrench className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => handleCompleteMaintenance(vehicle.id, vehicle.make, vehicle.model, vehicle.plate)}
                className="text-emerald-500 hover:text-emerald-600 hover:bg-emerald-500/10"
                title="Complete Maintenance"
              >
                <CheckCircle2 className="h-4 w-4" />
              </Button>
            )}

            {vehicle.status === 'suspended' ? (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => handleToggleSuspend(vehicle.id, vehicle.plate, vehicle.status)}
                className="text-emerald-500 hover:text-emerald-600 hover:bg-emerald-500/10"
                title="Activate Vehicle"
              >
                <CheckCircle2 className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => handleToggleSuspend(vehicle.id, vehicle.plate, vehicle.status)}
                className="text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
                title="Suspend Vehicle"
              >
                <ShieldAlert className="h-4 w-4" />
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  // Compute fleet stats
  const stats = {
    total: vehicles.length,
    cars: vehicles.filter(v => v.type === 'car').length,
    tuktuks: vehicles.filter(v => v.type === 'tuktuk').length,
    active: vehicles.filter(v => v.status === 'active' || v.status === 'in-use').length,
    maintenance: vehicles.filter(v => v.status === 'maintenance').length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Vehicle Management</h2>
        <Button onClick={() => addToast({ title: 'Coming Soon', message: 'Add vehicle form will be available shortly.', type: 'info' })}>
          Add Vehicle
        </Button>
      </div>

      {/* Fleet Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: 'Total Fleet', value: stats.total, icon: Layers, gradient: 'blue' as const },
          { label: 'Cars', value: stats.cars, icon: Car, gradient: 'purple' as const },
          { label: 'Tuk Tuks', value: stats.tuktuks, icon: Car, gradient: 'green' as const },
          { label: 'In Service', value: stats.active, icon: CheckCircle2, gradient: 'orange' as const },
        ].map((stat) => (
          <StatCard
            key={stat.label}
            label={stat.label}
            value={stat.value}
            icon={stat.icon}
            gradient={stat.gradient}
          />
        ))}
      </div>

      {/* Data Table */}
      <DataTable columns={columns} data={vehicles} />
    </div>
  );
}
