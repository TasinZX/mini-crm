import { useState, useEffect, useCallback } from 'react';
import api from '../lib/api.js';

export function useContacts(params = {}) {
  const [contacts, setContacts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/contacts', { params });
      setContacts(res.data.contacts);
      setTotal(res.data.total);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load contacts');
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(params)]);

  useEffect(() => { fetch(); }, [fetch]);

  return { contacts, total, loading, error, refetch: fetch };
}

export function useContact(id) {
  const [contact, setContact] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const res = await api.get(`/contacts/${id}`);
      setContact(res.data.contact);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetch(); }, [fetch]);

  return { contact, loading, refetch: fetch };
}
