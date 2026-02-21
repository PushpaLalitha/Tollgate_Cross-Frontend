'use client';

import { AutoPageHeader } from '../../components/ui';
import { RiBookOpenFill } from 'react-icons/ri';

export default function Page() {
  return (
    <div className="space-y-6">
      <AutoPageHeader icon={RiBookOpenFill} />
      
      <div className="bg-white rounded-xl border border-zinc-200 p-6">
        <p className="text-zinc-600">
          Page content will be implemented here.
        </p>
      </div>
    </div>
  );
}
