'use client';

import { useParams } from 'next/navigation';
import ClientPortal from '@/app/components/ClientPortal';

export default function ClientAccessPage() {
  const { token } = useParams<{ token: string }>();
  return <ClientPortal key={token} token={token} />;
}
