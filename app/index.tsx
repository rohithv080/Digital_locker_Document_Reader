import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { hasPINBeenSet } from '../lib/crypto/keyDerivation';
import { getSetting } from '../lib/db/queries';
import { getDb } from '../lib/db/schema';

export default function Index() {
  const [route, setRoute] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        await getDb(); // Ensure DB is initialized
        const onboarded = await getSetting('onboarded');
        if (!onboarded) {
          setRoute('/(auth)/onboarding');
          return;
        }
        const pinSet = await hasPINBeenSet();
        if (!pinSet) {
          setRoute('/(auth)/onboarding');
          return;
        }
        setRoute('/(auth)/pin');
      } catch {
        setRoute('/(auth)/onboarding');
      }
    })();
  }, []);

  if (!route) return null;
  return <Redirect href={route as any} />;
}
