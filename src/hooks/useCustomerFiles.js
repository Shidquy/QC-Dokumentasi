// src/hooks/useCustomerFiles.js
import { useState, useEffect, useCallback } from 'react';
import { API_BASE_URL, getAuthHeaders } from '../utils/api';
import axios from 'axios';

export function useCustomerFiles() {
  const [customerFiles, setCustomerFiles] = useState({});
  const [loading, setLoading] = useState(false);

  // Fetch dari database MySQL melalui API backend
  const fetchFoldersAndFiles = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/api/folders`);
      if (res.data?.success && res.data.data) {
        setCustomerFiles(res.data.data);
      }
    } catch (err) {
      console.error('❌ Tidak dapat mengambil data customer files dari backend:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFoldersAndFiles();
  }, [fetchFoldersAndFiles]);

  const getFolders = (customer) => {
    return customerFiles[customer] || [];
  };

  const getFiles = (customer, folderName) => {
    const folders = getFolders(customer);
    const folder = folders.find((f) => f.name === folderName);
    return folder ? folder.files : [];
  };

  const addFolder = async (customer, folderName) => {
    if (!customer || !folderName.trim()) return;
    const cleanName = folderName.trim();
    const folders = getFolders(customer);

    if (folders.some((f) => f.name.toLowerCase() === cleanName.toLowerCase())) {
      alert('Folder dengan nama tersebut sudah ada!');
      return;
    }

    const res = await axios.post(
      `${API_BASE_URL}/api/folders`,
      {
        customer,
        folderName: cleanName,
      },
      { headers: getAuthHeaders() }
    );

    if (res.data?.success && res.data.data) {
      const newFolder = res.data.data;
      setCustomerFiles((prev) => ({
        ...prev,
        [customer]: [...(prev[customer] || []), newFolder],
      }));
    }
  };

  const addFile = (customer, folderName, fileData) => {
    if (!customer || !folderName || !fileData) return;
    const folders = getFolders(customer);
    const folderIndex = folders.findIndex((f) => f.name === folderName);
    if (folderIndex === -1) {
      alert('Folder tidak ditemukan!');
      return;
    }

    const newFile = {
      id: fileData.id || `${customer}_${folderName}_${Date.now()}`,
      name: fileData.name,
      type: fileData.type || 'pdf',
      size: fileData.size || '0.5 MB',
      date: fileData.date || new Date().toISOString().split('T')[0],
      docType: fileData.docType || 'Drawing',
      url: fileData.url || '',
    };

    setCustomerFiles((prev) => {
      const updated = { ...prev };
      const foldersCopy = [...(updated[customer] || [])];
      foldersCopy[folderIndex] = {
        ...foldersCopy[folderIndex],
        files: [newFile, ...(foldersCopy[folderIndex].files || [])],
      };
      updated[customer] = foldersCopy;
      return updated;
    });
  };

  const deleteFile = async (customer, folderName, fileId) => {
    if (!customer || !folderName || !fileId) return;

    const folders = getFolders(customer);
    const folder = folders.find((f) => f.name === folderName);
    const file = folder?.files.find((f) => f.id === fileId);

    await axios.delete(`${API_BASE_URL}/api/files`, {
      headers: getAuthHeaders(),
      data: {
        fileId,
        fileUrl: file?.url,
        customer,
        folder,
        fileName: file?.name,
      },
    });

    setCustomerFiles((prev) => {
      const updated = { ...prev };
      const foldersCopy = [...(updated[customer] || [])];
      const folderIndex = foldersCopy.findIndex((f) => f.name === folderName);
      if (folderIndex === -1) return prev;
      foldersCopy[folderIndex] = {
        ...foldersCopy[folderIndex],
        files: foldersCopy[folderIndex].files.filter((f) => f.id !== fileId),
      };
      updated[customer] = foldersCopy;
      return updated;
    });
  };

  const deleteFolder = async (customer, folderName) => {
    if (!customer || !folderName) return;
    const defaultFolders = ['DRAWING', 'PIS', 'QCPC', 'CS'];
    if (defaultFolders.includes(folderName.toUpperCase())) {
      alert('Tidak dapat menghapus folder default!');
      return;
    }
    if (!window.confirm(`Hapus folder "${folderName}" beserta semua isinya?`)) return;

    await axios.delete(`${API_BASE_URL}/api/folders`, {
      headers: getAuthHeaders(),
      data: { customer, folder: folderName },
    });

    setCustomerFiles((prev) => ({
      ...prev,
      [customer]: (prev[customer] || []).filter((f) => f.name !== folderName),
    }));
  };

  const renameFolder = async (customer, oldName, newName) => {
    if (!customer || !oldName || !newName.trim()) return;
    const cleanNewName = newName.trim();
    const defaultFolders = ['DRAWING', 'PIS', 'QCPC', 'CS'];
    if (defaultFolders.includes(oldName.toUpperCase())) {
      alert('Tidak dapat mengganti nama folder default!');
      return;
    }

    await axios.put(
      `${API_BASE_URL}/api/folders/rename`,
      {
        customer,
        oldName,
        newName: cleanNewName,
      },
      { headers: getAuthHeaders() }
    );

    setCustomerFiles((prev) => {
      const updated = { ...prev };
      const folders = [...(updated[customer] || [])];
      const folderIndex = folders.findIndex((f) => f.name === oldName);
      if (folderIndex === -1) return prev;
      folders[folderIndex] = {
        ...folders[folderIndex],
        name: cleanNewName,
        id: `${customer}_${cleanNewName}_${Date.now()}`,
      };
      updated[customer] = folders;
      return updated;
    });
  };

  return {
    customerFiles,
    loading,
    getFolders,
    getFiles,
    addFolder,
    addFile,
    deleteFile,
    deleteFolder,
    renameFolder,
    setCustomerFiles,
    refreshCustomerFiles: fetchFoldersAndFiles,
  };
}
