import { useState, useEffect, useCallback } from 'react';
import api from '../lib/api.js';

const EMPTY = { overdue: [], today: [], upcoming: [], noDate: [], completed: [], openCount: 0 };

export function useTasks(scope = 'all') {
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/tasks', { params: { scope } });
      setData(res.data);
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => { fetch(); }, [fetch]);

  return { ...data, loading, refetch: fetch };
}

export function useContactTasks(contactId) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!contactId) return;
    try {
      setLoading(true);
      const res = await api.get(`/tasks/contact/${contactId}`);
      setTasks(res.data.tasks);
    } finally {
      setLoading(false);
    }
  }, [contactId]);

  useEffect(() => { fetch(); }, [fetch]);

  return { tasks, loading, refetch: fetch };
}
