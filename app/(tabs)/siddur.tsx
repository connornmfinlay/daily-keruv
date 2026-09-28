import { useEffect, useState } from 'react';

import { ServiceList } from '../../src/components/siddur/ServiceList';

export default function SiddurScreen() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    // Keep the highlighted prayer current.
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return <ServiceList now={now} />;
}
