import { cookies } from 'next/headers';
import HomeClient from './HomeClient';

export default async function HomePage() {
  const cookieStore = await cookies();
  const hasSession = Boolean(cookieStore.get('scopesync_token')?.value);
  return <HomeClient initialHasSession={hasSession} />;
}
