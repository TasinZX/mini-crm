import { useState, useEffect, useCallback } from 'react';
import api from '../lib/api.js';

export function useTeam() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/team/members');
      setMembers(res.data.members);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  return { members, loading, refetch: fetch };
}
