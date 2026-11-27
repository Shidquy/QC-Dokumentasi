// src/hooks/useDocuments.js
import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../utils/api';

export function useDocuments() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchDocuments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/api/documents`);
      if (res.data?.success && Array.isArray(res.data.data)) {
        setDocuments(res.data.data);
      }
    } catch (err) {
      console.error('❌ Tidak dapat mengambil data dokumen dari backend:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const addDocument = async (doc) => {
    const res = await axios.post(`${API_BASE_URL}/api/documents`, doc);
    if (res.data?.success && res.data.data) {
      const createdDoc = res.data.data;
      setDocuments((prev) => [createdDoc, ...(Array.isArray(prev) ? prev : [])]);
      return createdDoc;
    }
    throw new Error(res.data?.error || 'Gagal menambahkan dokumen ke database');
  };

  const updateDocument = async (id, updatedDoc) => {
    const res = await axios.put(`${API_BASE_URL}/api/documents/${id}`, updatedDoc);
    if (res.data?.success && res.data.data) {
      const newDoc = res.data.data;
      setDocuments((prev) =>
        (Array.isArray(prev) ? prev : []).map((doc) => (doc.id === id ? { ...doc, ...newDoc } : doc))
      );
      return newDoc;
    }
    throw new Error(res.data?.error || 'Gagal memperbarui dokumen di database');
  };

  const deleteDocument = async (id) => {
    await axios.delete(`${API_BASE_URL}/api/documents/${id}`);
    setDocuments((prev) => (Array.isArray(prev) ? prev : []).filter((doc) => doc.id !== id));
  };

  return {
    documents: Array.isArray(documents) ? documents : [],
    loading,
    addDocument,
    updateDocument,
    deleteDocument,
    refreshDocuments: fetchDocuments,
  };
}
